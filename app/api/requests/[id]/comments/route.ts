import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/postgres"
import { withErrorHandler, ValidationError, DatabaseError, createRequestContext } from "@/lib/api-error-handler"
import { logger } from "@/lib/logger"
import { toError } from "@/lib/error-utils"

export const runtime = "nodejs"

// GET comments for a request
export const GET = withErrorHandler(async (request: NextRequest, { params }: { params: { id: string } }) => {
  const context = createRequestContext(request)
  const requestId = params.id

  logger.info("Fetching request comments", { ...context, requestId })

  const result = await query(
    `
    SELECT c.*, u.name as author
    FROM request_comments c
    LEFT JOIN users u ON c.user_id = u.id
    WHERE c.request_id = $1
    ORDER BY c.created_at ASC
  `,
    [requestId],
  ).catch((error) => {
    logger.error("Database query failed during comments fetch", toError(error), { ...context, requestId })
    throw new DatabaseError("Failed to fetch comments from database", toError(error))
  })

  logger.info("Comments fetched successfully", { ...context, requestId, count: result.rows.length })

  return NextResponse.json({ comments: result.rows, success: true })
})

// POST new comment
export const POST = withErrorHandler(async (request: NextRequest, { params }: { params: { id: string } }) => {
  const context = createRequestContext(request)
  const requestId = params.id

  logger.info("Adding comment to request", { ...context, requestId })

  const body = await request.json().catch((error) => {
    logger.error("Invalid JSON in comment creation", error, { ...context, requestId })
    throw new ValidationError("Invalid JSON in request body")
  })

  const { content } = body

  if (!content || typeof content !== "string" || content.trim().length === 0) {
    throw new ValidationError("Content is required and must be a non-empty string", "content")
  }

  // For now, use a default user ID (1) - in real app, get from session
  const userId = 1

  const result = await query(
    `
    INSERT INTO request_comments (request_id, user_id, content, created_at)
    VALUES ($1, $2, $3, NOW())
    RETURNING *
  `,
    [requestId, userId, content.trim()],
  ).catch((error) => {
    logger.error("Database query failed during comment creation", toError(error), { ...context, requestId })
    throw new DatabaseError("Failed to create comment in database", toError(error))
  })

  // Get the comment with author name
  const commentResult = await query(
    `
    SELECT c.*, u.name as author
    FROM request_comments c
    LEFT JOIN users u ON c.user_id = u.id
    WHERE c.id = $1
  `,
    [result.rows[0].id],
  )

  logger.info("Comment added successfully", { ...context, requestId, commentId: result.rows[0].id })

  return NextResponse.json({
    success: true,
    comment: commentResult.rows[0],
    message: "Comment added successfully",
  })
})
