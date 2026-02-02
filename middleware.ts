// middleware.ts - OPTIMIZED VERSION THAT DOESN'T RELY ON HEALTH ENDPOINT
import { NextRequest, NextResponse } from "next/server"

const createTimeoutSignal = (timeoutMs: number): AbortSignal => {
  const controller = new AbortController()
  setTimeout(() => controller.abort(), timeoutMs)
  return controller.signal
}

async function checkSetupStatus(request: NextRequest): Promise<boolean> {
  console.log("[v0] [MIDDLEWARE] STEP [START]: Setup Status Check")

  const requiredEnvVars = [
    "DATABASE_URL",
    "POSTGRES_HOST", 
    "POSTGRES_USER",
    "POSTGRES_PASSWORD",
    "POSTGRES_DATABASE"
  ]

  const missingEnvVars = requiredEnvVars.filter(varName => !process.env[varName])

  if (missingEnvVars.length > 0) {
    console.log("[v0] [MIDDLEWARE] STEP [FAIL]: Environment Variables Check", {
      missingEnvVars,
      context: "Build time detected - environment variables not available",
      decision: "Assume setup incomplete",
    })
    return false
  }

  console.log("[v0] [MIDDLEWARE] STEP [SUCCESS]: Environment Variables Check - All required variables present")

  try {
    // ✅ CRITICAL FIX: Use setup status endpoint instead of health endpoint
    const protocol = request.headers.get("x-forwarded-proto") || "http"
    const host = request.headers.get("host") || "localhost:3000"
    const setupStatusUrl = `${protocol}://${host}/api/setup/status`
    
    console.log("[v0] [MIDDLEWARE] STEP [START]: API Call to Setup Status")
    console.log("[v0] [MIDDLEWARE] - Setup Status URL:", setupStatusUrl)

    const response = await fetch(setupStatusUrl, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "NextJS-Middleware/1.0",
        "Cache-Control": "no-cache, no-store, must-revalidate",
      },
      signal: createTimeoutSignal(8000), // 8 second timeout
    })

    console.log("[v0] [MIDDLEWARE] STEP [RESPONSE]: API Response Status", {
      status: response.status,
      statusText: response.statusText,
      url: setupStatusUrl,
    })

    // ✅ Setup status endpoint should always return 200
    if (!response.ok) {
      console.log("[v0] [MIDDLEWARE] STEP [FAIL]: Setup Status Check - API returned error status")
      return false
    }

    const setupData = await response.json()
    
    // ✅ Check multiple possible fields for setup completion
    const isSetupComplete = setupData?.isSetupComplete === true || 
                           setupData?.isComplete === true || 
                           setupData?.setupCompleted === true ||
                           setupData?.success === true

    console.log("[v0] [MIDDLEWARE] STEP [SUCCESS]: Setup Status Retrieved", {
      setupComplete: isSetupComplete,
      setupData: setupData,
      hasData: !!setupData,
    })

    return isSetupComplete

  } catch (error) {
    console.warn("[v0] [MIDDLEWARE] STEP [WARNING]: Setup Status Check Error - Allowing request to proceed", {
      error: error instanceof Error ? error.message : "Unknown error",
      type: error?.constructor?.name || "Unknown",
    })
    
    // ✅ CRITICAL FIX: On error, assume setup is complete to avoid blocking
    // This prevents the health check from blocking legitimate requests
    return true
  }
}

export async function middleware(request: NextRequest) {
  console.log(`[v0] [MIDDLEWARE] Processing: ${request.method} ${request.url}`)

  const { pathname } = request.nextUrl

  // Skip middleware for these paths
  const skipPaths = [
    '/api/setup',
    '/setup', 
    '/_next',
    '/favicon.ico',
    '/api/health',        // ✅ Health endpoint bypasses middleware
    '/api/debug',
    '/api/test',
    '/api/metrics',       // ✅ Add metrics endpoint
    '/api/heartbeat'      // ✅ Add heartbeat endpoint
  ]

  const shouldSkip = skipPaths.some(path => pathname.startsWith(path))
  
  if (shouldSkip) {
    console.log(`[v0] [MIDDLEWARE] SKIP: ${pathname} - Skipped path`)
    return NextResponse.next()
  }

  try {
    const isSetupComplete = await checkSetupStatus(request)
    
    if (!isSetupComplete) {
      console.log(`[v0] [MIDDLEWARE] REDIRECT: ${pathname} -> /setup (setup incomplete)`)
      return NextResponse.redirect(new URL('/setup', request.url))
    }
    
    console.log(`[v0] [MIDDLEWARE] ALLOW: ${pathname} - Setup complete`)
    return NextResponse.next()
    
  } catch (error) {
    console.warn("[v0] [MIDDLEWARE] ERROR - Allowing request to proceed:", error)
    // ✅ CRITICAL FIX: On middleware error, allow request to proceed
    return NextResponse.next()
  }
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api/setup (setup endpoints)
     * - setup (setup page)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - api/health (health check)
     * - api/debug (debug endpoints)
     * - api/metrics (metrics endpoint)
     * - api/heartbeat (heartbeat endpoint)
     */
    '/((?!api/setup|setup|_next/static|_next/image|favicon.ico|api/health|api/debug|api/metrics|api/heartbeat).*)',
  ],
}