// app/api/metrics/[uuid]/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/postgres'
import { authenticateAgentEndpoint } from '@/lib/agent-auth'

export async function POST(
  request: NextRequest,
  { params }: { params: { uuid: string } }
) {
  const agentUuid = params.uuid
  
  try {
    console.log(`[METRICS] Processing metrics for agent ${agentUuid}`)
    
    // Authenticate agent using dedicated auth function
    const authResult = await authenticateAgentEndpoint(request, agentUuid)
    
    if (!authResult.success) {
      console.warn(`[METRICS] Authentication failed for agent ${agentUuid}: ${authResult.error}`)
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
    console.log(`[METRICS] Authentication successful for agent ${agent.agent_name}`)
    
    // Check if metrics feature is enabled
    if (!agent.features.scrape_metrics) {
      console.warn(`[METRICS] Metrics feature not enabled for agent ${agentUuid}`)
      return NextResponse.json(
        { 
          success: false, 
          error: 'Metrics collection is not enabled for this agent' 
        },
        { status: 403 }
      )
    }
    
    // Parse metrics payload
    let metricsData
    try {
      metricsData = await request.json()
    } catch (parseError) {
      console.error(`[METRICS] Invalid JSON payload from agent ${agentUuid}`)
      return NextResponse.json(
        { 
          success: false, 
          error: 'Invalid JSON payload' 
        },
        { status: 400 }
      )
    }
    
    // Validate required fields
    if (!metricsData.agent_uuid || !metricsData.timestamp || !metricsData.metrics) {
      console.error(`[METRICS] Missing required fields from agent ${agentUuid}`)
      return NextResponse.json(
        { 
          success: false, 
          error: 'Missing required fields: agent_uuid, timestamp, metrics' 
        },
        { status: 400 }
      )
    }
    
    // Verify UUID matches
    if (metricsData.agent_uuid !== agentUuid) {
      console.error(`[METRICS] UUID mismatch for agent ${agentUuid}`)
      return NextResponse.json(
        { 
          success: false, 
          error: 'Agent UUID mismatch' 
        },
        { status: 400 }
      )
    }
    
    // Extract metrics data
    const metrics = metricsData.metrics
    const timestamp = new Date(metricsData.timestamp)
    
    // Insert metrics record
    await query(
      `INSERT INTO agent_metrics (
        agent_uuid,
        metric_type,
        cpu_cores,
        cpu_load_average,
        memory_heap_used,
        memory_heap_max,
        memory_heap_committed,
        memory_non_heap_used,
        memory_non_heap_committed,
        runtime_uptime,
        runtime_start_time,
        thread_count,
        raw_data,
        collected_at,
        created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, NOW())`,
      [
        agentUuid,
        metricsData.type || 'system_metrics',
        metrics.cpu?.cores || 0,
        metrics.cpu?.load_average || 0,
        metrics.memory?.heap_used || 0,
        metrics.memory?.heap_max || 0,
        metrics.memory?.heap_committed || 0,
        metrics.memory?.non_heap_used || 0,
        metrics.memory?.non_heap_committed || 0,
        metrics.runtime?.uptime || 0,
        metrics.runtime?.start_time || 0,
        metrics.runtime?.thread_count || 0,
        JSON.stringify(metricsData),
        timestamp
      ]
    )
    
    console.log(`[METRICS] Successfully processed metrics for agent ${agent.agent_name}`)
    
    // Return success response
    return NextResponse.json({
      success: true,
      message: 'Metrics received successfully',
      agent: {
        uuid: agent.agent_id,
        name: agent.agent_name,
        features_enabled: agent.features
      },
      processed_at: new Date().toISOString()
    })
    
  } catch (error) {
    console.error(`[METRICS] Error processing metrics for agent ${agentUuid}:`, error)
    
    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error during metrics processing' 
      },
      { status: 500 }
    )
  }
}

// Handle unsupported methods
export async function GET() {
  return NextResponse.json(
    { error: 'Method not allowed. Use POST for metrics.' },
    { status: 405 }
  )
}

export async function PUT() {
  return NextResponse.json(
    { error: 'Method not allowed. Use POST for metrics.' },
    { status: 405 }
  )
}

export async function DELETE() {
  return NextResponse.json(
    { error: 'Method not allowed. Use POST for metrics.' },
    { status: 405 }
  )
}