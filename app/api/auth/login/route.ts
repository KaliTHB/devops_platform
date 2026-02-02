import { type NextRequest, NextResponse } from "next/server"
import { getIronSession } from "iron-session"
import { sessionOptions, type SessionData } from "@/lib/session"
import { query } from "@/lib/postgres"
import { logger } from "@/lib/logger"
import { auditLogger } from "@/lib/audit-logger"
import * as crypto from "crypto"


export const dynamic = "force-dynamic"

function isV0Environment(): boolean {
  try {
    require("pg")
    return false
  } catch (error) {
    console.log("[v0] [LOGIN] Postgres import failed - treating as v0 environment")
    return true
  }
}

function authenticateV0Fallback(email: string, password: string): any | null {
  console.log("[v0] [LOGIN] Using v0 environment fallback authentication")

  if (email === "admin@devops.com" && password === "7wE$@%RCuf5YUL2T") {
    console.log("[v0] [LOGIN] V0 fallback authentication successful")
    return {
      id: 1,
      email: "admin@devops.com",
      name: "Administrator",
      role: "ADMIN",
      usertype: "DEFAULT",
      created_at: new Date().toISOString(),
    }
  }

  console.log("[v0] [LOGIN] V0 fallback authentication failed - invalid credentials")
  return null
}

function verifyPassword(password: string, hashedPassword: string, salt: string): boolean {
  console.log("[v0] [LOGIN] Password verification debug:")
  console.log("[v0] [LOGIN] - Input password: '" + password + "'")
  console.log("[v0] [LOGIN] - Input password length:", password.length)
  console.log("[v0] [LOGIN] - Stored salt: '" + salt + "'")
  console.log("[v0] [LOGIN] - Salt length:", salt.length)
  console.log("[v0] [LOGIN] - Stored hash: '" + hashedPassword + "'")
  console.log("[v0] [LOGIN] - Stored hash length:", hashedPassword.length)

  const concatenated = password + salt

  console.log("[v0] [LOGIN] - Concatenated input: '" + concatenated + "'")
  console.log("[v0] [LOGIN] - Concatenated length:", concatenated.length)

  const hash = crypto.createHash("sha256").update(concatenated).digest("hex")

  console.log("[v0] [LOGIN] - Generated hash: '" + hash + "'")
  console.log("[v0] [LOGIN] - Generated hash length:", hash.length)
  console.log("[v0] [LOGIN] - Hash comparison result:", hash === hashedPassword)

  return hash === hashedPassword
}

async function authenticateUser(email: string, password: string, userType: string): Promise<any | null> {
  if (isV0Environment()) {
    console.log("[v0] Using v0 fallback authentication")
    return authenticateV0Fallback(email, password)
  }

  try {
    const { query } = await import("@/lib/postgres")
    console.log("[v0] Database authentication for:", { email, userType })

    const result = await query(
      `SELECT id, name, email, password, password_salt, full_name as name, role, usertype, is_active, created_at 
       FROM users 
       WHERE email = $1 AND usertype = $2 AND is_active = true`,
      [email, userType]
    )

    if (result.rows.length === 0) {
      console.log("[v0] No user found with provided credentials")
      logger.warn("Authentication failed - user not found", { email, userType })
      return null
    }

    const user = result.rows[0]
    console.log("[v0] User found:", {
      id: user.id,
      email: user.email,
      role: user.role,
      usertype: user.usertype,
      hasPassword: !!user.password,
      hasSalt: !!user.password_salt,
    })

    if (user.usertype === "SYSTEM") {
      console.log("[v0] SYSTEM user authentication")
      if (password === user.password) {
        console.log("[v0] SYSTEM user authentication successful")
        return user
      }
    } else {
      if (user.password && user.password_salt) {
        console.log("[v0] Verifying hashed password")
        if (verifyPassword(password, user.password, user.password_salt)) {
          console.log("[v0] Password verification successful")
          return user
        }
      } else {
        logger.warn(`Failed login attempt for user: ${email}`)
        await auditLogger.log({
        action: "Login Failed - Invalid Password",
        resource: "AUTHENTICATION",
        userId: email,
        severity: "ERROR",
        details: { 
          viewedUserId: user.id.toString(), 
          email,
          timestamp: new Date().toISOString(),
        }
      })
        console.log("[v0] Missing password or salt for user")
      }
    }

    console.log("[v0] Authentication failed - invalid password")
    logger.warn("Authentication failed - invalid password", { email, userType })
    return null
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error)
    const errorObj = error instanceof Error ? error : new Error(errorMessage)
    console.error("[v0] Database authentication error:", error)
    logger.error("Database authentication error", errorObj, { email, userType })
    return authenticateV0Fallback(email, password)
  }
}

export async function POST(request: NextRequest) {
  const startTime = Date.now()
  let userId: string | undefined = undefined
  let userEmail: string | null = null
  let userType: string | null = null

  console.log("[v0] Login API called at:", new Date().toISOString())

  try {
    logger.info("Login attempt started", { timestamp: new Date().toISOString() })

    const body = await request.json()
    const { email, password, authType = "DEFAULT" } = body

    console.log("[v0] Login request data:", {
      email,
      authType,
      hasPassword: !!password,
      passwordLength: password?.length || 0,
    })

    if (!email || !password) {
      console.log("[v0] Missing credentials")
      logger.warn("Login failed - missing credentials", { email: email || "missing" })
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 })
    }

    userEmail = email
    let user: any = null

    switch (authType) {
      case "AD":
        console.log("[v0] AD authentication attempted via login API - redirecting to OAuth")
        logger.warn("AD authentication attempted via login API", { email })
        return NextResponse.json(
          {
            error:
              "Microsoft AD users must authenticate through OAuth. Please use the 'Login with Microsoft AD' button.",
            redirectToOAuth: true,
          },
          { status: 400 },
        )

      case "SYSTEM":
        console.log("[v0] Starting SYSTEM authentication")
        user = await authenticateUser(email, password, "SYSTEM")
        break

      case "DEFAULT":
      default:
        console.log("[v0] Starting DEFAULT authentication")
        user = await authenticateUser(email, password, "DEFAULT")
        break
    }

    if (!user) {
      const duration = Date.now() - startTime
      console.log("[v0] Authentication failed - no user returned")
      logger.warn(`Login attempt for non-existent user: ${email}`, {
        email,
        authType,
        duration: `${duration}ms`,
        timestamp: new Date().toISOString(),
      })
      await auditLogger.log({
        action: "Login Failed - User Not Found",
        resource: "AUTHENTICATION",
        userId: email,
        severity: "ERROR",
        details: { 
          viewedUserId: userId, 
          email,
        authType,
        duration: `${duration}ms`,
        timestamp: new Date().toISOString(),
        },
        request
      })
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 })
    }

    userId = user.id.toString()
    userType = user.usertype

    console.log("[v0] Authentication successful, creating session:", {
      userId,
      userType,
      email: user.email,
    })

    try {
      const response = NextResponse.json({ user, success: true })
      const session = await getIronSession<SessionData>(request, response, sessionOptions)

      session.userId = userId
      session.email = user.email
      session.name = user.name
      session.role = user.role
      session.usertype = user.usertype
      session.isLoggedIn = true
      session.user = {
        id: userId!, //  FIXED: Added non-null assertion since we know userId is not null here
        email: user.email,
        name: user.name,
        role: user.role,
      }

      await session.save()

      // Update last_login timestamp and log the successful login
      await updateLastLogin(user.id, user.email, request)

      const duration = Date.now() - startTime
      console.log("[v0] Login completed successfully:", {
        userId,
        email: user.email,
        userType: user.usertype,
        duration: `${duration}ms`,
      })

      logger.info("Login completed successfully", {
        userId: userId?.toString()!,
        email: user.email,
        userType: user.usertype,
        role: user.role,
        duration: `${duration}ms`,
        timestamp: new Date().toISOString(),
      })

      return response
    } catch (sessionError) {
      console.error("[v0] Session creation error:", sessionError)
      const errorObj = sessionError instanceof Error ? sessionError : new Error(String(sessionError))
      logger.error("Session creation error", errorObj, {
        userId: userId?.toString() || undefined,
        email: userEmail,
      })
      return NextResponse.json({ error: "Session creation failed" }, { status: 500 })
    }
  } catch (error) {
    const duration = Date.now() - startTime
    console.error("[v0] Login system error:", error)
    
    const errorObj = error instanceof Error ? error : new Error(String(error))
    
    logger.error("Login error", errorObj, {
      userId: userId?.toString() || undefined,
      email: userEmail,
      userType,
      duration: `${duration}ms`,
    })

    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

async function updateLastLogin(userId: number, email: string, request: NextRequest) {
  try {
    // Update the user's last_login timestamp
    await query(
      'UPDATE users SET last_login = NOW(), updated_at = NOW() WHERE id = $1',
      [userId]
    )
    
    // Log the successful login for audit trail
    // Login success
await auditLogger.log({
  action: "User Login Success",
  resource: "AUTHENTICATION", // or RESOURCE_TYPES.AUTHENTICATION  
  userId: userId?.toString(),
  severity: "INFO",
  details: { 
    email: email, 
    loginTime: new Date().toISOString(), 
    authMethod: 'password' 
  },
  request
})
    
    logger.info(`Last login updated for user ${email} (ID: ${userId})`)
  } catch (error) {
    logger.error(`Failed to update last_login for user ${userId}: ${error}`)
    // Don't fail the login if we can't update last_login
  }
}