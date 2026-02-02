// app/api/dashboard/activity/route.ts
import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/postgres"
import { 
  createRequestContext, 
  withErrorHandler,
  UnauthorizedError,
  DatabaseError 
} from "@/lib/api-error-handler"
import { getSession } from "@/lib/session"
import { logger } from "@/lib/logger"
import { toError } from "@/lib/error-utils"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// Types for the response data
interface ActivityItem {
  id: string
  type: string
  message: string
  user: string
  resource: string
  status: "success" | "error" | "warning" | "info"
  timestamp: string
  details: any
  agent_name?: string
  job_name?: string
}

interface ActivityResponse {
  activities: ActivityItem[],
  error?: string  // Add this line
  pagination: {
    page: number
    limit: number
    total: number
    pages: number
  }
}

// Helper functions for mapping database data to UI format
function mapActionToType(action: string, resource: string): string {
  const actionLower = action.toLowerCase()
  const resourceLower = resource.toLowerCase()
  
  // Job-related activities
  if (actionLower.includes('job_completed') || actionLower.includes('completed')) {
    return 'job_completed'
  } else if (actionLower.includes('job_failed') || actionLower.includes('failed')) {
    return 'job_failed'
  } else if (actionLower.includes('job_started') || actionLower.includes('started')) {
    return 'job_created'
  } else if (resourceLower.includes('job')) {
    return 'job_created'
  }
  
  // Authentication activities
  else if (actionLower.includes('login') || actionLower.includes('signin')) {
    return 'user_login'
  } else if (actionLower.includes('logout') || actionLower.includes('signout')) {
    return 'user_logout'
  }
  
  // Agent activities
  else if (actionLower.includes('agent_connected') || actionLower.includes('heartbeat')) {
    return 'agent_connected'
  } else if (actionLower.includes('agent_disconnected') || actionLower.includes('offline')) {
    return 'agent_disconnected'
  } else if (resourceLower.includes('agent')) {
    return 'agent_connected'
  }
  
  // User management
  else if (actionLower.includes('user_created') || actionLower.includes('create') && resourceLower.includes('user')) {
    return 'user_created'
  }
  
  // Settings and configuration
  else if (actionLower.includes('settings') || actionLower.includes('config') || actionLower.includes('update')) {
    return 'settings_updated'
  }
  
  // Default to system activity
  else {
    return 'system_activity'
  }
}

function formatActivityMessage(action: string, resource: string, details: any): string {
  try {
    // Try to create a meaningful message from the data
    if (details && typeof details === 'object') {
      if (details.agent_name) {
        return `${action} for agent "${details.agent_name}"`
      } else if (details.job_name) {
        return `${action} for job "${details.job_name}"`
      } else if (details.user_name) {
        return `${action} by user "${details.user_name}"`
      } else if (details.resource_name) {
        return `${action} on ${details.resource_name}`
      } else if (details.message) {
        return details.message
      }
    }
    
    // Fallback to action and resource
    return `${action} on ${resource}`
  } catch {
    return `${action} on ${resource}`
  }
}

function mapSeverityToStatus(severity: string): "success" | "error" | "warning" | "info" {
  switch (severity.toLowerCase()) {
    case 'error':
    case 'critical':
      return 'error'
    case 'warning':
    case 'warn':
      return 'warning'
    case 'success':
    case 'completed':
      return 'success'
    default:
      return 'info'
  }
}

function formatTimestamp(timestamp: Date | string): string {
  try {
    const date = typeof timestamp === 'string' ? new Date(timestamp) : timestamp
    const now = new Date()
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / 60000)
    
    if (diffInMinutes < 1) return 'just now'
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`
    return `${Math.floor(diffInMinutes / 1440)}d ago`
  } catch {
    return 'unknown'
  }
}

// Main handler function - ONLY LIVE DATA
const getActivityHandler = async (request: NextRequest) => {
  const context = createRequestContext(request, "GET /api/dashboard/activity")

  try {
    const session = await getSession()

    if (!session?.user) {
      throw new UnauthorizedError("Authentication required")
    }

    logger.info("Fetching live activity feed data", { ...context, userId: session.user.id })

    // Get query parameters
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 50) // Max 50 items
    const timeFilter = searchParams.get('timeFilter') || '24h'
    const activityType = searchParams.get('type') || 'all'

    // Build time filter interval
    const timeInterval = timeFilter === '1h' ? '1 hour' : 
                        timeFilter === '7d' ? '7 days' : 
                        timeFilter === '30d' ? '30 days' : '24 hours'

    // Count total records for pagination
    const countResult = await query(`
      SELECT COUNT(*) as total
      FROM audit_logs al
      WHERE al.created_at > NOW() - INTERVAL '${timeInterval}'
      AND ($1 = 'all' OR al.log_type = $1)
    `, [activityType]).catch((error) => {
      logger.error("Failed to count audit logs", toError(error), context)
      throw new DatabaseError("Failed to count activities", toError(error))
    })

    const totalCount = parseInt(countResult.rows[0]?.total || '0')

    // Fetch actual audit log data with user and related information
    const result = await query(`
      SELECT 
        al.id,
        al.action,
        al.resource,
        al.details,
        al.severity,
        al.log_type,
        al.ip_address,
        al.created_at,
        u.name as user_name,
        u.email as user_email,
        a.agent_name,
        j.job_name
      FROM audit_logs al
      LEFT JOIN users u ON al.user_id = u.id
      LEFT JOIN agents a ON al.agent_id = a.agent_id
      LEFT JOIN jobs j ON al.job_id = j.id
      WHERE al.created_at > NOW() - INTERVAL '${timeInterval}'
      AND ($1 = 'all' OR al.log_type = $1)
      ORDER BY al.created_at DESC
      LIMIT $2
      OFFSET $3
    `, [activityType, limit, (page - 1) * limit]).catch((error) => {
      logger.error("Database query failed during activity fetch", toError(error), context)
      throw new DatabaseError("Failed to fetch activities from database", toError(error))
    })

    logger.debug("Database query result", {
      ...context,
      hasResult: !!result,
      hasRows: !!result?.rows,
      isRowsArray: Array.isArray(result?.rows),
      rowCount: result?.rows?.length || 0,
      totalCount
    })

    let activities: ActivityItem[] = []

    // Process database results - NO FALLBACK TO DUMMY DATA
    if (result && result.rows && Array.isArray(result.rows)) {
      activities = result.rows.map((row, index) => {
        try {
          return {
            id: row.id?.toString() || `activity_${index}`,
            type: mapActionToType(row.action || '', row.resource || ''),
            message: formatActivityMessage(row.action || '', row.resource || '', row.details),
            user: row.user_name || row.user_email || "System",
            resource: row.resource || 'unknown',
            status: mapSeverityToStatus(row.severity || 'info'),
            timestamp: formatTimestamp(row.created_at || new Date()),
            details: row.details || {},
            agent_name: row.agent_name || undefined,
            job_name: row.job_name || undefined
          } as ActivityItem
        } catch (mappingError) {
          logger.error("Error mapping activity row", toError(mappingError), { ...context, row })
          return {
            id: `error_${index}`,
            type: "system_activity",
            message: "Error processing activity data",
            user: "System",
            resource: "error",
            status: "error" as const,
            timestamp: formatTimestamp(new Date()),
            details: { error: "Mapping failed" }
          }
        }
      })

      logger.info("Live activity data retrieved successfully", {
        ...context,
        userId: session.user.id,
        activitiesCount: activities.length,
        totalCount,
        timeFilter,
        activityType
      })
    } else {
      logger.info("No activity records found in database", {
        ...context,
        timeFilter,
        activityType,
        totalCount
      })
      activities = [] // Return empty array, NO sample data
    }

    // Return response with pagination info
    const totalPages = Math.ceil(totalCount / limit)

    logger.info("Activity feed response ready", {
      ...context,
      userId: session.user.id,
      activitiesCount: activities.length,
      totalCount,
      totalPages
    })

    return NextResponse.json({
      success: true,
      activities: activities,
      pagination: {
        page,
        limit,
        total: totalCount,
        pages: totalPages
      },
      metadata: {
        timeFilter,
        activityType,
        hasData: activities.length > 0,
        dataSource: "live_database"
      }
    })

  } catch (error) {
    logger.error("Error in activity feed handler", toError(error), context)
    throw error
  }
}

// Export the handler using withErrorHandler wrapper
export const GET = withErrorHandler(getActivityHandler)