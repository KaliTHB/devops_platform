import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/postgres"
import { 
  createRequestContext, 
  withErrorHandler, 
  UnauthorizedError,
  DatabaseError 
} from "@/lib/api-error-handler"
import { logger } from "@/lib/logger"
import { getSession } from "@/lib/session"
import { toError } from "@/lib/error-utils"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export const GET = withErrorHandler(async (request: NextRequest, { params }: { params: { id: string } }) => {
  const context = createRequestContext(request, `GET /api/agents/${params.id}/metrics`)
  const agentId = params.id

  logger.info("Fetching agent metrics", { ...context, agentId })

  const session = await getSession()
  if (!session.isLoggedIn) {
    throw new UnauthorizedError("Authentication required")
  }

  const { searchParams } = new URL(request.url)
  const timeframe = searchParams.get('timeframe') || '24h' // 1h, 6h, 24h, 7d
  const limit = parseInt(searchParams.get('limit') || '50')

  try {
    // Verify agent exists and user has permission
    const agentCheck = await query(`
      SELECT a.agent_id, a.agent_name, a.client_uuid, c.name as client_name
      FROM agents a
      LEFT JOIN clients c ON a.client_uuid = c.client_id
      WHERE a.agent_id = $1
    `, [agentId])

    if (agentCheck.rows.length === 0) {
      return NextResponse.json({ error: "Agent not found" }, { status: 404 })
    }

    const agent = agentCheck.rows[0]

    // Role-based permission check
    if (session.role !== "ADMIN") {
      if (session.clients && session.clients !== "ALL") {
        const clientIds = session.clients.split(",").filter(Boolean)
        if (!clientIds.includes(agent.client_uuid)) {
          throw new UnauthorizedError("Access denied: no permissions for this agent")
        }
      }
    }

    // Calculate time filter
    let timeFilter = ""
    switch (timeframe) {
      case '1h':
        timeFilter = "created_at >= NOW() - INTERVAL '1 hour'"
        break
      case '6h':
        timeFilter = "created_at >= NOW() - INTERVAL '6 hours'"
        break
      case '24h':
        timeFilter = "created_at >= NOW() - INTERVAL '24 hours'"
        break
      case '7d':
        timeFilter = "created_at >= NOW() - INTERVAL '7 days'"
        break
      default:
        timeFilter = "created_at >= NOW() - INTERVAL '24 hours'"
    }

    // Get heartbeat metrics
    const metricsQuery = `
      SELECT 
        agent_uuid,
        status,
        cpu_usage,
        memory_usage,
        disk_usage,
        network_in,
        network_out,
        tunnel_status,
        last_seen,
        created_at,
        EXTRACT(EPOCH FROM created_at) as timestamp
      FROM heartbeats 
      WHERE agent_uuid = $1 AND ${timeFilter}
      ORDER BY created_at DESC 
      LIMIT $2
    `

    const metricsResult = await query(metricsQuery, [agentId, limit])
    const metrics = metricsResult.rows || []

    // Get latest metric values for current status
    const latestMetrics = metrics.length > 0 ? metrics[0] : null

    // Calculate statistics
    const stats = metrics.length > 0 ? {
      cpu: {
        current: latestMetrics?.cpu_usage || 0,
        avg: metrics.reduce((sum, m) => sum + (m.cpu_usage || 0), 0) / metrics.length,
        max: Math.max(...metrics.map(m => m.cpu_usage || 0)),
        min: Math.min(...metrics.map(m => m.cpu_usage || 0))
      },
      memory: {
        current: latestMetrics?.memory_usage || 0,
        avg: metrics.reduce((sum, m) => sum + (m.memory_usage || 0), 0) / metrics.length,
        max: Math.max(...metrics.map(m => m.memory_usage || 0)),
        min: Math.min(...metrics.map(m => m.memory_usage || 0))
      },
      disk: {
        current: latestMetrics?.disk_usage || 0,
        avg: metrics.reduce((sum, m) => sum + (m.disk_usage || 0), 0) / metrics.length,
        max: Math.max(...metrics.map(m => m.disk_usage || 0)),
        min: Math.min(...metrics.map(m => m.disk_usage || 0))
      },
      network: {
        in: latestMetrics?.network_in || 0,
        out: latestMetrics?.network_out || 0,
        total_in: metrics.reduce((sum, m) => sum + (m.network_in || 0), 0),
        total_out: metrics.reduce((sum, m) => sum + (m.network_out || 0), 0)
      }
    } : {
      cpu: { current: 0, avg: 0, max: 0, min: 0 },
      memory: { current: 0, avg: 0, max: 0, min: 0 },
      disk: { current: 0, avg: 0, max: 0, min: 0 },
      network: { in: 0, out: 0, total_in: 0, total_out: 0 }
    }

    // Format metrics for charting
    const chartData = metrics.reverse().map(metric => ({
      timestamp: new Date(metric.created_at).toISOString(),
      time: new Date(metric.created_at).toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit' 
      }),
      cpu: Math.round(metric.cpu_usage || 0),
      memory: Math.round(metric.memory_usage || 0),
      disk: Math.round(metric.disk_usage || 0),
      network_in: Math.round((metric.network_in || 0) / 1024 / 1024), // Convert to MB
      network_out: Math.round((metric.network_out || 0) / 1024 / 1024) // Convert to MB
    }))

    // Calculate uptime percentage
    const onlineCount = metrics.filter(m => m.status === 'online' || m.status === 'ONLINE').length
    const uptimePercentage = metrics.length > 0 ? (onlineCount / metrics.length * 100) : 0

    const response = {
      success: true,
      agent: {
        id: agent.agent_id,
        name: agent.agent_name,
        client: agent.client_name
      },
      timeframe,
      metrics: {
        current: stats,
        history: chartData,
        uptime_percentage: Math.round(uptimePercentage * 100) / 100,
        data_points: metrics.length,
        latest_update: latestMetrics?.created_at || null
      }
    }

    logger.info("Agent metrics fetched successfully", { 
      ...context, 
      agentId,
      dataPoints: metrics.length,
      timeframe
    })

    return NextResponse.json(response)

  } catch (error) {
    logger.error("Failed to fetch agent metrics", toError(error), { ...context, agentId })
    throw new DatabaseError("Failed to fetch agent metrics from database", toError(error))
  }
})