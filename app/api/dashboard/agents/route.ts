// app/api/dashboard/agents/route.ts
import { NextResponse } from "next/server"
import { query } from "@/lib/postgres"
import { logger } from "@/lib/logger"
import { toError } from "@/lib/error-utils"

// Type definitions for proper TypeScript support
interface SystemInfo {
  cpu?: number | string;
  memory?: number | string;
  disk?: number | string;
  cpu_usage?: number;
  memory_usage?: number;
  disk_usage?: number;
  network_in?: number;
  network_out?: number;
  uptime?: number;
  load_average?: number[];
  [key: string]: any; // Allow additional properties
}

interface Agent {
  id: number;
  agent_id: string;
  agent_name: string;
  hostname: string;
  ip_address: string;
  status: string;
  version: string;
  os: string;
  cpu: string;
  memory: string;
  disk: string;
  environment: string[];
  last_seen: string;
  created_at: string;
  updated_at: string;
  client_name?: string;
  client_id?: string;
  heartbeat_last_seen?: string;
  heartbeat_status?: string;
  cpu_usage?: number;
  memory_usage?: number;
  system_info?: string;
  client_ip?: string;
  live_status?: string;
  seconds_since_heartbeat?: number;
}

export async function GET() {
  try {
    console.log("[API] Fetching live agent data for dashboard...")

    // Updated query to work with actual database schema
    const agentsQuery = `
      SELECT 
        a.id,
        a.agent_id,
        a.agent_name,
        a.hostname,
        a.ip_address,
        a.status,
        a.version,
        a.os,
        a.cpu,
        a.memory,
        a.disk,
        a.environment,
        a.last_seen,
        a.created_at,
        a.updated_at,
        c.name as client_name,
        c.client_id,
        -- Get latest heartbeat information
        h.last_seen as heartbeat_last_seen,
        h.status as heartbeat_status,
        h.cpu_usage,
        h.memory_usage,
        h.system_info,
        h.client_ip,
        -- Determine live status based on heartbeat age
        CASE 
          WHEN h.last_seen IS NULL THEN 'offline'
          WHEN EXTRACT(EPOCH FROM (NOW() - h.last_seen)) <= 900 THEN 'online'  -- 15 minutes
          WHEN EXTRACT(EPOCH FROM (NOW() - h.last_seen)) <= 1800 THEN 'maintenance'  -- 30 minutes  
          ELSE 'offline'
        END as live_status,
        EXTRACT(EPOCH FROM (NOW() - h.last_seen)) as seconds_since_heartbeat
      FROM agents a
      LEFT JOIN clients c ON a.client_uuid = c.client_id
      LEFT JOIN (
        SELECT DISTINCT ON (agent_uuid) 
          agent_uuid,
          last_seen,
          status,
          cpu_usage,
          memory_usage,
          disk_usage,
          system_info,
          client_ip,
          created_at
        FROM agent_heartbeats 
        ORDER BY agent_uuid, created_at DESC
      ) h ON a.agent_id = h.agent_uuid
      ORDER BY a.created_at DESC
    `

    const result = await query(agentsQuery)
    const agents: Agent[] = result.rows

    console.log(`[API] Found ${agents.length} agents`)

    // Transform data for dashboard with ENHANCED JSON parsing
    const dashboardAgents = agents.map(agent => {
      // ENHANCED: Parse system info safely with comprehensive error handling
      // In app/api/agents/route.ts and app/api/dashboard/agents/route.ts
    let systemInfo: SystemInfo = {}
    if (agent.system_info) {
      try {
        const systemInfoStr = String(agent.system_info)
        
        // Skip invalid values
        if (systemInfoStr === '[object Object]' || 
            systemInfoStr === 'null' || 
            systemInfoStr === 'undefined' ||
            systemInfoStr.trim() === '') {
          systemInfo = {}
        } else {
          // Try parsing if it looks like JSON
          const trimmed = systemInfoStr.trim()
          if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || 
              (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
            systemInfo = JSON.parse(trimmed)
          } else {
            systemInfo = {}
          }
        }
      } catch (error) {
        console.warn(`[API] Failed to parse system_info for agent ${agent.agent_id}:`, error)
        systemInfo = {}
      }
    }

      // Format resource usage with proper type handling
      const formatUsage = (value: any, unit: string = '%'): string => {
        if (value === null || value === undefined) return 'N/A'
        const numValue = parseFloat(String(value))
        return isNaN(numValue) ? 'N/A' : `${numValue.toFixed(1)}${unit}`
      }

      // Safe property access with fallbacks
      const getCpuUsage = (): string => {
        return formatUsage(
          agent.cpu_usage || 
          systemInfo.cpu || 
          systemInfo.cpu_usage || 
          0
        )
      }

      const getMemoryUsage = (): string => {
        return formatUsage(
          agent.memory_usage || 
          systemInfo.memory || 
          systemInfo.memory_usage || 
          0
        )
      }

      const getDiskUsage = (): string => {
        return formatUsage(
          systemInfo.disk || 
          systemInfo.disk_usage || 
          0
        )
      }

      // Return formatted agent data
      return {
        id: agent.agent_id,
        agent_id: agent.agent_id,
        agent_name: agent.agent_name,
        hostname: agent.hostname,
        ip_address: agent.ip_address,
        status: agent.live_status || agent.status || 'offline',
        version: agent.version,
        os: agent.os,
        client_name: agent.client_name || 'Unknown',
        environment: Array.isArray(agent.environment) ? 
          agent.environment[0] : 'production',
        
        // Resource information with safe access
        cpu: getCpuUsage(),
        memory: getMemoryUsage(),
        disk: getDiskUsage(),
        
        // Status information
        last_seen: agent.heartbeat_last_seen || agent.last_seen,
        heartbeat_status: agent.heartbeat_status,
        seconds_since_heartbeat: agent.seconds_since_heartbeat,
        
        // Timestamps
        created_at: agent.created_at,
        updated_at: agent.updated_at
      }
    })

    // Calculate summary statistics
    const stats = {
      total: dashboardAgents.length,
      online: dashboardAgents.filter(a => a.status === 'online').length,
      offline: dashboardAgents.filter(a => a.status === 'offline').length,
      maintenance: dashboardAgents.filter(a => a.status === 'maintenance').length,
      error: dashboardAgents.filter(a => a.status === 'error').length
    }

    console.log('[API] Agent statistics:', stats)

    return NextResponse.json({
      success: true,
      agents: dashboardAgents,
      stats,
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error("[API] Dashboard agents fetch failed:", error)
    
    // Use the proper error handler from lib/error-utils
    const errorObj = toError(error)
    logger.error("Dashboard agents API error", errorObj)

    // Return empty result instead of throwing error to prevent dashboard crashes
    return NextResponse.json({
      success: false,
      agents: [],
      stats: { total: 0, online: 0, offline: 0, maintenance: 0, error: 0 },
      error: errorObj.message,
      timestamp: new Date().toISOString()
    }, { status: 500 })
  }
}