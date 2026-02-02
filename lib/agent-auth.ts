// lib/agent-auth.ts - Agent Authentication for Specific Endpoints (FIXED)
import { NextRequest } from "next/server"
import { query } from "@/lib/postgres"

export interface AgentAuthResult {
  success: boolean
  agent?: {
    agent_id: string
    agent_name: string
    client_uuid: string
    token_expires_at: Date
    features: {
      scrape_logs: boolean
      scrape_dockerlogs: boolean
      scrape_metrics: boolean
      scrape_dockermetrics: boolean
    }
  }
  error?: string
  errorCode?: string
  statusCode?: number
}

export interface AgentSecurityAuditData {
  agent_uuid?: string
  event_type: string
  client_ip: string
  user_agent: string
  details: Record<string, any>
  success: boolean
}

/**
 * Authenticate agent for specific API endpoints: /api/heartbeat/[uuid], /api/metrics/[uuid], /api/log/[uuid]
 * This function bypasses other middlewares and provides dedicated auth for these endpoints only.
 */
export async function authenticateAgentEndpoint(
  request: NextRequest, 
  expectedAgentUuid: string
): Promise<AgentAuthResult> {
  const context = { function: 'authenticateAgentEndpoint', agent_id: expectedAgentUuid }
  
  try {
    console.log(`[AUTH] Agent authentication started for ${expectedAgentUuid}`)

    // Extract Authorization header (Bearer token format)
    const authHeader = request.headers.get("Authorization")
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      console.warn(`[AUTH] Missing or invalid authorization header for agent ${expectedAgentUuid}`)
      
      await logAgentSecurityEvent({
        agent_uuid: expectedAgentUuid,
        event_type: "AUTH_MISSING_TOKEN",
        client_ip: getClientIP(request),
        user_agent: request.headers.get("User-Agent") || "unknown",
        details: { endpoint: request.url },
        success: false
      })

      return {
        success: false,
        error: "Authentication required: Bearer token missing",
        errorCode: "MISSING_AUTH_TOKEN",
        statusCode: 401
      }
    }

    const authToken = authHeader.replace("Bearer ", "").trim()
    
    // Validate token format (should be 64 characters from database)
    if (!authToken || authToken.length < 32) {
      console.warn(`[AUTH] Invalid token format for agent ${expectedAgentUuid}`)
      
      await logAgentSecurityEvent({
        agent_uuid: expectedAgentUuid,
        event_type: "AUTH_INVALID_TOKEN_FORMAT",
        client_ip: getClientIP(request),
        user_agent: request.headers.get("User-Agent") || "unknown",
        details: { tokenLength: authToken?.length || 0 },
        success: false
      })

      return {
        success: false,
        error: "Invalid authentication token format",
        errorCode: "INVALID_TOKEN_FORMAT",
        statusCode: 401
      }
    }

    // Verify UUID header matches parameter (additional security)
    const agentUuidHeader = request.headers.get("X-Agent-UUID")
    if (agentUuidHeader && agentUuidHeader !== expectedAgentUuid) {
      console.warn(`[AUTH] UUID mismatch for agent ${expectedAgentUuid}`)
      
      await logAgentSecurityEvent({
        agent_uuid: expectedAgentUuid,
        event_type: "AUTH_UUID_MISMATCH",
        client_ip: getClientIP(request),
        user_agent: request.headers.get("User-Agent") || "unknown",
        details: { 
          expectedUuid: expectedAgentUuid,
          headerUuid: agentUuidHeader 
        },
        success: false
      })

      return {
        success: false,
        error: "Agent UUID verification failed",
        errorCode: "UUID_MISMATCH", 
        statusCode: 403
      }
    }

    // ✅ FIXED: Query agent with feature_config instead of individual columns
    const agentResult = await query(
      `SELECT 
        agent_id, 
        agent_name, 
        client_uuid, 
        auth_token, 
        token_expires_at,
        feature_config,
        status,
        created_at
       FROM agents 
       WHERE agent_id = $1 AND auth_token = $2`,
      [expectedAgentUuid, authToken]
    )

    if (agentResult.rows.length === 0) {
      console.warn(`[AUTH] Agent not found or invalid token for ${expectedAgentUuid}`)
      
      await logAgentSecurityEvent({
        agent_uuid: expectedAgentUuid,
        event_type: "AUTH_INVALID_CREDENTIALS",
        client_ip: getClientIP(request),
        user_agent: request.headers.get("User-Agent") || "unknown",
        details: { tokenPrefix: authToken.substring(0, 8) + "..." },
        success: false
      })

      return {
        success: false,
        error: "Authentication failed: Invalid agent or token", 
        errorCode: "INVALID_CREDENTIALS",
        statusCode: 403
      }
    }

    const agent = agentResult.rows[0]
    
    // Check token expiration
    const tokenExpiry = new Date(agent.token_expires_at)
    const now = new Date()
    
    if (tokenExpiry < now) {
      console.warn(`[AUTH] Expired authentication token for agent ${expectedAgentUuid}`)
      
      await logAgentSecurityEvent({
        agent_uuid: expectedAgentUuid,
        event_type: "AUTH_TOKEN_EXPIRED", 
        client_ip: getClientIP(request),
        user_agent: request.headers.get("User-Agent") || "unknown",
        details: { 
          tokenExpiry: tokenExpiry.toISOString(),
          agent_name: agent.agent_name 
        },
        success: false
      })

      return {
        success: false,
        error: "Authentication token expired",
        errorCode: "TOKEN_EXPIRED",
        statusCode: 401
      }
    }

    // Check if agent is active (allow both ONLINE and OFFLINE status)
    if (agent.status !== 'ONLINE' && agent.status !== 'OFFLINE') {
      console.warn(`[AUTH] Agent not in active status: ${agent.status} for ${expectedAgentUuid}`)

      await logAgentSecurityEvent({
        agent_uuid: expectedAgentUuid,
        event_type: "AUTH_AGENT_INACTIVE",
        client_ip: getClientIP(request),
        user_agent: request.headers.get("User-Agent") || "unknown", 
        details: {
          agent_name: agent.agent_name,
          status: agent.status
        },
        success: false
      })

      return {
        success: false,
        error: "Agent is not in active status",
        errorCode: "AGENT_INACTIVE", 
        statusCode: 403
      }
    }

    // ✅ FIXED: Parse feature_config JSONB column to extract features
    const featureConfig = agent.feature_config || {}
    const features = {
      scrape_logs: Boolean(featureConfig.scrape_logs || featureConfig.scrape_nodelogs || false),
      scrape_dockerlogs: Boolean(featureConfig.scrape_dockerlogs || false),
      scrape_metrics: Boolean(featureConfig.scrape_metrics || featureConfig.scrape_nodemetrics || false),
      scrape_dockermetrics: Boolean(featureConfig.scrape_dockermetrics || false)
    }

    // Success - log successful authentication
    await logAgentSecurityEvent({
      agent_uuid: expectedAgentUuid,
      event_type: "AUTH_SUCCESS",
      client_ip: getClientIP(request),
      user_agent: request.headers.get("User-Agent") || "unknown",
      details: {
        agent_name: agent.agent_name,
        client_uuid: agent.client_uuid,
        endpoint: request.url,
        features_enabled: Object.keys(featureConfig).filter(key => featureConfig[key] === true)
      },
      success: true
    })

    console.log(`[AUTH] Agent authentication successful for ${agent.agent_name} (${expectedAgentUuid})`)
    console.log(`[AUTH] Agent features:`, features)

    return {
      success: true,
      agent: {
        agent_id: agent.agent_id,
        agent_name: agent.agent_name,
        client_uuid: agent.client_uuid,
        token_expires_at: tokenExpiry,
        features
      }
    }

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error)
    console.error(`[AUTH] Agent authentication error for ${expectedAgentUuid}:`, errorMessage)
    
    await logAgentSecurityEvent({
      agent_uuid: expectedAgentUuid,
      event_type: "AUTH_SYSTEM_ERROR",
      client_ip: getClientIP(request),
      user_agent: request.headers.get("User-Agent") || "unknown",
      details: {
        error: errorMessage
      },
      success: false
    })

    return {
      success: false,
      error: "Authentication system error",
      errorCode: "AUTH_SYSTEM_ERROR", 
      statusCode: 500
    }
  }
}

/**
 * Extract client IP from request
 */
function getClientIP(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for") ||
    request.headers.get("x-real-ip") ||
    request.headers.get("x-client-ip") ||
    "unknown"
  )
}

/**
 * Log security audit events for agent authentication
 */
async function logAgentSecurityEvent(data: AgentSecurityAuditData): Promise<void> {
  try {
    await query(
      `INSERT INTO agent_security_audit (
        agent_uuid,
        event_type, 
        client_ip,
        user_agent,
        details,
        success,
        created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, NOW())`,
      [
        data.agent_uuid,
        data.event_type,
        data.client_ip,
        data.user_agent,
        JSON.stringify(data.details),
        data.success
      ]
    )
  } catch (error) {
    console.error(`[AUTH] Failed to log security event:`, error instanceof Error ? error.message : String(error))
  }
}

/**
 * Validate agent authentication token format
 */
export function isValidAgentToken(token: string): boolean {
  return Boolean(
    token && 
    token.length >= 32 && 
    token.length <= 255 && 
    /^[A-Za-z0-9]+$/.test(token)
  )
}

/**
 * Check if endpoint requires agent authentication
 */
export function requiresAgentAuth(pathname: string): boolean {
  const agentEndpoints = [
    '/api/heartbeat/',
    '/api/metrics/',
    '/api/log/'
  ]
  
  return agentEndpoints.some(endpoint => pathname.startsWith(endpoint))
}