// app/api/agents/route.ts - Main agents API endpoint
import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/postgres"
import { getSession } from "@/lib/session"
import { logger } from "@/lib/logger"
import { auditLogger } from "@/lib/audit-logger"
import { 
  createRequestContext, 
  handleApiError, 
  UnauthorizedError, 
  ValidationError,
  DatabaseError 
} from "@/lib/api-error-handler"
import { 
  validateFeatureConfig, 
  getEnabledFeaturesFromConfig,
  getFeatureStatistics 
} from "@/lib/feature-list"
import { generateUUID, isValidUUID } from "@/lib/utils"
import { convertFeatureConfigForDatabase } from "@/lib/feature-list"
import crypto from "crypto"
import { toError } from "@/lib/error-utils"

export const dynamic = "force-dynamic"

// GET /api/agents - List all agents with pagination
export async function GET(request: NextRequest) {
  const context = createRequestContext(request, "GET /api/agents")

  try {
    logger.info("Fetching agents list", context)

    const session = await getSession()
    if (!session?.user?.id) {
      throw new UnauthorizedError("Authentication required")
    }

    const { searchParams } = new URL(request.url)
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"))
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") || "10")))
    const search = searchParams.get("search")
    const status = searchParams.get("status")
    const client_uuid = searchParams.get("client_uuid")
    const offset = (page - 1) * limit

    // Build query with filters
    let whereClause = "WHERE 1=1"
    const queryParams: any[] = []

    if (search && search.trim()) {
      whereClause += ` AND (a.agent_name ILIKE $${queryParams.length + 1} OR a.hostname ILIKE $${queryParams.length + 1})`
      queryParams.push(`%${search.trim()}%`)
    }

    if (status) {
      whereClause += ` AND a.status = $${queryParams.length + 1}`
      queryParams.push(status.toUpperCase())
    }

    if (client_uuid) {
      whereClause += ` AND a.client_uuid = $${queryParams.length + 1}`
      queryParams.push(client_uuid)
    }

    // Get agents with client information
    const agentsResult = await query(`
      SELECT 
        a.id,
        a.agent_id,
        a.agent_name,
        a.hostname,
        a.ip_address,
        a.port,
        a.status,
        a.version,
        a.os,
        a.cpu,
        a.memory,
        a.disk,
        a.description,
        a.environment,
        a.client_uuid,
        a.feature_config,
        a.parameters,
        a.last_seen,
        a.created_at,
        a.updated_at,
        c.name as client_name
      FROM agents a
      LEFT JOIN clients c ON a.client_uuid = c.client_id
      ${whereClause}
      ORDER BY a.created_at DESC
      LIMIT $${queryParams.length + 1} OFFSET $${queryParams.length + 2}
    `, [...queryParams, limit, offset])

    // Get total count
    const countResult = await query(`
      SELECT COUNT(*) as total 
      FROM agents a 
      LEFT JOIN clients c ON a.client_uuid = c.client_id
      ${whereClause}
    `, queryParams)

    const total = parseInt(countResult.rows[0].total)
    const totalPages = Math.ceil(total / limit)

    // Process agents to include feature statistics
    const agents = agentsResult.rows.map(agent => {
      const featureStats = agent.feature_config ? 
        getFeatureStatistics(agent.feature_config) : 
        { total_enabled: 0, total_available: 0, enabled_features: [] }

      return {
        ...agent,
        feature_stats: featureStats
      }
    })

    return NextResponse.json({
      success: true,
      agents,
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

// POST /api/agents - Create a new agent
export async function POST(request: NextRequest) {
  const context = createRequestContext(request, "POST /api/agents")

  try {
    logger.info("Creating new agent", context)

    const session = await getSession()
    if (!session?.user?.id) {
      throw new UnauthorizedError("Authentication required")
    }

    const body = await request.json()
    const {
      uuid,
      agent_name,
      hostname,
      ip_address,
      port = 22,
      description,
      environment = ['production'],
      client_uuid,
      feature_config
    } = body

    // Validate required fields
    if (!uuid?.trim()) {
      throw new ValidationError("Agent UUID is required", "uuid")
    }

    if (!isValidUUID(uuid)) {
      throw new ValidationError("Invalid UUID format", "uuid")
    }

    if (!agent_name?.trim()) {
      throw new ValidationError("Agent name is required", "agent_name")
    }

    if (!hostname?.trim()) {
      throw new ValidationError("Hostname is required", "hostname")
    }

    if (!ip_address?.trim()) {
      throw new ValidationError("IP address is required", "ip_address")
    }

    if (!description?.trim()) {
      throw new ValidationError("Description is required", "description")
    }

    if (!client_uuid?.trim()) {
      throw new ValidationError("Client selection is required", "client_uuid")
    }

    if (!Array.isArray(environment) || environment.length === 0) {
      throw new ValidationError("At least one environment is required", "environment")
    }

    // Validate and convert feature configuration for database storage
    let processedFeatureConfig = null
    if (feature_config) {
      if (!validateFeatureConfig(feature_config)) {
        throw new ValidationError("Invalid feature configuration", "feature_config")
      }
      
      // Use the converter to create database-compatible format
      processedFeatureConfig = convertFeatureConfigForDatabase(feature_config)
      
      if (!processedFeatureConfig) {
        throw new ValidationError("Failed to process feature configuration", "feature_config")
      }
      
      console.log('Feature config processed for database:', {
        original_features: Object.keys(feature_config.features || {}),
        database_features: Object.keys(processedFeatureConfig.features || {}),
        enabled_count: getEnabledFeaturesFromConfig(processedFeatureConfig).length
      })
    }

    // Check if UUID already exists
    const existingAgent = await query(
      "SELECT agent_id FROM agents WHERE agent_id = $1",
      [uuid]
    )

    if (existingAgent.rows.length > 0) {
      throw new ValidationError("Agent with this UUID already exists", "uuid")
    }

    // Check if client exists
    const clientResult = await query(
      "SELECT client_id FROM clients WHERE client_id = $1",
      [client_uuid]
    )

    if (clientResult.rows.length === 0) {
      throw new ValidationError("Selected client does not exist", "client_uuid")
    }

    // Generate authentication tokens
    const auth_token = crypto.randomUUID()
    const download_token = crypto.randomUUID()
    const token_expires_at = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) // 1 year

    logger.info("Creating agent with feature config", {
      ...context,
      agent_name,
      hostname,
              enabled_features: processedFeatureConfig ? getEnabledFeaturesFromConfig(processedFeatureConfig).length : 0
    })

    // Create the agent
    const result = await query(`
      INSERT INTO agents (
        agent_id, agent_name, hostname, ip_address, port,
        description, environment, client_uuid, feature_config,
        parameters, auth_token, download_token, token_expires_at,
        status, created_at, updated_at
      )
      VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, 
        'OFFLINE', NOW(), NOW()
      )
      RETURNING 
        id, agent_id, agent_name, hostname, ip_address, port,
        description, environment, client_uuid, feature_config,
        status, created_at, updated_at
    `, [
      uuid,
      agent_name.trim(),
      hostname.trim(),
      ip_address.trim(),
      port,
      description.trim(),
      environment,
      client_uuid,
      processedFeatureConfig,
      JSON.stringify({
        created_by: session.user.id,
        created_at: new Date().toISOString(),
        version: "1.0.0"
      }),
      auth_token,
      download_token,
      token_expires_at
    ])

    const newAgent = result.rows[0]

    // Log the creation
    await auditLogger.log({
      action: 'AGENT_CREATED',
      resource: 'Agent Management',
      userId: session.user.id,
      clientId: newAgent.client_uuid,
      agentId: newAgent.agent_id,
      details: {
        agent_name: newAgent.agent_name,
        hostname: newAgent.hostname,
        ip_address: newAgent.ip_address,
        environment: newAgent.environment,
        feature_config: processedFeatureConfig ? 'enabled' : 'disabled',
        enabled_features: processedFeatureConfig ? getEnabledFeaturesFromConfig(processedFeatureConfig).length : 0
      },
      severity: 'INFO',
      request
    })

    // Get feature statistics for response
    const featureStats = processedFeatureConfig ? 
      getFeatureStatistics(processedFeatureConfig) : 
      { total_enabled: 0, total_available: 0, enabled_features: [] }

    logger.info("Agent created successfully", {
      ...context,
      agent_id: newAgent.agent_id,
      agent_name: newAgent.agent_name,
      enabled_features: featureStats.total_enabled
    })

    return NextResponse.json({
      success: true,
      message: "Agent created successfully",
      agent: {
        ...newAgent,
        feature_stats: featureStats
      },
      downloadUrl: `/api/agents/${newAgent.agent_id}/download`,
      tokens: {
        auth_token,
        download_token,
        expires_at: token_expires_at
      }
    }, { status: 201 })

  } catch (error) {
    if (error instanceof ValidationError || error instanceof UnauthorizedError) {
      throw error
    }

    // Log database errors
    if (error instanceof Error && error.message.includes('duplicate key')) {
      if (error.message.includes('agents_agent_id_key')) {
        throw new ValidationError("Agent with this UUID already exists", "uuid")
      }
      if (error.message.includes('agents_hostname_key')) {
        throw new ValidationError("Agent with this hostname already exists", "hostname")
      }
    }

    logger.error("Database error creating agent", toError(error), context)
    throw new DatabaseError("Failed to create agent in database")
  }
}