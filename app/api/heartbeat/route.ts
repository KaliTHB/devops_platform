// app/api/heartbeat/route.ts
import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/postgres"
import { logger } from "@/lib/logger"
import { toError } from "@/lib/error-utils"

interface HeartbeatData {
  agent_uuid: string;
  status: string;
  cpu_usage?: number;
  memory_usage?: number;
  disk_usage?: number;
  system_info?: any; // Can be object or string
  network_in?: number;
  network_out?: number;
  uptime?: number;
  load_average?: number[];
  processes?: number;
  connections?: number;
}

export async function POST(request: NextRequest) {
  try {
    const heartbeatData: HeartbeatData = await request.json()
    
    // Validate required fields
    if (!heartbeatData.agent_uuid) {
      return NextResponse.json(
        { error: 'agent_uuid is required' }, 
        { status: 400 }
      )
    }

    // Properly serialize system_info before storing
    let systemInfoJson: string | null = null
if (heartbeatData.system_info !== undefined && heartbeatData.system_info !== null) {
  try {
    if (typeof heartbeatData.system_info === 'string') {
      // Handle string inputs
      const trimmed = heartbeatData.system_info.trim()
      
      if (trimmed === '' || 
          trimmed === 'null' || 
          trimmed === 'undefined' || 
          trimmed === '[object Object]') {
        // Invalid string values - use empty object
        systemInfoJson = '{}'
      } else {
        // Try to parse and validate the JSON string
        try {
          const parsed = JSON.parse(trimmed)
          systemInfoJson = JSON.stringify(parsed)
        } catch (parseError) {
          // If parsing fails, wrap the string value in an object
          systemInfoJson = JSON.stringify({ raw_value: trimmed })
          console.warn(`[HEARTBEAT] Wrapped invalid JSON string for agent ${heartbeatData.agent_uuid}:`, trimmed)
        }
      }
    } else if (typeof heartbeatData.system_info === 'object') {
      // Handle object inputs - stringify properly
      systemInfoJson = JSON.stringify(heartbeatData.system_info)
    } else {
      // Handle other types (number, boolean, etc.)
      systemInfoJson = JSON.stringify({ 
        value: heartbeatData.system_info,
        type: typeof heartbeatData.system_info 
      })
    }
  } catch (error) {
    console.error(`[HEARTBEAT] Failed to serialize system_info for agent ${heartbeatData.agent_uuid}:`, error)
    systemInfoJson = '{}'
  }
} else {
  // system_info is null or undefined
  systemInfoJson = '{}'
}

// Ensure we never store invalid JSON strings
if (!systemInfoJson || systemInfoJson === 'null' || systemInfoJson === '[object Object]') {
  systemInfoJson = '{}'
}

    // Get client IP
    const clientIp = request.headers.get('x-forwarded-for') || 
                     request.headers.get('x-real-ip') || 
                     'unknown'

    // Insert heartbeat with properly formatted JSON
    await query(`
      INSERT INTO agent_heartbeats (
        agent_uuid, 
        status, 
        cpu_usage, 
        memory_usage, 
        disk_usage, 
        system_info, 
        client_ip,
        network_in,
        network_out,
        uptime,
        load_average,
        processes,
        connections,
        last_seen,
        created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, NOW(), NOW())
    `, [
      heartbeatData.agent_uuid,
      heartbeatData.status || 'unknown',
      heartbeatData.cpu_usage || null,
      heartbeatData.memory_usage || null,
      heartbeatData.disk_usage || null,
      systemInfoJson, // This should now be valid JSON string or null
      clientIp,
      heartbeatData.network_in || null,
      heartbeatData.network_out || null,
      heartbeatData.uptime || null,
      heartbeatData.load_average ? JSON.stringify(heartbeatData.load_average) : null,
      heartbeatData.processes || null,
      heartbeatData.connections || null
    ])

    // Update agent last_seen timestamp
    await query(`
      UPDATE agents 
      SET last_seen = NOW(), status = $2
      WHERE agent_id = $1
    `, [heartbeatData.agent_uuid, heartbeatData.status || 'online'])

    logger.info('Heartbeat received and processed', {
      agent_uuid: heartbeatData.agent_uuid,
      status: heartbeatData.status,
      system_info_type: typeof heartbeatData.system_info,
      system_info_length: systemInfoJson?.length || 0
    })

    return NextResponse.json({ 
      success: true,
      message: 'Heartbeat processed successfully',
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    const errorObj = toError(error)
    logger.error('Heartbeat processing failed:', errorObj)

    return NextResponse.json({
      success: false,
      error: 'Failed to process heartbeat',
      details: errorObj.message
    }, { status: 500 })
  }
}

export async function GET() {
  try {
    // Get recent heartbeats for monitoring
    const result = await query(`
      SELECT 
        agent_uuid,
        status,
        cpu_usage,
        memory_usage,
        disk_usage,
        system_info,
        client_ip,
        last_seen,
        created_at,
        EXTRACT(EPOCH FROM (NOW() - last_seen)) as seconds_ago
      FROM agent_heartbeats 
      ORDER BY created_at DESC 
      LIMIT 100
    `)

    return NextResponse.json({
      success: true,
      heartbeats: result.rows,
      total: result.rows.length,
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    const errorObj = toError(error)
    logger.error('Failed to fetch heartbeats:', errorObj)

    return NextResponse.json({
      success: false,
      error: 'Failed to fetch heartbeats',
      details: errorObj.message
    }, { status: 500 })
  }
}