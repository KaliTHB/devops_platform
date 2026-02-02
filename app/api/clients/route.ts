// app/api/clients/route.ts - Fixed version without duplicates

import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/postgres"
import { createRequestContext, handleApiError } from "@/lib/api-error-handler"
import { logger} from "@/lib/logger"
import { auditLogger } from "@/lib/audit-logger"
import crypto from "crypto"
import { Session } from "inspector/promises"

// UUID validation helper
const isValidUUID = (uuid: any): boolean => {
  if (!uuid || typeof uuid !== "string") return false
  const trimmed = uuid.trim()
  if (trimmed === "") return false
  
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  return uuidRegex.test(trimmed)
}

// Generate UUID helper
const generateUUID = (): string => {
  return crypto.randomUUID()
}

export async function GET(request: NextRequest) {
  const context = createRequestContext(request, "GET /api/clients")

  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get("search")
    const page = Math.max(1, Number.parseInt(searchParams.get("page") || "1"))
    const limit = Math.min(50, Math.max(1, Number.parseInt(searchParams.get("limit") || "10")))
    const offset = (page - 1) * limit

    logger.info("Fetching clients with pagination", { ...context, search, page, limit })

    let clientsQuery = `
      SELECT 
        c.id,
        c.client_id,
        c.name,
        c.description,
        c.contact_email,
        c.created_at,
        c.updated_at,
        COUNT(a.id)::integer as agent_count
      FROM clients c
      LEFT JOIN agents a ON c.client_id = a.client_uuid
    `

    let countQuery = `SELECT COUNT(*) as total FROM clients c`

    const queryParams: any[] = []

    if (search && search.trim()) {
      const searchCondition = ` WHERE (c.name ILIKE $${queryParams.length + 1} OR c.description ILIKE $${queryParams.length + 1})`
      clientsQuery += searchCondition
      countQuery += searchCondition
      queryParams.push(`%${search.trim()}%`)
    }

    clientsQuery += ` 
      GROUP BY c.id, c.client_id, c.name, c.description, c.contact_email, c.created_at, c.updated_at
      ORDER BY c.created_at DESC
      LIMIT $${queryParams.length + 1} OFFSET $${queryParams.length + 2}
    `

    queryParams.push(limit, offset)

    const countParams = search && search.trim() ? [`%${search.trim()}%`] : []

    const [clientsResult, countResult] = await Promise.all([
      query(clientsQuery, queryParams),
      query(countQuery, countParams),
    ])

    // Clean up the response - remove duplicates and standardize field names
    const clients = clientsResult.rows
      .filter(client => client.client_id && client.client_id.trim() !== "") // Remove invalid clients
      .map((client) => ({
        // Use consistent field naming - no duplicates
        id: client.id,                          // Database ID
        uuid: client.client_id,                 // Client UUID (primary identifier for frontend)
        client_id: client.client_id,           // UUID field (for API consistency)
        name: client.name,                     // Clean name field
        description: client.description || "", // Clean description
        contact_email: client.contact_email,   // Contact info
        created_at: client.created_at,         // Timestamps
        updated_at: client.updated_at,
        agentCount: parseInt(client.agent_count) || 0, // Single agent count field
        // Derived status (you can customize this logic)
        status: "active" // Default status, adjust based on your business logic
      }))

    const total = parseInt(countResult.rows[0].total)
    const totalPages = Math.ceil(total / limit)

    logger.info(`Successfully fetched ${clients.length} clients`, {
      ...context,
      count: clients.length,
      total,
      page,
      totalPages,
    })

    return NextResponse.json({
      success: true,
      clients,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    })
  } catch (error) {
    return handleApiError(error, context)
  }
}

export async function POST(request: NextRequest) {
  const context = createRequestContext(request, "POST /api/clients")

  try {
    const body = await request.json()
    const { name, description, uuid } = body

    // Enhanced validation
    if (!name || typeof name !== "string" || name.trim().length === 0) {
      return NextResponse.json({ 
        success: false,
        error: "Client name is required and must be a non-empty string",
        field: "name"
      }, { status: 400 })
    }

    // Validate UUID if provided, generate if not
    let clientUuid: string
    
    if (uuid) {
      if (!isValidUUID(uuid)) {
        return NextResponse.json({ 
          success: false,
          error: "Invalid UUID format provided",
          field: "uuid"
        }, { status: 400 })
      }
      clientUuid = uuid.trim()
      
      // Check if UUID already exists
      const existingClient = await query("SELECT client_id FROM clients WHERE client_id = $1", [clientUuid])
      if (existingClient.rows.length > 0) {
        return NextResponse.json({ 
          success: false,
          error: "Client with this UUID already exists",
          field: "uuid"
        }, { status: 409 })
      }
    } else {
      clientUuid = generateUUID()
    }

    logger.info("Creating new client", { ...context, name, uuid: clientUuid })

    const result = await query(
      `INSERT INTO clients (client_id, name, description, contact_email, created_at, updated_at)
       VALUES ($1, $2, $3, NULL, NOW(), NOW())
       RETURNING *`,
      [clientUuid, name.trim(), description?.trim() || null],
    ).catch((error) => {
      logger.error("Database query failed during client creation", error, context)
      
      // Better error handling
      if (error.message.includes("duplicate key")) {
        throw new Error("A client with this UUID already exists")
      }
      if (error.message.includes("invalid input syntax for type uuid")) {
        throw new Error("Invalid UUID format")
      }
      
      throw error
    })

    // Clean response - no duplicates
    const client = {
      id: result.rows[0].id,
      uuid: result.rows[0].client_id,
      client_id: result.rows[0].client_id,
      name: result.rows[0].name,
      description: result.rows[0].description,
      contact_email: result.rows[0].contact_email,
      created_at: result.rows[0].created_at,
      updated_at: result.rows[0].updated_at,
      agentCount: 0, // New client has no agents initially
      status: "active"
    }

    logger.info("Successfully created client", {
      ...context,
      clientId: client.id,
      clientUuid: client.client_id,
    })
    // Client created
    await auditLogger.log({
      action: "Client Created",
      resource: "CLIENT_MANAGEMENT",
      clientId: client.id,
      userId: undefined ,
      severity: "INFO",
      details: { 
        clientUuid: client.client_id,
        clientName: client.name,
        description: client.description
      },
      request
    })

    return NextResponse.json({
      success: true,
      client
    }, { status: 201 })
  } catch (error) {
    return handleApiError(error, context)
  }
}