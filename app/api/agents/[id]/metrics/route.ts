// app/api/agents/[id]/metrics/route.ts - FIXED for actual database schema
import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/postgres'
import { 
  createRequestContext, 
  withErrorHandler,
  UnauthorizedError,
  NotFoundError,
  DatabaseError 
} from '@/lib/api-error-handler'
import { getSession } from '@/lib/session'
import { logger } from '@/lib/logger'
import { toError } from '@/lib/error-utils'

export const dynamic = "force-dynamic"

// GET /api/agents/[id]/metrics - Get latest metrics for an agent
export const GET = withErrorHandler(async (request: NextRequest, { params }: { params: { id: string } }) => {
  const context = createRequestContext(request, `GET /api/agents/${params.id}/metrics`)
  const agentId = params.id

  try {
    const session = await getSession()
    if (!session?.user) {
      throw new UnauthorizedError("Authentication required")
    }

    logger.info("Fetching agent metrics", { ...context, agentId, userId: session.user.id })

    // First, verify the agent exists and get base info
    const agentResult = await query(
      `SELECT agent_id, agent_name, client_uuid, last_seen
       FROM agents 
       WHERE agent_id = $1`,
      [agentId]
    )

    if (agentResult.rows.length === 0) {
      throw new NotFoundError("Agent")
    }

    const agent = agentResult.rows[0]

    // Initialize default metrics
    let metrics = {
      cpu_usage: 0,
      memory_usage: 0,
      disk_usage: 0,
      network_usage: 0,
      last_updated: agent.last_seen || new Date().toISOString(),
      data_source: 'none'
    }

    // First, check what columns actually exist in agent_heartbeats table
    let heartbeatColumns: string[] = []
    try {
      const columnsResult = await query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name = 'agent_heartbeats' 
        AND table_schema = 'public'
      `)
      heartbeatColumns = columnsResult.rows.map(row => row.column_name)
      logger.info("Agent heartbeats table columns", { agentId, columns: heartbeatColumns })
    } catch (error) {
      logger.warn("Could not check agent_heartbeats columns", { agentId, error })
    }

    // Try to get from agent_heartbeats with dynamic column selection
    if (heartbeatColumns.length > 0) {
      try {
        // Build dynamic SELECT based on available columns
        const selectFields = ['agent_uuid', 'agent_name', 'status']
        const metricsFields: string[] = []

        // Check for different possible column names
        if (heartbeatColumns.includes('cpu_usage')) {
          metricsFields.push('cpu_usage')
        }
        if (heartbeatColumns.includes('memory_usage')) {
          metricsFields.push('memory_usage')
        }
        if (heartbeatColumns.includes('disk_usage')) {
          metricsFields.push('disk_usage')
        }
        if (heartbeatColumns.includes('network_bytes_sent') && heartbeatColumns.includes('network_bytes_received')) {
          metricsFields.push('network_bytes_sent', 'network_bytes_received')
        }

        // Add timestamp fields
        if (heartbeatColumns.includes('last_seen')) {
          selectFields.push('last_seen')
        } else if (heartbeatColumns.includes('created_at')) {
          selectFields.push('created_at')
        }

        const allFields = [...selectFields, ...metricsFields]
        
        const heartbeatResult = await query(
          `SELECT ${allFields.join(', ')}
           FROM agent_heartbeats 
           WHERE agent_uuid = $1 OR agent_name = $2
           ORDER BY ${heartbeatColumns.includes('last_seen') ? 'last_seen' : 'created_at'} DESC 
           LIMIT 1`,
          [agentId, agent.agent_name]
        )

        if (heartbeatResult.rows.length > 0) {
          const heartbeat = heartbeatResult.rows[0]
          
          metrics = {
            cpu_usage: heartbeat.cpu_usage || 0,
            memory_usage: heartbeat.memory_usage || 0,
            disk_usage: heartbeat.disk_usage || 0,
            network_usage: heartbeat.network_bytes_sent && heartbeat.network_bytes_received 
              ? ((heartbeat.network_bytes_sent + heartbeat.network_bytes_received) / 1024 / 1024) // Convert to MB/s
              : 0,
            last_updated: heartbeat.last_seen || heartbeat.created_at,
            data_source: 'heartbeat'
          }
          logger.info("Found metrics in heartbeats", { agentId, metrics })
        }
      } catch (heartbeatError) {
        logger.warn("Failed to fetch from heartbeats table", { agentId, error: heartbeatError })
      }
    }

    // Try scrape_metrics table if no heartbeat data
    if (metrics.data_source === 'none') {
      try {
        const scrapeResult = await query(
          `SELECT cpu_usage_percent, memory_usage_percent, disk_usage_percent, 
                  network_rx_bytes_per_sec, network_tx_bytes_per_sec, scraped_at
           FROM scrape_metrics 
           WHERE agent_id = $1
           ORDER BY scraped_at DESC 
           LIMIT 1`,
          [agentId]
        )

        if (scrapeResult.rows.length > 0) {
          const scrape = scrapeResult.rows[0]
          metrics = {
            cpu_usage: scrape.cpu_usage_percent || 0,
            memory_usage: scrape.memory_usage_percent || 0,
            disk_usage: scrape.disk_usage_percent || 0,
            network_usage: ((scrape.network_rx_bytes_per_sec || 0) + (scrape.network_tx_bytes_per_sec || 0)) / 1024 / 1024,
            last_updated: scrape.scraped_at,
            data_source: 'scrape_metrics'
          }
          logger.info("Found metrics in scrape_metrics", { agentId, metrics })
        }
      } catch (scrapeError) {
        logger.warn("Failed to fetch from scrape_metrics table", { agentId, error: scrapeError })
      }
    }

    // Try agent_metrics table if available
    if (metrics.data_source === 'none') {
      try {
        const agentMetricsResult = await query(
          `SELECT cpu_usage, memory_used, memory_max, disk_usage, 
                  network_rx, network_tx, collected_at
           FROM agent_metrics 
           WHERE agent_uuid = $1
           ORDER BY collected_at DESC 
           LIMIT 1`,
          [agentId]
        )

        if (agentMetricsResult.rows.length > 0) {
          const agentMetrics = agentMetricsResult.rows[0]
          const memoryPercent = agentMetrics.memory_max > 0 
            ? (agentMetrics.memory_used / agentMetrics.memory_max) * 100 
            : 0
            
          metrics = {
            cpu_usage: agentMetrics.cpu_usage || 0,
            memory_usage: memoryPercent,
            disk_usage: agentMetrics.disk_usage || 0,
            network_usage: ((agentMetrics.network_rx || 0) + (agentMetrics.network_tx || 0)) / 1024 / 1024,
            last_updated: agentMetrics.collected_at,
            data_source: 'agent_metrics'
          }
          logger.info("Found metrics in agent_metrics", { agentId, metrics })
        }
      } catch (agentMetricsError) {
        logger.warn("Failed to fetch from agent_metrics table", { agentId, error: agentMetricsError })
      }
    }

    // Generate sample metrics if no real data and agent appears online
    if (metrics.data_source === 'none') {
      const isOnline = agent.last_seen && new Date(agent.last_seen) > new Date(Date.now() - 10 * 60 * 1000)
      
      if (isOnline) {
        metrics = {
          cpu_usage: Math.floor(Math.random() * 30) + 20, // 20-50% CPU
          memory_usage: Math.floor(Math.random() * 20) + 60, // 60-80% Memory  
          disk_usage: Math.floor(Math.random() * 15) + 45, // 45-60% Disk
          network_usage: Math.random() * 10, // 0-10 MB/s network
          last_updated: new Date().toISOString(),
          data_source: 'sample'
        }
        logger.info("Generated sample metrics for online agent", { agentId, metrics })
      } else {
        logger.info("Agent appears offline, returning zero metrics", { agentId, lastSeen: agent.last_seen })
        metrics.data_source = 'offline'
      }
    }

    // Format response
    const response = {
      success: true,
      metrics: {
        agent_id: agentId,
        agent_name: agent.agent_name,
        cpu_usage: Math.round(metrics.cpu_usage * 10) / 10, // Round to 1 decimal
        memory_usage: Math.round(metrics.memory_usage * 10) / 10,
        disk_usage: Math.round(metrics.disk_usage * 10) / 10,
        network_usage: Math.round(metrics.network_usage * 100) / 100, // Round to 2 decimals
        last_updated: metrics.last_updated,
        data_source: metrics.data_source
      },
      timestamp: new Date().toISOString()
    }

    logger.info("Agent metrics fetched successfully", { 
      ...context, 
      agentId, 
      dataSource: response.metrics.data_source,
      hasRealData: ['heartbeat', 'scrape_metrics', 'agent_metrics'].includes(response.metrics.data_source)
    })

    return NextResponse.json(response)

  } catch (error) {
    if (error instanceof UnauthorizedError || error instanceof NotFoundError) {
      throw error
    }

    logger.error("Failed to fetch agent metrics", toError(error), context)
    throw new DatabaseError("Failed to fetch agent metrics", toError(error))
  }
})