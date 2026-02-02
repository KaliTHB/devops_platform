// app/api/agents/status/route.ts - Fixed version to handle database structure
import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/session"
import { query } from "@/lib/postgres"
import {
  withErrorHandler,
  createRequestContext,
  UnauthorizedError,
} from "@/lib/api-error-handler"
import { logger } from "@/lib/logger"
import { toError } from "@/lib/error-utils"

export const dynamic = "force-dynamic"

export const GET = withErrorHandler(async (request: NextRequest) => {
  const context = createRequestContext(request)

  logger.info("Fetching agent status", context)

  const session = await getSession()
  if (!session?.user?.id) {
    throw new UnauthorizedError("Authentication required")
  }

  try {
    // First, check what tables and columns actually exist
    const tablesResult = await query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name IN ('agents', 'agent_heartbeats', 'agent_status_view')
    `)
    
    const availableTables = tablesResult.rows.map(row => row.table_name)
    const hasAgents = availableTables.includes('agents');
    const hasHeartbeats = availableTables.includes('agent_heartbeats');
    const hasStatusView = availableTables.includes('agent_status_view');

    logger.info("Available tables for agent status", { 
      ...context, 
      availableTables,
      hasAgents,
      hasHeartbeats,
      hasStatusView
    });

    let agents = [];

    if (hasStatusView) {
      // Try to use the agent_status_view if available, but handle missing columns gracefully
      try {
        const agentsResult = await query(`
          SELECT 
            id,
            agent_id,
            agent_name,
            hostname,
            ip_address,
            port,
            status as agent_status,
            version,
            os,
            cpu,
            memory,
            disk,
            description,
            last_seen,
            client_uuid,
            client_id,
            client_name,
            heartbeat_status,
            cpu_usage,
            memory_usage,
            heartbeat_last_seen as last_heartbeat,
            CASE 
              WHEN heartbeat_last_seen > NOW() - INTERVAL '5 minutes' THEN true
              ELSE false
            END as is_online,
            CASE
              WHEN status = 'ONLINE' AND heartbeat_last_seen > NOW() - INTERVAL '5 minutes' THEN 'healthy'
              WHEN status = 'ONLINE' AND heartbeat_last_seen > NOW() - INTERVAL '15 minutes' THEN 'warning'
              ELSE 'error'
            END as health_status,
            EXTRACT(EPOCH FROM (NOW() - heartbeat_last_seen)) as uptime_seconds,
            created_at,
            updated_at
          FROM agent_status_view
          ORDER BY agent_name ASC
        `);
        
        agents = agentsResult.rows;
      } catch (viewError) {
        logger.warn("Failed to use agent_status_view, falling back to manual join", { 
          ...context, 
          error: toError(viewError).message 
        });
        // Fall through to manual join
      }
    }

    if (agents.length === 0 && hasAgents && hasHeartbeats) {
      // First check what columns exist in agent_heartbeats
      const heartbeatColumnsResult = await query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name = 'agent_heartbeats' 
        AND table_schema = 'public'
      `);
      
      const heartbeatColumns = heartbeatColumnsResult.rows.map(row => row.column_name);
      const hasCpuUsage = heartbeatColumns.includes('cpu_usage');
      const hasMemoryUsage = heartbeatColumns.includes('memory_usage');
      const hasDiskUsage = heartbeatColumns.includes('disk_usage');
      const hasLastSeen = heartbeatColumns.includes('last_seen');
      const hasCreatedAt = heartbeatColumns.includes('created_at');
      
      // Use the correct timestamp column
      const timestampColumn = hasLastSeen ? 'last_seen' : 'created_at';
      
      logger.info("Agent heartbeats table columns found", {
        ...context,
        heartbeatColumns,
        timestampColumn
      });
      
      // Build dynamic heartbeat SELECT clause with correct column names
      const heartbeatFields = [
        'agent_uuid as agent_id',
        'status',
        `${timestampColumn}`
      ];
      
      if (hasCpuUsage) heartbeatFields.push('cpu_usage');
      if (hasMemoryUsage) heartbeatFields.push('memory_usage');  
      if (hasDiskUsage) heartbeatFields.push('disk_usage');
      
      // Join agents with heartbeats manually using correct column names
      const agentsResult = await query(`
        SELECT 
          a.id,
          a.agent_id,
          a.agent_name,
          a.hostname,
          a.ip_address,
          a.port,
          a.status as agent_status,
          a.version,
          a.os,
          a.cpu,
          a.memory,
          a.disk,
          a.description,
          a.last_seen,
          a.client_uuid,
          h.status as heartbeat_status,
          ${hasCpuUsage ? 'h.cpu_usage' : 'NULL as cpu_usage'},
          ${hasMemoryUsage ? 'h.memory_usage' : 'NULL as memory_usage'},
          ${hasDiskUsage ? 'h.disk_usage' : 'NULL as disk_usage'},
          h.${timestampColumn} as last_heartbeat,
          CASE 
            WHEN h.${timestampColumn} > NOW() - INTERVAL '5 minutes' THEN true
            ELSE false
          END as is_online,
          CASE
            WHEN a.status = 'ONLINE' AND h.${timestampColumn} > NOW() - INTERVAL '5 minutes' THEN 'healthy'
            WHEN a.status = 'ONLINE' AND h.${timestampColumn} > NOW() - INTERVAL '15 minutes' THEN 'warning'
            ELSE 'error'
          END as health_status,
          EXTRACT(EPOCH FROM (NOW() - h.${timestampColumn})) as uptime_seconds,
          a.created_at,
          a.updated_at
        FROM agents a
        LEFT JOIN (
          SELECT DISTINCT ON (agent_uuid) 
            ${heartbeatFields.join(', ')}
          FROM agent_heartbeats 
          ORDER BY agent_uuid, ${timestampColumn} DESC
        ) h ON a.agent_id = h.agent_id
        ORDER BY a.agent_name ASC
      `);
      
      agents = agentsResult.rows;
      
    } else if (agents.length === 0 && hasAgents) {
      // Only agents table available - no heartbeat data
      const agentsResult = await query(`
        SELECT 
          id,
          agent_id,
          agent_name,
          hostname,
          ip_address,
          port,
          status as agent_status,
          version,
          os,
          cpu,
          memory,
          disk,
          description,
          last_seen,
          client_uuid,
          NULL as heartbeat_status,
          NULL as cpu_usage,
          NULL as memory_usage,
          NULL as disk_usage,
          NULL as last_heartbeat,
          CASE 
            WHEN last_seen > NOW() - INTERVAL '5 minutes' THEN true
            ELSE false
          END as is_online,
          CASE
            WHEN status = 'ONLINE' AND last_seen > NOW() - INTERVAL '5 minutes' THEN 'healthy'
            WHEN status = 'ONLINE' AND last_seen > NOW() - INTERVAL '15 minutes' THEN 'warning'
            ELSE 'error'
          END as health_status,
          EXTRACT(EPOCH FROM (NOW() - last_seen)) as uptime_seconds,
          created_at,
          updated_at
        FROM agents
        ORDER BY agent_name ASC
      `);
      
      agents = agentsResult.rows;
      
    } else if (agents.length === 0) {
      // No agents table available - return empty result
      logger.warn("No agents table found in database", context);
      agents = [];
    }

    // Get client information if available
    if (agents.length > 0) {
      try {
        const clientsResult = await query(`
          SELECT client_id, name 
          FROM clients
        `);
        
        const clientsMap = new Map();
        clientsResult.rows.forEach(client => {
          clientsMap.set(client.client_id, client.name);
        });

        // Add client names to agents
        agents = agents.map(agent => ({
          ...agent,
          client_name: agent.client_uuid ? clientsMap.get(agent.client_uuid) || null : null
        }));
        
      } catch (clientError) {
        logger.warn("Failed to fetch client information", { 
          ...context, 
          error: toError(clientError).message 
        });
        // Continue without client information
      }
    }

    // Calculate summary statistics
    const totalAgents = agents.length;
    const onlineAgents = agents.filter(agent => agent.is_online).length;
    const offlineAgents = totalAgents - onlineAgents;
    const healthyAgents = agents.filter(agent => agent.health_status === 'healthy').length;
    const warningAgents = agents.filter(agent => agent.health_status === 'warning').length;
    const errorAgents = agents.filter(agent => agent.health_status === 'error').length;

    const summary = {
      total: totalAgents,
      online: onlineAgents,
      offline: offlineAgents,
      healthy: healthyAgents,
      warning: warningAgents,
      error: errorAgents
    };

    logger.info("Agent status fetched successfully", { 
      ...context, 
      totalAgents, 
      onlineAgents, 
      offlineAgents 
    });

    return NextResponse.json({
      success: true,
      agents,
      summary,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    const err = toError(error);
    logger.error("Error fetching agent status", toError(err), context);
    
    // Return a fallback response to prevent complete failure
    return NextResponse.json({
      success: false,
      error: err.message,
      agents: [],
      summary: {
        total: 0,
        online: 0,
        offline: 0,
        healthy: 0,
        warning: 0,
        error: 0
      },
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
})