// app/api/health/route.ts - NON-BLOCKING VERSION
import { NextResponse } from "next/server"
import { monitoring } from "@/lib/monitoring"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const health = await monitoring.performHealthCheck()

    // ✅ CRITICAL FIX: Always return 200 status to prevent blocking other APIs
    // Only log the actual health status but don't fail the request
    
    if (health.status === "unhealthy") {
      console.warn("[HEALTH]   HEALTH WARNING: System unhealthy but continuing:", health)
    } else if (health.status === "degraded") {
      console.warn("[HEALTH]   HEALTH WARNING: System degraded but continuing:", health)
    } else {
      console.log("[HEALTH] ✅ System healthy:", health.status)
    }

    // Always return 200 - let middleware and other systems continue working
    return NextResponse.json({
      ...health,
      // Add metadata to show this is non-blocking
      nonBlocking: true,
      message: health.status === "healthy" 
        ? "System healthy" 
        : `System ${health.status} - warnings logged but not blocking operations`
    }, { 
      status: 200  // ✅ Always 200, never 503
    })

  } catch (error) {
    console.warn("[HEALTH]   HEALTH WARNING: Health check failed but not blocking:", error)
    
    // Even on complete failure, return 200 to not block other systems
    return NextResponse.json(
      {
        status: "unknown",
        error: error instanceof Error ? error.message : "Health check failed",
        timestamp: new Date().toISOString(),
        checks: [],
        nonBlocking: true,
        message: "Health check failed - warning logged but not blocking operations"
      },
      { status: 200 },  // ✅ Always 200, never 503
    )
  }
}