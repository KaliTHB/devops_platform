// app/api/requests/route.ts
import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/postgres"
import { 
  createRequestContext, 
  withErrorHandler,
  UnauthorizedError,
  ValidationError,
  DatabaseError 
} from "@/lib/api-error-handler"
import { getSession } from "@/lib/session"
import { logger } from "@/lib/logger"
import { toError } from "@/lib/error-utils"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

async function createRequestNotification(
  userId: string | number,
  requestId: number,
  type: string,
  title: string,
  message: string,
  actionUrl?: string,
) {
  try {
    await query(
      `INSERT INTO app_notifications (user_id, request_id, title, message, type, action_url, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW())`,
      [userId, requestId, title, message, type, actionUrl || null],
    )
    //  Fixed: Convert numbers to strings for logging context
    logger.info("Request notification created", { 
      userId: userId.toString(), 
      requestId: requestId.toString(), 
      type, 
      title 
    })
  } catch (error) {
    //  Fixed: Convert numbers to strings for logging context
    logger.error("Failed to create request notification", toError(error), { 
      userId: userId.toString(), 
      requestId: requestId.toString(), 
      type 
    })
  }
}

// GET handler - Fetch all requests from database
async function getRequestsHandler(request: NextRequest) {
  const context = createRequestContext(request, "GET /api/requests")

  try {
    const session = await getSession()
    if (!session?.user) {
      throw new UnauthorizedError("Authentication required")
    }

    logger.info("Fetching requests list", { ...context, userId: session.user.id })

    // Get status counts using actual database status values
    const statusCountsResult = await query(`
      SELECT 
        status,
        COUNT(*) as count
      FROM requests 
      GROUP BY status
    `).catch((error) => {
      logger.error("Database query failed during status counts fetch", toError(error), context)
      return { rows: [] } // Return empty results on error instead of throwing
    })

    // Get all requests with user details
    const result = await query(`
      SELECT 
        r.*,
        u1.email as requested_by_email,
        u1.name as requested_by_name,
        u2.email as assigned_to_email,
        u2.name as assigned_to_name
      FROM requests r
      LEFT JOIN users u1 ON r.requested_by = u1.id
      LEFT JOIN users u2 ON r.assigned_to = u2.id
      ORDER BY r.created_at DESC
    `).catch((error) => {
      logger.error("Database query failed during requests fetch", toError(error), context)
      throw new DatabaseError("Failed to fetch requests from database", toError(error))
    })

    // Transform status counts into an object for easier use
    const statusCounts = statusCountsResult.rows.reduce((acc: Record<string, number>, row: any) => {
      acc[row.status] = parseInt(row.count)
      return acc
    }, {})

    logger.info("Requests fetched successfully", { 
      ...context, 
      requestCount: result.rows.length,
      statusCounts 
    })

    return NextResponse.json({
      requests: result.rows,
      statusCounts,
      success: true
    })

  } catch (error) {
    // withErrorHandler will automatically handle the error conversion and response
    throw error
  }
}

// POST handler - Create new request
async function createRequestHandler(request: NextRequest) {
  const context = createRequestContext(request, "POST /api/requests")

  try {
    const session = await getSession()
    if (!session?.user) {
      throw new UnauthorizedError("Authentication required")
    }

    const body = await request.json().catch((error) => {
      logger.error("Invalid JSON in request creation", error, context)
      throw new ValidationError("Invalid JSON in request body")
    })

    const { title, description, priority, assigned_to } = body

    // Validate required fields
    if (!title || typeof title !== 'string' || title.trim().length === 0) {
      throw new ValidationError("Title is required and must be a non-empty string", "title")
    }

    if (!priority || !['low', 'medium', 'high', 'critical'].includes(priority)) {
      throw new ValidationError("Priority must be one of: low, medium, high, critical", "priority")
    }

    // Validate assigned_to if provided
    let assignedToUserId: number | null = null
    if (assigned_to) {
      const parsedAssignedTo = typeof assigned_to === 'string' ? 
        parseInt(assigned_to, 10) : assigned_to
      if (!isNaN(parsedAssignedTo) && parsedAssignedTo > 0) {
        assignedToUserId = parsedAssignedTo
      }
    }

    logger.info("Creating new request", { 
      ...context, 
      userId: session.user.id,
      title: title.substring(0, 50) + (title.length > 50 ? '...' : ''),
      assignedTo: assignedToUserId
    })

    const result = await query(
      `INSERT INTO requests (title, description, priority, status, requested_by, assigned_to, created_at, updated_at)
       VALUES ($1, $2, $3, 'pending', $4, $5, NOW(), NOW())
       RETURNING *`,
      [title.trim(), description?.trim() || null, priority, session.user.id, assignedToUserId],
    ).catch((error) => {
      logger.error("Database query failed during request creation", toError(error), context)
      throw new DatabaseError("Failed to create request in database", toError(error))
    })

    const newRequest = result.rows[0]

    // Create notification for the requester
    await createRequestNotification(
      session.user.id,
      newRequest.id,
      "request_created",
      "Request Created",
      `Your request "${newRequest.title}" has been created successfully`,
      `/requests/${newRequest.id}`,
    )

    // Create notification for assignee if assigned
    if (assignedToUserId && assignedToUserId.toString() !== session.user.id.toString()) {
      await createRequestNotification(
        assignedToUserId,
        newRequest.id,
        "request_assigned",
        "New Request Assigned",
        `You have been assigned a new request: "${newRequest.title}"`,
        `/requests/${newRequest.id}`,
      )
    }

    logger.info("Request created successfully", {
      ...context,
      requestId: newRequest.id,
      title: newRequest.title
    })

    return NextResponse.json({
      success: true,
      request: newRequest,
      message: "Request created successfully"
    })

  } catch (error) {
    // withErrorHandler will automatically handle the error conversion and response
    throw error
  }
}

// Export handlers using withErrorHandler wrapper
export const GET = withErrorHandler(async (request: NextRequest) => {
  return await getRequestsHandler(request)
})

export const POST = withErrorHandler(async (request: NextRequest) => {
  return await createRequestHandler(request)
})