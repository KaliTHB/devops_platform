// app/api/heartbeat/[uuid]/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/postgres'
import { authenticateAgentEndpoint } from '@/lib/agent-auth'
import { toError } from '@/lib/error-utils'

export const dynamic = 'force-dynamic'
export const revalidate = 0

interface HeartbeatData {
  agent_uuid: string;
  client_uuid: string;
  agent_name: string;
  status: string;
  timestamp: number;
  system_info: Record<string, any>;
}

export async function POST(
  request: NextRequest,
  { params }: { params: { uuid: string } }
) {
  const agentUuid = params.uuid
  
  try {
    console.log(`[HEARTBEAT] Processing heartbeat for agent ${agentUuid}`)
    
    // Authenticate agent
    const authResult = await authenticateAgentEndpoint(request, agentUuid)
    
    if (!authResult.success) {
      console.warn(`[HEARTBEAT] Authentication failed for agent ${agentUuid}: ${authResult.error}`)
      return NextResponse.json(
        { 
          success: false, 
          error: authResult.error,
          code: authResult.errorCode 
        },
        { status: authResult.statusCode || 401 }
      )
    }
    
    const agent = authResult.agent!
    console.log(`[HEARTBEAT] Authentication successful for agent ${agent.agent_name}`)
    
    // Parse heartbeat payload
    let heartbeatData: HeartbeatData
    try {
      heartbeatData = await request.json()
      console.log("heartbeat",heartbeatData)
    } catch (parseError) {
      console.error(`[HEARTBEAT] Invalid JSON payload from agent ${agentUuid}`, parseError)
      return NextResponse.json(
        { 
          success: false, 
          error: 'Invalid JSON payload' 
        },
        { status: 400 }
      )
    }
    
    // Validate required fields
    const requiredFields = ['agent_uuid', 'client_uuid', 'agent_name', 'status', 'timestamp']
    const missingFields = requiredFields.filter(field => !heartbeatData[field as keyof HeartbeatData])
    
    if (missingFields.length > 0) {
      console.error(`[HEARTBEAT] Missing required fields from agent ${agentUuid}:`, missingFields)
      return NextResponse.json(
        { 
          success: false, 
          error: `Missing required fields: ${missingFields.join(', ')}` 
        },
        { status: 400 }
      )
    }
    
    // Verify UUID matches route parameter
    if (heartbeatData.agent_uuid !== agentUuid) {
      console.error(`[HEARTBEAT] UUID mismatch for agent ${agentUuid}`)
      return NextResponse.json(
        { 
          success: false, 
          error: 'Agent UUID mismatch' 
        },
        { status: 400 }
      )
    }

    // Validate timestamp (should be within reasonable range)
    const now = Math.floor(Date.now() / 1000)
    const timeDiff = Math.abs(now - heartbeatData.timestamp)
    if (timeDiff > 3600) { // More than 1 hour difference
      console.warn(`[HEARTBEAT] Timestamp seems off for agent ${agentUuid}. Diff: ${timeDiff}s`)
    }
    
    // Serialize system_info to JSONB
    let systemInfoJson: string
    try {
      // Ensure system_info is an object
      if (typeof heartbeatData.system_info !== 'object' || heartbeatData.system_info === null) {
        heartbeatData.system_info = {}
      }
      
      systemInfoJson = JSON.stringify(heartbeatData.system_info)
      
      // Validate that it's proper JSON by parsing it back
      JSON.parse(systemInfoJson)
    } catch (error) {
      console.warn(`[HEARTBEAT] Failed to serialize system_info for agent ${agentUuid}:`, error)
      systemInfoJson = '{}'
    }

    console.log(`[HEARTBEAT] Processing heartbeat data for agent ${agentUuid}:`, {
      agent_name: heartbeatData.agent_name,
      client_uuid: heartbeatData.client_uuid,
      status: heartbeatData.status,
      timestamp: heartbeatData.timestamp,
      system_info_size: systemInfoJson.length
    })
    
    // Try to update existing heartbeat record first (UPSERT pattern)
    const updateResult = await query(
      `UPDATE agent_heartbeats SET
        agent_name = $2,
        status = $3,
        timestamp = $4,
        system_info = $5::jsonb,
        updated_at = CURRENT_TIMESTAMP
       WHERE agent_uuid = $1 AND client_uuid = $6
       RETURNING id, created_at, updated_at`,
      [
        heartbeatData.agent_uuid,     // $1
        heartbeatData.agent_name,     // $2  
        heartbeatData.status,         // $3
        heartbeatData.timestamp,      // $4
        systemInfoJson,               // $5
        heartbeatData.client_uuid     // $6
      ]
    )
    
    let heartbeatRecord
    let isNewRecord = false
    
    if (updateResult.rowCount && updateResult.rowCount > 0) {
      console.log(`[HEARTBEAT] Successfully updated existing heartbeat for agent ${agentUuid}`)
      heartbeatRecord = updateResult.rows[0]
    } else {
      // No existing record found, create new one
      console.log(`[HEARTBEAT] Creating new heartbeat record for agent ${agentUuid}`)
      
      const insertResult = await query(
        `INSERT INTO agent_heartbeats (
          agent_uuid, 
          client_uuid,
          agent_name,
          status, 
          timestamp,
          system_info,
          created_at,
          updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6::jsonb, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        RETURNING id, created_at, updated_at`,
        [
          heartbeatData.agent_uuid,     // $1
          heartbeatData.client_uuid,    // $2
          heartbeatData.agent_name,     // $3
          heartbeatData.status,         // $4
          heartbeatData.timestamp,      // $5
          systemInfoJson                // $6
        ]
      )
      
      heartbeatRecord = insertResult.rows[0]
      isNewRecord = true
      console.log(`[HEARTBEAT] Successfully created new heartbeat record for agent ${agentUuid}`)
    }
    
    // Update agent status in agents table
    try {
      await query(
        `UPDATE agents 
         SET status = $2, 
             last_seen = CURRENT_TIMESTAMP,
             updated_at = CURRENT_TIMESTAMP
         WHERE agent_id = $1`,
        [agentUuid, heartbeatData.status === 'ACTIVE' ? 'ONLINE' : 'OFFLINE']
      )
      console.log(`[HEARTBEAT] Updated agent status for ${agentUuid}`)
    } catch (agentUpdateError) {
      console.warn(`[HEARTBEAT] Failed to update agent status for ${agentUuid}:`, agentUpdateError)
      // Don't fail the heartbeat if agent table update fails
    }
    
    console.log(`[HEARTBEAT] Successfully processed heartbeat for agent ${heartbeatData.agent_name}`)
    
    // Return success response
    return NextResponse.json({
      success: true,
      message: 'Heartbeat received successfully',
      data: {
        id: heartbeatRecord.id,
        agent_uuid: heartbeatData.agent_uuid,
        client_uuid: heartbeatData.client_uuid,
        agent_name: heartbeatData.agent_name,
        status: heartbeatData.status,
        timestamp: heartbeatData.timestamp,
        is_new_record: isNewRecord,
        created_at: heartbeatRecord.created_at,
        updated_at: heartbeatRecord.updated_at
      },
      config: {
        next_heartbeat_interval: 900000, // 15 minutes in milliseconds
        metrics_interval: 1800000,       // 30 minutes
        logs_interval: 600000            // 10 minutes
      },
      server_time: new Date().toISOString()
    })
    
  } catch (error) {
    const errorObj = toError(error)
    console.error(`[HEARTBEAT] Error processing heartbeat for agent ${agentUuid}:`, errorObj)
    
    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error during heartbeat processing',
        details: errorObj.message,
        agent_uuid: agentUuid
      },
      { status: 500 }
    )
  }
}

// GET method - retrieve heartbeat status
export async function GET(
  request: NextRequest,
  { params }: { params: { uuid: string } }
) {
  const agentUuid = params.uuid
  
  try {
    // Authenticate agent for GET requests too
    const authResult = await authenticateAgentEndpoint(request, agentUuid)
    
    if (!authResult.success) {
      return NextResponse.json(
        { 
          success: false, 
          error: authResult.error
        },
        { status: authResult.statusCode || 401 }
      )
    }
    
    // Get latest heartbeat for this agent
    const result = await query(
      `SELECT 
        id,
        agent_uuid,
        client_uuid,
        agent_name,
        status,
        timestamp,
        system_info,
        created_at,
        updated_at,
        EXTRACT(EPOCH FROM (CURRENT_TIMESTAMP - updated_at)) as seconds_since_update
      FROM agent_heartbeats 
      WHERE agent_uuid = $1 
      ORDER BY updated_at DESC 
      LIMIT 1`,
      [agentUuid]
    )
    
    if (result.rows.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: 'No heartbeat found for this agent',
          agent_uuid: agentUuid
        },
        { status: 404 }
      )
    }
    
    const heartbeat = result.rows[0]
    
    // Determine if agent is considered offline (no heartbeat in 30 minutes)
    const isOffline = heartbeat.seconds_since_update > 1800
    
    return NextResponse.json({
      success: true,
      data: {
        ...heartbeat,
        is_offline: isOffline,
        status_computed: isOffline ? 'OFFLINE' : heartbeat.status,
        seconds_since_update: Math.floor(heartbeat.seconds_since_update)
      }
    })
    
  } catch (error) {
    const errorObj = toError(error)
    console.error(`[HEARTBEAT] Error getting heartbeat for agent ${agentUuid}:`, errorObj)
    
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to retrieve heartbeat data',
        details: errorObj.message
      },
      { status: 500 }
    )
  }
}

// Handle unsupported methods
export async function PUT(
  request: NextRequest,
  { params }: { params: { uuid: string } }
) {
  return NextResponse.json(
    { 
      success: false,
      error: 'Method not allowed',
      agent_uuid: params.uuid,
      supported_methods: ['POST', 'GET']
    },
    { status: 405 }
  )
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { uuid: string } }
) {
  return NextResponse.json(
    { 
      success: false,
      error: 'Method not allowed',
      agent_uuid: params.uuid,
      supported_methods: ['POST', 'GET']
    },
    { status: 405 }
  )
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { uuid: string } }
) {
  return NextResponse.json(
    { 
      success: false,
      error: 'Method not allowed',
      agent_uuid: params.uuid,
      supported_methods: ['POST', 'GET']
    },
    { status: 405 }
  )
}