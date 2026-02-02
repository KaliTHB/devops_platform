// app/api/requests/[id]/route.ts - COMPLETE FIX for all type errors
import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/postgres"
import { 
  createRequestContext, 
  withErrorHandler,
  UnauthorizedError,
  ValidationError,
  DatabaseError,
  NotFoundError
} from "@/lib/api-error-handler"
import { getSession } from "@/lib/session"
import { logger } from "@/lib/logger"
import { toError } from "@/lib/error-utils"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// Helper function to create notifications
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
    // FIXED: Convert to strings for logging
    logger.info("Request notification created", { 
      userId: userId.toString(), 
      requestId: requestId.toString(), 
      type, 
      title 
    })
  } catch (error) {
    // FIXED: Convert to strings for logging
    logger.error("Failed to create request notification", toError(error), { 
      userId: userId.toString(), 
      requestId: requestId.toString(), 
      type 
    })
  }
}

// GET /api/requests/[id] - Fetch single request with details
async function getRequestHandler(request: NextRequest, { params }: { params: { id: string } }) {
  const context = createRequestContext(request, `GET /api/requests/${params.id}`)
  const requestId = parseInt(params.id, 10)

  if (isNaN(requestId) || requestId <= 0) {
    throw new ValidationError("Invalid request ID", "id")
  }

  try {
    const session = await getSession()
    if (!session?.user) {
      throw new UnauthorizedError("Authentication required")
    }

    // FIXED: Convert numbers to strings for logging
    logger.info("Fetching individual request", { 
      ...context, 
      requestId: requestId.toString(), 
      userId: session.user.id.toString() 
    })

    // Get request with user details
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
      WHERE r.id = $1
    `, [requestId])

    if (result.rows.length === 0) {
      throw new NotFoundError("Request not found")
    }

    const requestData = result.rows[0]

    // FIXED: Convert requestId to string for logging
    logger.info("Request fetched successfully", { 
      ...context, 
      requestId: requestId.toString(), 
      title: requestData.title 
    })

    return NextResponse.json({
      success: true,
      request: requestData
    })

  } catch (error) {
    throw error
  }
}

// PATCH /api/requests/[id] - Update request
async function updateRequestHandler(request: NextRequest, { params }: { params: { id: string } }) {
  const context = createRequestContext(request, `PATCH /api/requests/${params.id}`)
  const requestId = parseInt(params.id, 10)

  if (isNaN(requestId) || requestId <= 0) {
    throw new ValidationError("Invalid request ID", "id")
  }

  try {
    const session = await getSession()
    if (!session?.user) {
      throw new UnauthorizedError("Authentication required")
    }

    const body = await request.json().catch((error) => {
      logger.error("Invalid JSON in request update", error, context)
      throw new ValidationError("Invalid JSON in request body")
    })

    const { 
      title, 
      description, 
      priority, 
      status, 
      assigned_to,
      category,
      requestor_email,
      attachment_paths 
    } = body

    // FIXED: Convert numbers to strings for logging
    logger.info("Updating request", { 
      ...context, 
      requestId: requestId.toString(), 
      userId: session.user.id.toString(),
      updates: Object.keys(body)
    })

    // Check if request exists and get current data
    const existingRequest = await query(
      "SELECT * FROM requests WHERE id = $1", 
      [requestId]
    )

    if (existingRequest.rows.length === 0) {
      throw new NotFoundError("Request not found")
    }

    const currentRequest = existingRequest.rows[0]

    // Build dynamic update query
    const updates: string[] = []
    const values: any[] = []
    let paramCount = 1

    if (title !== undefined) {
      if (!title || typeof title !== 'string' || title.trim().length === 0) {
        throw new ValidationError("Title is required and must be a non-empty string", "title")
      }
      updates.push(`title = $${paramCount}`)
      values.push(title.trim())
      paramCount++
    }

    if (description !== undefined) {
      updates.push(`description = $${paramCount}`)
      values.push(description?.trim() || null)
      paramCount++
    }

    if (priority !== undefined) {
      if (!['low', 'medium', 'high', 'urgent'].includes(priority)) {
        throw new ValidationError("Priority must be one of: low, medium, high, urgent", "priority")
      }
      updates.push(`priority = $${paramCount}`)
      values.push(priority)
      paramCount++
    }

    if (status !== undefined) {
      if (!['open', 'in_progress', 'pending', 'completed', 'cancelled'].includes(status)) {
        throw new ValidationError("Status must be one of: open, in_progress, pending, completed, cancelled", "status")
      }
      updates.push(`status = $${paramCount}`)
      values.push(status)
      paramCount++
    }

    if (assigned_to !== undefined) {
      updates.push(`assigned_to = $${paramCount}`)
      values.push(assigned_to)
      paramCount++
    }

    if (category !== undefined) {
      updates.push(`category = $${paramCount}`)
      values.push(category?.trim() || null)
      paramCount++
    }

    if (requestor_email !== undefined) {
      updates.push(`requestor_email = $${paramCount}`)
      values.push(requestor_email?.trim() || null)
      paramCount++
    }

    if (attachment_paths !== undefined) {
      updates.push(`attachment_paths = $${paramCount}`)
      values.push(JSON.stringify(attachment_paths || []))
      paramCount++
    }

    // Always update the updated_at timestamp
    updates.push(`updated_at = NOW()`)

    if (updates.length === 1) { // Only updated_at was added
      throw new ValidationError("No valid fields to update")
    }

    // Add requestId as the last parameter for WHERE clause
    values.push(requestId)

    const updateQuery = `
      UPDATE requests 
      SET ${updates.join(', ')}
      WHERE id = $${paramCount}
      RETURNING *
    `

    const result = await query(updateQuery, values)
    const updatedRequest = result.rows[0]

    // Create notification if assigned to someone new
    if (assigned_to !== undefined && assigned_to !== currentRequest.assigned_to) {
      if (assigned_to && assigned_to !== session.user.id) {
        await createRequestNotification(
          assigned_to,
          requestId,
          "request_assigned",
          "New Request Assignment",
          `You have been assigned to request: "${updatedRequest.title}"`,
          `/requests/${requestId}`
        )
      }
    }

    // FIXED: Convert numbers to strings for logging
    logger.info("Request updated successfully", { 
      ...context, 
      requestId: requestId.toString(), 
      updatedFields: updates.length 
    })

    return NextResponse.json({
      success: true,
      request: updatedRequest,
      message: "Request updated successfully"
    })

  } catch (error) {
    throw error
  }
}

// DELETE /api/requests/[id] - Delete request
async function deleteRequestHandler(request: NextRequest, { params }: { params: { id: string } }) {
  const context = createRequestContext(request, `DELETE /api/requests/${params.id}`)
  const requestId = parseInt(params.id, 10)

  if (isNaN(requestId) || requestId <= 0) {
    throw new ValidationError("Invalid request ID", "id")
  }

  try {
    const session = await getSession()
    if (!session?.user) {
      throw new UnauthorizedError("Authentication required")
    }

    // FIXED: Convert numbers to strings for logging
    logger.info("Deleting request", { 
      ...context, 
      requestId: requestId.toString(), 
      userId: session.user.id.toString() 
    })

    // Check if request exists and get request data
    const existingRequest = await query(
      "SELECT * FROM requests WHERE id = $1", 
      [requestId]
    )

    if (existingRequest.rows.length === 0) {
      throw new NotFoundError("Request not found")
    }

    const requestData = existingRequest.rows[0]

    // Check permissions - only admin or request owner can delete
    if (session.user.role !== 'ADMIN' && session.user.id !== requestData.requested_by) {
      throw new UnauthorizedError("Insufficient permissions to delete this request")
    }

    // Delete the request
    await query("DELETE FROM requests WHERE id = $1", [requestId])

    // Create notification for assigned user if different from deleter
    if (requestData.assigned_to && requestData.assigned_to !== session.user.id) {
      await createRequestNotification(
        requestData.assigned_to,
        requestId,
        "request_deleted",
        "Request Deleted",
        `Request "${requestData.title}" has been deleted`,
      )
    }

    // FIXED: Convert requestId to string for logging
    logger.info("Request deleted successfully", { 
      ...context, 
      requestId: requestId.toString(), 
      title: requestData.title 
    })

    return NextResponse.json({
      success: true,
      message: "Request deleted successfully"
    })

  } catch (error) {
    throw error
  }
}

// Export handlers with error handling
export const GET = withErrorHandler(getRequestHandler)
export const PATCH = withErrorHandler(updateRequestHandler)
export const DELETE = withErrorHandler(deleteRequestHandler)