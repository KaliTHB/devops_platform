import { NextRequest, NextResponse } from "next/server"
import { HeartbeatOperations, HeartbeatData } from "@/lib/database-operations"
import { query } from "@/lib/postgres"

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // Validate required fields
    if (!body.agent_uuid || !body.agent_name || !body.status) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required fields",
          details: "agent_uuid, agent_name, and status are required"
        },
        { status: 400 }
      )
    }

    const heartbeatData: HeartbeatData = {
      agent_uuid: body.agent_uuid,
      agent_name: body.agent_name,
      status: body.status,
      cpu_usage: body.cpu_usage,
      memory_usage: body.memory_usage,
      memory_total: body.memory_total,
      memory_used: body.memory_used,
      swap_usage: body.swap_usage,
      swap_total: body.swap_total,
      swap_used: body.swap_used,
      disk_read_bytes: body.disk_read_bytes,
      disk_write_bytes: body.disk_write_bytes,
      network_bytes_sent: body.network_bytes_sent,
      network_bytes_received: body.network_bytes_received,
      uptime_seconds: body.uptime_seconds,
      load_average: body.load_average,
      tunnel_status: body.tunnel_status || 'connected'
    }

    const result = await HeartbeatOperations.storeHeartbeat(heartbeatData)

    // Also update agent's last_seen timestamp
    await query(
      "UPDATE agents SET last_seen = NOW(), status = $1 WHERE agent_id = $2",
      [body.status, body.agent_uuid]
    )

    return NextResponse.json({
      success: true,
      data: {
        heartbeat: result
      },
      message: "Heartbeat stored successfully in agent_heartbeats"
    })

  } catch (error) {
    console.error("Failed to store heartbeat in agent_heartbeats:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Failed to store heartbeat in agent_heartbeats",
        details: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const agent_uuid = searchParams.get("agent_uuid")
    const agent_name = searchParams.get("agent_name")
    const limit = parseInt(searchParams.get("limit") || "100")

    if (agent_uuid) {
      if (limit === 1) {
        // Get latest heartbeat
        const heartbeat = await HeartbeatOperations.getLatestHeartbeat(agent_uuid)
        return NextResponse.json({
          success: true,
          data: { heartbeat }
        })
      } else {
        // Get heartbeat history
        const heartbeats = await HeartbeatOperations.getHeartbeatHistory(agent_uuid, limit)
        return NextResponse.json({
          success: true,
          data: { heartbeats }
        })
      }
    } else if (agent_name) {
      const heartbeat = await HeartbeatOperations.getLatestHeartbeatByName(agent_name)
      return NextResponse.json({
        success: true,
        data: { heartbeat }
      })
    } else {
      // Get all latest heartbeats
      const heartbeats = await HeartbeatOperations.getAllLatestHeartbeats()
      return NextResponse.json({
        success: true,
        data: { heartbeats }
      })
    }

  } catch (error) {
    console.error("Failed to fetch heartbeats from agent_heartbeats:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch heartbeats from agent_heartbeats",
        details: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    )
  }
}

// Health check endpoint for agents
export async function PATCH(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const agent_uuid = searchParams.get("agent_uuid")

    if (!agent_uuid) {
      return NextResponse.json(
        {
          success: false,
          error: "agent_uuid is required"
        },
        { status: 400 }
      )
    }

    const health = await HeartbeatOperations.getAgentHealthStatus(agent_uuid)
    
    return NextResponse.json({
      success: true,
      data: { health }
    })

  } catch (error) {
    console.error("Failed to get agent health from agent_heartbeats:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Failed to get agent health from agent_heartbeats",
        details: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    )
  }
}

// Additional endpoint to get heartbeat statistics
export async function OPTIONS(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const agent_uuid = searchParams.get("agent_uuid")
    const hours = parseInt(searchParams.get("hours") || "24")

    if (!agent_uuid) {
      return NextResponse.json(
        {
          success: false,
          error: "agent_uuid is required"
        },
        { status: 400 }
      )
    }

    const stats = await HeartbeatOperations.getHeartbeatStats(agent_uuid, hours)
    const trends = await HeartbeatOperations.getHeartbeatTrends(agent_uuid, hours)
    
    return NextResponse.json({
      success: true,
      data: { 
        stats,
        trends 
      }
    })

  } catch (error) {
    console.error("Failed to get heartbeat stats from agent_heartbeats:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Failed to get heartbeat stats from agent_heartbeats", 
        details: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    )
  }
}