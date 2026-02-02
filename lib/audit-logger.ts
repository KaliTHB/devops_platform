// lib/audit-logger.ts - Updated with correct resource types
import { query } from "./postgres"
import { logger } from "./logger"
import { toError } from "./error-utils"
import { getIronSession } from "iron-session"
import { sessionOptions, type SessionData } from "./session"
import { GeolocationService, type LocationInfo } from "./geolocation"

// FIXED: Use exact resource types that match the database constraint
export const RESOURCE_TYPES = {
  AUTHENTICATION: 'Authentication',
  JOB_MANAGEMENT: 'Job Management', 
  AGENT_MANAGEMENT: 'Agent Management',
  USER_MANAGEMENT: 'User Management',
  SYSTEM_SETTINGS: 'System Settings',
  CLIENT_MANAGEMENT: 'Client Management',
  REQUEST_MANAGEMENT: 'Request Management',
  NOTIFICATION_MANAGEMENT: 'Notification Management'
} as const

// Standardized log types
export const LOG_TYPES = {
  SECURITY: 'security',
  COMPLIANCE: 'compliance', 
  APPLICATION: 'application',
  PERFORMANCE: 'performance',
  SYSTEM: 'system'
} as const

// Severity levels
export const SEVERITY_LEVELS = {
  INFO: 'info',
  WARNING: 'warning', 
  ERROR: 'error',
  CRITICAL: 'critical'
} as const

export type ResourceType = keyof typeof RESOURCE_TYPES
export type LogType = keyof typeof LOG_TYPES
export type SeverityLevel = keyof typeof SEVERITY_LEVELS

interface AuditLogParams {
  action: string
  resource: ResourceType | string // Allow both constant and string for flexibility
  userId?: string | number // Allow both string and number
  agentId?: string | number // Allow both string and number
  jobId?: string | number // Allow both string and number
  clientId?: string | number // Allow both string and number
  details?: Record<string, any>
  severity?: SeverityLevel | string
  logType?: LogType | string // Optional - will be auto-determined if not provided
  request?: Request
}

class AuditLogger {
  private extractRequestInfo(request?: Request): { ipAddress: string; userAgent: string } {
    if (!request) {
      return { ipAddress: "unknown", userAgent: "unknown" }
    }

    const ipAddress =
      request.headers.get("x-forwarded-for") ||
      request.headers.get("x-real-ip") ||
      request.headers.get("cf-connecting-ip") ||
      "unknown"

    const userAgent = request.headers.get("user-agent") || "unknown"

    return { ipAddress, userAgent }
  }

  private async isAdminDemoUser(request?: Request): Promise<boolean> {
    if (!request) return false

    try {
      const session = await getIronSession<SessionData>(request, new Response(), sessionOptions)
      return session.isAdminDemo === true
    } catch {
      return false
    }
  }

  private getLogTypeFromResource(resource: string): string {
    const resourceLogTypeMap: Record<string, string> = {
      // New standardized types (proper case with spaces)
      'Authentication': LOG_TYPES.SECURITY,
      'User Management': LOG_TYPES.COMPLIANCE,
      'Agent Management': LOG_TYPES.APPLICATION,
      'Job Management': LOG_TYPES.APPLICATION,
      'Client Management': LOG_TYPES.APPLICATION,
      'Request Management': LOG_TYPES.APPLICATION,
      'Notification Management': LOG_TYPES.APPLICATION,
      'System Settings': LOG_TYPES.SYSTEM,
      
      // Legacy mappings for backward compatibility (lowercase with underscores)
      'authentication': LOG_TYPES.SECURITY,
      'user_management': LOG_TYPES.COMPLIANCE,
      'agent_management': LOG_TYPES.APPLICATION,
      'job_management': LOG_TYPES.APPLICATION,
      'client_management': LOG_TYPES.APPLICATION,
      'request_management': LOG_TYPES.APPLICATION,
      'notification_management': LOG_TYPES.APPLICATION,
      'system_settings': LOG_TYPES.SYSTEM,
      
      // Legacy mappings (uppercase constants)
      'AUTHENTICATION': LOG_TYPES.SECURITY,
      'USER_MANAGEMENT': LOG_TYPES.COMPLIANCE,
      'AGENT_MANAGEMENT': LOG_TYPES.APPLICATION,
      'JOB_MANAGEMENT': LOG_TYPES.APPLICATION,
      'CLIENT_MANAGEMENT': LOG_TYPES.APPLICATION,
      'REQUEST_MANAGEMENT': LOG_TYPES.APPLICATION,
      'NOTIFICATION_MANAGEMENT': LOG_TYPES.APPLICATION,
      'SYSTEM_SETTINGS': LOG_TYPES.SYSTEM,
      
      // Additional legacy mappings
      'SECURITY': LOG_TYPES.SECURITY,
      'USER': LOG_TYPES.COMPLIANCE,
      'AGENT': LOG_TYPES.APPLICATION,
      'JOB': LOG_TYPES.APPLICATION,
      'SYSTEM': LOG_TYPES.SYSTEM,
      'PERFORMANCE': LOG_TYPES.PERFORMANCE,
    }

    return resourceLogTypeMap[resource] || LOG_TYPES.APPLICATION
  }

  private normalizeResourceType(resource: ResourceType | string): string {
    // If it's already a standardized value, return it
    if (Object.values(RESOURCE_TYPES).includes(resource as any)) {
      return resource
    }

    // If it's a constant key, get the value
    if (typeof resource === 'string' && resource in RESOURCE_TYPES) {
      return RESOURCE_TYPES[resource as ResourceType]
    }

    // Legacy mappings for backward compatibility
    const legacyMappings: Record<string, string> = {
      // Proper case variations
      'Security': RESOURCE_TYPES.AUTHENTICATION,
      'User Management': RESOURCE_TYPES.USER_MANAGEMENT,
      'Agent Management': RESOURCE_TYPES.AGENT_MANAGEMENT,
      'Job Management': RESOURCE_TYPES.JOB_MANAGEMENT,
      'System': RESOURCE_TYPES.SYSTEM_SETTINGS,
      'Settings': RESOURCE_TYPES.SYSTEM_SETTINGS,
      'Client Management': RESOURCE_TYPES.CLIENT_MANAGEMENT,
      'Request Management': RESOURCE_TYPES.REQUEST_MANAGEMENT,
      'Notification Management': RESOURCE_TYPES.NOTIFICATION_MANAGEMENT,
      
      // Lowercase with underscores (old format)
      'authentication': RESOURCE_TYPES.AUTHENTICATION,
      'user_management': RESOURCE_TYPES.USER_MANAGEMENT,
      'agent_management': RESOURCE_TYPES.AGENT_MANAGEMENT,
      'job_management': RESOURCE_TYPES.JOB_MANAGEMENT,
      'system_settings': RESOURCE_TYPES.SYSTEM_SETTINGS,
      'client_management': RESOURCE_TYPES.CLIENT_MANAGEMENT,
      'request_management': RESOURCE_TYPES.REQUEST_MANAGEMENT,
      'notification_management': RESOURCE_TYPES.NOTIFICATION_MANAGEMENT,
      
      // Uppercase constants (legacy)
      'AUTHENTICATION': RESOURCE_TYPES.AUTHENTICATION,
      'USER_MANAGEMENT': RESOURCE_TYPES.USER_MANAGEMENT,
      'AGENT_MANAGEMENT': RESOURCE_TYPES.AGENT_MANAGEMENT,
      'JOB_MANAGEMENT': RESOURCE_TYPES.JOB_MANAGEMENT,
      'SYSTEM_SETTINGS': RESOURCE_TYPES.SYSTEM_SETTINGS,
      'CLIENT_MANAGEMENT': RESOURCE_TYPES.CLIENT_MANAGEMENT,
      'REQUEST_MANAGEMENT': RESOURCE_TYPES.REQUEST_MANAGEMENT,
      'NOTIFICATION_MANAGEMENT': RESOURCE_TYPES.NOTIFICATION_MANAGEMENT,
    }

    return legacyMappings[resource] || resource
  }

  private normalizeSeverity(severity?: SeverityLevel | string): string {
    if (!severity) return SEVERITY_LEVELS.INFO

    // If it's already a standardized value, return it
    if (Object.values(SEVERITY_LEVELS).includes(severity as any)) {
      return severity
    }

    // If it's a constant key, get the value
    if (typeof severity === 'string' && severity.toUpperCase() in SEVERITY_LEVELS) {
      return SEVERITY_LEVELS[severity.toUpperCase() as SeverityLevel]
    }

    // Default fallback
    return SEVERITY_LEVELS.INFO
  }

  private normalizeLogType(logType?: LogType | string): string {
    if (!logType) return LOG_TYPES.APPLICATION

    // If it's already a standardized value, return it
    if (Object.values(LOG_TYPES).includes(logType as any)) {
      return logType
    }

    // If it's a constant key, get the value
    if (typeof logType === 'string' && logType.toUpperCase() in LOG_TYPES) {
      return LOG_TYPES[logType.toUpperCase() as LogType]
    }

    // Default fallback
    return LOG_TYPES.APPLICATION
  }

  /**
   * Single audit logging function
   * @param params - Audit log parameters
   * @example
   * // Authentication event
   * await auditLogger.log({
   *   action: "User Login Success",
   *   resource: RESOURCE_TYPES.AUTHENTICATION, // Now resolves to "Authentication"
   *   userId: "123",
   *   severity: SEVERITY_LEVELS.INFO,
   *   details: { email: "user@example.com" },
   *   request
   * })
   * 
   * // Agent update event
   * await auditLogger.log({
   *   action: "Agent Updated",
   *   resource: RESOURCE_TYPES.AGENT_MANAGEMENT, // Now resolves to "Agent Management"
   *   agentId: "agent-123",
   *   severity: SEVERITY_LEVELS.INFO,
   *   details: { agent_name: "web-server-01", enabled_features: 2 },
   *   request
   * })
   */
  async log(params: AuditLogParams): Promise<void> {
    try {
      const isAdminDemo = await this.isAdminDemoUser(params.request)
      if (isAdminDemo) {
        logger.info("Skipping audit log for admin demo user", { 
          action: params.action, 
          resource: params.resource 
        })
        return
      }

      const { ipAddress, userAgent } = this.extractRequestInfo(params.request)
      
      // Normalize and validate parameters
      const normalizedResource = this.normalizeResourceType(params.resource)
      const normalizedSeverity = this.normalizeSeverity(params.severity)
      const normalizedLogType = params.logType 
        ? this.normalizeLogType(params.logType)
        : this.getLogTypeFromResource(normalizedResource)

      // Get location info if available
      let locationInfo: LocationInfo | null = null
      try {
        if (ipAddress && ipAddress !== "unknown") {
          locationInfo = await GeolocationService.getLocationFromIP(ipAddress)
        }
      } catch (error) {
        logger.warn("Failed to get location info", { 
          ipAddress, 
          error: toError(error).message 
        })
      }

      // Convert IDs to appropriate types
      const userId = params.userId ? parseInt(params.userId.toString()) : null
      const agentId = params.agentId ? params.agentId.toString() : null
      const jobId = params.jobId ? parseInt(params.jobId.toString()) : null
      const clientId = params.clientId ? params.clientId.toString() : null

      // Insert audit log
      const insertQuery = `
        INSERT INTO audit_logs (
          action, resource, user_id, agent_id, job_id, client_id,
          details, ip_address, user_agent, severity, log_type,
          location_country, location_state, location_city, location_full
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
      `

      const insertParams = [
        params.action,
        normalizedResource, // Now uses proper case: "Agent Management"
        userId,
        agentId,
        jobId,
        clientId,
        JSON.stringify(params.details || {}),
        ipAddress,
        userAgent,
        normalizedSeverity,
        normalizedLogType,
        locationInfo?.country || null,
        locationInfo?.state || null,
        locationInfo?.city || null,
        locationInfo?.full || null
      ]

      await query(insertQuery, insertParams)

      logger.info("Audit log created successfully", {
        action: params.action,
        resource: normalizedResource,
        severity: normalizedSeverity,
        logType: normalizedLogType,
        userId : params.userId ? params.userId.toString() : undefined,
        agentId,
        jobId,
        clientId
      })

    } catch (error) {
      logger.error("Failed to create audit log", toError(error), {
        action: params.action,
        resource: params.resource,
        userId: params.userId ? params.userId.toString() : undefined,
        agentId: params.agentId,
        jobId: params.jobId,
        clientId: params.clientId
      })
      // Don't throw the error to prevent audit logging from breaking the main functionality
    }
  }
}

// Export singleton instance
export const auditLogger = new AuditLogger()