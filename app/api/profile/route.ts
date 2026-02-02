import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/session"
import { query } from "@/lib/postgres"
import {
  withErrorHandler,
  createRequestContext,
  UnauthorizedError,
  NotFoundError,
  ValidationError,
} from "@/lib/api-error-handler"
import { logger } from "@/lib/logger"

export const GET = withErrorHandler(async (request: NextRequest) => {
  const context = createRequestContext(request)

  logger.info("Fetching user profile", context)

  const session = await getSession()
  if (!session?.user?.id) {
    throw new UnauthorizedError("Authentication required")
  }

  const result = await query(
    `SELECT id, email, name, role, usertype, created_at, updated_at
     FROM users WHERE id = $1`,
    [session.user.id],
  )

  if (result.rows.length === 0) {
    throw new NotFoundError("User profile")
  }

  logger.info("User profile fetched successfully", { ...context, userId: session.user.id })

  return NextResponse.json(result.rows[0])
})

export const PUT = withErrorHandler(async (request: NextRequest) => {
  const context = createRequestContext(request)

  logger.info("Updating user profile", context)

  const session = await getSession()
  if (!session?.user?.id) {
    throw new UnauthorizedError("Authentication required")
  }

  const body = await request.json().catch((error) => {
    logger.error("Invalid JSON in profile update request", error, context)
    throw new ValidationError("Invalid JSON in request body")
  })

  const { username, email, full_name, phone, department, bio } = body

  if (email && typeof email !== "string") {
    throw new ValidationError("Email must be a string", "email")
  }

  if (username && typeof username !== "string") {
    throw new ValidationError("Username must be a string", "username")
  }

  const result = await query(
    `UPDATE users 
     SET username = $1, email = $2, full_name = $3, phone = $4, 
         department = $5, bio = $6, updated_at = NOW()
     WHERE id = $7
     RETURNING id, username, email, full_name, role, status, created_at, last_login,
               profile_image, department, phone, bio`,
    [username, email, full_name, phone, department, bio, session.user.id],
  )

  if (result.rows.length === 0) {
    throw new NotFoundError("User profile")
  }

  logger.info("User profile updated successfully", { ...context, userId: session.user.id })

  return NextResponse.json(result.rows[0])
})
