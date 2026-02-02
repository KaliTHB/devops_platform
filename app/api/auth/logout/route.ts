import { type NextRequest, NextResponse } from "next/server"
import { getIronSession } from "iron-session"
import { sessionOptions, type SessionData } from "@/lib/session"
import { createRequestContext, withErrorHandler } from "@/lib/api-error-handler"
import { logger } from "@/lib/logger"
import { auditLogger } from "@/lib/audit-logger"

export const dynamic = "force-dynamic"

export const POST = withErrorHandler(async (request: NextRequest) => {
  const context = createRequestContext(request)

  logger.info("Logout attempt started", context)

  const response = NextResponse.json({ success: true })
  const session = await getIronSession<SessionData>(request, response, sessionOptions)

  const userId = session.userId
  const userEmail = session.email

  // Clear session data
  session.destroy()

  // ✅ Use the standardized log() method instead of logSecurityEvent
  await auditLogger.log({
    action: "User Logout",
    resource: "AUTHENTICATION",
    userId: userId?.toString(),
    severity: "INFO",
    details: { email: userEmail },
    request
  })
  logger.audit("user_logout", "session", userId, { email: userEmail }, context)
  logger.info("Logout completed successfully", { ...context, userId, email: userEmail })

  return response
})
