import { type NextRequest, NextResponse } from "next/server"
import { getIronSession } from "iron-session"
import { sessionOptions, type SessionData } from "@/lib/session"
import { createRequestContext, withErrorHandler } from "@/lib/api-error-handler"
import { logger } from "@/lib/logger"

export const dynamic = "force-dynamic"

function isV0Environment(): boolean {
  try {
    require("pg")
    return false
  } catch (error) {
    console.log("[v0] [SESSION] Postgres import failed - treating as v0 environment")
    return true
  }
}

export const GET = withErrorHandler(async (request: NextRequest) => {
  const context = createRequestContext(request)

  console.log("[v0] [SESSION] Session check requested")
  logger.debug("Session check requested", context)

  try {
    const response = NextResponse.json({})
    const session = await getIronSession<SessionData>(request, response, sessionOptions)

    console.log("[v0] [SESSION] Session data:", {
      isLoggedIn: session.isLoggedIn,
      hasUserId: !!session.userId,
      hasEmail: !!session.email,
      isV0Env: isV0Environment(),
    })

    if (!session.isLoggedIn || !session.userId) {
      console.log("[v0] [SESSION] No active session found")
      logger.debug("Session check - no active session", context)
      return NextResponse.json({
        isLoggedIn: false,
        userId: null,
        email: null,
        name: null,
        role: null,
      })
    }

    console.log("[v0] [SESSION] Active session found:", {
      userId: session.userId,
      email: session.email,
      role: session.role,
    })

    logger.debug("Session check - active session found", {
      ...context,
      userId: session.userId,
      email: session.email,
      role: session.role,
    })

    // Return session data in the format expected by auth provider
    return NextResponse.json({
      isLoggedIn: session.isLoggedIn,
      userId: session.userId,
      email: session.email,
      name: session.name,
      role: session.role,
      userType: session.usertype, // Added user type to response
    })
  } catch (error) {
    console.error("[v0] [SESSION] Session check error:", error)
    const errorObj = error instanceof Error ? error : new Error(String(error))
logger.error("Session check error", errorObj, context)

    return NextResponse.json({
      isLoggedIn: false,
      userId: null,
      email: null,
      name: null,
      role: null,
    })
  }
})
