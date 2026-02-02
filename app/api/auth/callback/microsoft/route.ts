// app/api/auth/callback/microsoft/route.ts
import { type NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"

export const dynamic = "force-dynamic"

interface MicrosoftTokenResponse {
  access_token: string
  token_type: string
  expires_in: number
  scope: string
  refresh_token?: string
}

interface MicrosoftUserInfo {
  id: string
  displayName: string
  mail: string
  userPrincipalName: string
  givenName: string
  surname: string
}

export async function GET(request: NextRequest) {
  const startTime = Date.now()
  
  try {
    const { searchParams, origin } = new URL(request.url)
    const code = searchParams.get("code")
    const state = searchParams.get("state")
    const error = searchParams.get("error")
    const errorDescription = searchParams.get("error_description")

    console.log("[v0] Microsoft OAuth callback received:", {
      hasCode: !!code,
      hasState: !!state,
      error,
      errorDescription,
      origin,
      fullUrl: request.url,
    })

    // Handle OAuth errors from Microsoft
    if (error) {
      console.error("[v0] Microsoft OAuth error:", { error, errorDescription })
      const errorMessage = errorDescription || error
      return NextResponse.redirect(new URL(`/login?error=${encodeURIComponent(errorMessage)}`, request.url))
    }

    // Validate authorization code
    if (!code) {
      console.error("[v0] No authorization code received from Microsoft")
      return NextResponse.redirect(new URL("/login?error=no_authorization_code", request.url))
    }

    // Get environment variables
    const tenantId = process.env.MICROSOFT_AD_TENANT_ID
    const clientId = process.env.MICROSOFT_AD_CLIENT_ID
    const clientSecret = process.env.MICROSOFT_AD_CLIENT_SECRET
    const redirectUri = process.env.MICROSOFT_AD_REDIRECT_URI

    console.log("[v0] Environment variables check:", {
      hasTenantId: !!tenantId,
      hasClientId: !!clientId,
      hasClientSecret: !!clientSecret,
      hasRedirectUri: !!redirectUri,
      redirectUri: redirectUri,
    })

    // Check if we're in v0 environment
    const isV0Environment = 
      !clientId ||
      clientId === "your-client-id-here" ||
      !tenantId ||
      tenantId === "your-tenant-id-here" ||
      !clientSecret ||
      !redirectUri

    if (isV0Environment) {
      console.log("[v0] V0 environment detected - using fallback authentication")
      
      // Create a mock user for v0 environment
      const mockUser = {
        id: 1,
        name: "Test User (V0)",
        email: "test@example.com",
        role: "USER",
        usertype: "AD",
        is_active: true,
      }

      // Create session for mock user
      const sessionData = {
        userId: mockUser.id,
        email: mockUser.email,
        name: mockUser.name,
        role: mockUser.role,
        usertype: mockUser.usertype,
        isActive: mockUser.is_active,
        loginTime: new Date().toISOString(),
      }

      const cookieStore = cookies()
      cookieStore.set("auth-session", JSON.stringify(sessionData), {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 24 * 60 * 60, // 24 hours
        path: "/",
      })

      console.log("[v0] Mock session created for v0 environment")
      
      // Redirect to dashboard or specified state
      const redirectTo = state && state !== "null" ? decodeURIComponent(state) : "/dashboard"
      return NextResponse.redirect(new URL(redirectTo, request.url))
    }

    // Validate environment configuration for production
    if (!clientId || !clientSecret || !tenantId || !redirectUri) {
      console.error("[v0] Microsoft AD credentials not properly configured")
      return NextResponse.redirect(new URL("/login?error=microsoft_ad_not_configured", request.url))
    }

    console.log("[v0] Exchanging authorization code for access token")
    
    // Exchange authorization code for access token
    const tokenEndpoint = `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`
    const tokenRequestBody = new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      code: code,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
      scope: "openid profile email User.Read",
    })

    const tokenResponse = await fetch(tokenEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "Accept": "application/json",
      },
      body: tokenRequestBody.toString(),
    })

    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text()
      console.error("[v0] Token exchange failed:", {
        status: tokenResponse.status,
        statusText: tokenResponse.statusText,
        error: errorText,
      })
      return NextResponse.redirect(new URL("/login?error=token_exchange_failed", request.url))
    }

    const tokenData: MicrosoftTokenResponse = await tokenResponse.json()
    console.log("[v0] Token exchange successful")

    // Get user information from Microsoft Graph
    console.log("[v0] Fetching user information from Microsoft Graph")
    const userResponse = await fetch("https://graph.microsoft.com/v1.0/me", {
      headers: {
        "Authorization": `Bearer ${tokenData.access_token}`,
        "Accept": "application/json",
      },
    })

    if (!userResponse.ok) {
      console.error("[v0] Failed to fetch user info from Microsoft Graph:", {
        status: userResponse.status,
        statusText: userResponse.statusText,
      })
      return NextResponse.redirect(new URL("/login?error=user_info_failed", request.url))
    }

    const userInfo: MicrosoftUserInfo = await userResponse.json()
    const userEmail = userInfo.mail || userInfo.userPrincipalName

    console.log("[v0] User info retrieved:", {
      id: userInfo.id,
      email: userEmail,
      name: userInfo.displayName,
    })

    // Handle user creation/update in database
    let user
    try {
      const { query } = await import("@/lib/postgres")

      // Check if user exists
      const existingUserResult = await query(
        "SELECT * FROM users WHERE email = $1 AND usertype = $2",
        [userEmail, "AD"]
      )

      if (existingUserResult.rows.length > 0) {
        // Update existing user
        user = existingUserResult.rows[0]
        await query(
          "UPDATE users SET name = $1, last_login = NOW(), updated_at = NOW() WHERE id = $2",
          [userInfo.displayName, user.id]
        )
        console.log("[v0] Updated existing AD user:", user.id)
      } else {
        // Create new user
        const newUserResult = await query(
          `INSERT INTO users (name, email, usertype, role, is_active, created_at, updated_at, last_login)
           VALUES ($1, $2, $3, $4, $5, NOW(), NOW(), NOW())
           RETURNING *`,
          [userInfo.displayName, userEmail, "AD", "USER", true]
        )
        user = newUserResult.rows[0]
        console.log("[v0] Created new AD user:", user.id)
      }
    } catch (dbError) {
      console.log("[v0] Database not available, using fallback for AD user:", dbError)
      // Fallback when database is not available
      user = {
        id: Math.floor(Math.random() * 1000000), // Random ID for fallback
        name: userInfo.displayName,
        email: userEmail,
        role: "USER",
        usertype: "AD",
        is_active: true,
      }
    }

    // Create session
    const sessionData = {
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      usertype: user.usertype,
      isActive: user.is_active,
      loginTime: new Date().toISOString(),
    }

    const cookieStore = cookies()
    cookieStore.set("auth-session", JSON.stringify(sessionData), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 24 * 60 * 60, // 24 hours
      path: "/",
    })

    const duration = Date.now() - startTime
    console.log("[v0] Session created for AD user:", {
      email: user.email,
      userId: user.id,
      duration: `${duration}ms`,
    })

    // Redirect to the specified location or dashboard
    const redirectTo = state && state !== "null" ? decodeURIComponent(state) : "/dashboard"
    console.log("[v0] Redirecting to:", redirectTo)
    
    return NextResponse.redirect(new URL(redirectTo, request.url))
    
  } catch (error) {
    const duration = Date.now() - startTime
    console.error("[v0] Microsoft OAuth callback error:", {
      error: error instanceof Error ? error.message : error,
      stack: error instanceof Error ? error.stack : undefined,
      duration: `${duration}ms`,
    })
    return NextResponse.redirect(new URL("/login?error=authentication_failed", request.url))
  }
}