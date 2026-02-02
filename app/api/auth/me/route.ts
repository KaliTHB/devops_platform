import { getCurrentUser } from "@/lib/auth-actions"
import { NextResponse } from "next/server"
import { createRequestContext, withErrorHandler, UnauthorizedError } from "@/lib/api-error-handler"
import { logger } from "@/lib/logger"

export const dynamic = "force-dynamic"

export const GET = withErrorHandler(async (request) => {
  const context = createRequestContext(request)

  logger.debug("Current user info requested", context)

  const user = await getCurrentUser()

  if (user) {
    logger.debug("Current user info retrieved", { ...context, userId: user.id, email: user.email })
    return NextResponse.json({
      user: {
        id: user.id,
        username: (user as any).username || user.email,
        email: user.email,
        usertype: (user as any).usertype || "DEFAULT",
        client: (user as any).client || "ALL",
        createdAt: (user as any).created_at || new Date().toISOString(),
      },
      success: true,
    })
  } else {
    logger.warn("Current user info requested but no authenticated user", context)
    throw new UnauthorizedError("Authentication required")
  }
})