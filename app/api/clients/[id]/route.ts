import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/postgres"
import { logger } from "@/lib/logger"
import { handleApiError, createRequestContext } from "@/lib/api-error-handler"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  const context = createRequestContext(request, `GET /api/clients/${params.id}`)

  try {
    logger.info("Fetching client details", { ...context, clientId: params.id })

    // Get client with agent count and associated agents - FIXED: Use client_id instead of id
    const clientQuery = `
      SELECT 
        c.*,
        COUNT(a.id) as agent_count
      FROM clients c
      LEFT JOIN agents a ON c.client_id = a.client_uuid
      WHERE c.client_id = $1
      GROUP BY c.id, c.client_id, c.name, c.description, c.contact_email, c.contact_phone, c.created_at, c.updated_at
    `

    // FIXED: Use client_id parameter for agents query
    const agentsQuery = `
      SELECT 
        agent_id as id,
        agent_name,
        environment,
        status,
        created_at
      FROM agents
      WHERE client_uuid = $1
      ORDER BY agent_name
    `

    const [clientResult, agentsResult] = await Promise.all([
      query(clientQuery, [params.id]),
      query(agentsQuery, [params.id]),
    ])

    if (clientResult.rows.length === 0) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 })
    }

    const client = {
      ...clientResult.rows[0],
      agentCount: Number.parseInt(clientResult.rows[0].agent_count) || 0,
      agents: agentsResult.rows,
    }

    logger.info("Successfully fetched client details", {
      ...context,
      clientId: client.id,
      agentCount: client.agentCount,
    })

    return NextResponse.json(client)
  } catch (error) {
    return handleApiError(error, context)
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const context = createRequestContext(request, `PUT /api/clients/${params.id}`)

  try {
    const body = await request.json()
    const { name, description } = body

    if (!name) {
      return NextResponse.json({ error: "Client name is required" }, { status: 400 })
    }

    logger.info("Updating client", { ...context, clientId: params.id, name })

    // FIXED: Use client_id instead of id
    const result = await query(
      `UPDATE clients 
       SET name = $1, description = $2, updated_at = NOW()
       WHERE client_id = $3
       RETURNING *`,
      [name, description || null, params.id],
    )

    if (result.rows.length === 0) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 })
    }

    const client = result.rows[0]

    logger.info("Successfully updated client", {
      ...context,
      clientId: client.id,
      clientUuid: client.client_id,
    })

    return NextResponse.json(client)
  } catch (error) {
    return handleApiError(error, context)
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  const context = createRequestContext(request, `DELETE /api/clients/${params.id}`)

  try {
    logger.info("Deleting client", { ...context, clientId: params.id })

    // FIXED: Check agents using client_uuid field with the UUID parameter
    const agentCheck = await query("SELECT COUNT(*) as count FROM agents WHERE client_uuid = $1", [params.id])

    if (Number.parseInt(agentCheck.rows[0].count) > 0) {
      return NextResponse.json({ error: "Cannot delete client with associated agents" }, { status: 400 })
    }

    // FIXED: Use client_id instead of id
    const result = await query("DELETE FROM clients WHERE client_id = $1 RETURNING *", [params.id])

    if (result.rows.length === 0) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 })
    }

    logger.info("Successfully deleted client", {
      ...context,
      clientId: params.id,
    })

    return NextResponse.json({ message: "Client deleted successfully" })
  } catch (error) {
    return handleApiError(error, context)
  }
}