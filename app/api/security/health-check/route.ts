// app/api/security/health-check/route.ts
import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/session"
import { query } from "@/lib/postgres"
import {
  withErrorHandler,
  createRequestContext,
  UnauthorizedError,
} from "@/lib/api-error-handler"
import { logger } from "@/lib/logger"
import { toError } from "@/lib/error-utils"

export const dynamic = "force-dynamic"

// Lightweight health check endpoint for security page
export const HEAD = withErrorHandler(async (request: NextRequest) => {
  const context = createRequestContext(request)

  try {
    // Quick authentication check
    const session = await getSession()
    if (!session?.user?.id) {
      return new NextResponse(null, { status: 401 })
    }

    // Quick database connectivity check
    await query("SELECT 1")

    return new NextResponse(null, { 
      status: 200,
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      }
    })

  } catch (error) {
    logger.warn("Security health check failed", toError(error), context)
    return new NextResponse(null, { status: 503 })
  }
})

export const GET = withErrorHandler(async (request: NextRequest) => {
  const context = createRequestContext(request)

  logger.info("Security health check requested", context)

  const session = await getSession()
  if (!session?.user?.id) {
    throw new UnauthorizedError("Authentication required")
  }

  try {
    // Check database connectivity
    const dbResult = await query("SELECT NOW() as timestamp, version() as version")
    const dbTimestamp = dbResult.rows[0]?.timestamp
    const dbVersion = dbResult.rows[0]?.version

    // Check if essential tables exist
    const tablesResult = await query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name IN ('audit_logs', 'users', 'agents', 'jobs')
    `)
    
    const availableTables = tablesResult.rows.map(row => row.table_name)
    const hasEssentialTables = ['audit_logs', 'users'].every(table => 
      availableTables.includes(table)
    )

    // Quick data check
    const dataChecks = await Promise.allSettled([
      // Count recent audit logs
      query(`
        SELECT COUNT(*) as count 
        FROM audit_logs 
        WHERE created_at > NOW() - INTERVAL '24 hours'
      `),
      // Count active users
      query(`
        SELECT COUNT(*) as count 
        FROM users 
        WHERE is_active = true
      `),
      // Check agents if table exists
      availableTables.includes('agents') 
        ? query("SELECT COUNT(*) as count FROM agents")
        : Promise.resolve({ rows: [{ count: 0 }] })
    ])

    const auditLogCount = dataChecks[0].status === 'fulfilled' 
      ? dataChecks[0].value.rows[0]?.count || 0 
      : 0

    const activeUserCount = dataChecks[1].status === 'fulfilled' 
      ? dataChecks[1].value.rows[0]?.count || 0 
      : 0

    const agentCount = dataChecks[2].status === 'fulfilled' 
      ? dataChecks[2].value.rows[0]?.count || 0 
      : 0

    const healthStatus = {
      status: "healthy",
      timestamp: new Date().toISOString(),
      database: {
        connected: true,
        timestamp: dbTimestamp,
        version: dbVersion?.split(' ')[0] || "unknown"
      },
      tables: {
        available: availableTables,
        hasEssentials: hasEssentialTables
      },
      data: {
        auditLogs24h: auditLogCount,
        activeUsers: activeUserCount,
        agents: agentCount
      },
      services: {
        authentication: true,
        authorization: session.user.role === 'ADMIN',
        logging: true
      }
    }

    logger.info("Security health check completed", { 
      ...context, 
      healthStatus: {
        tablesCount: availableTables.length,
        auditLogCount,
        activeUserCount,
        agentCount
      }
    })

    return NextResponse.json(healthStatus, {
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      }
    })

  } catch (error) {
    logger.error("Security health check failed", toError(error), context)
    
    return NextResponse.json({
      status: "unhealthy",
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : "Unknown error",
      database: {
        connected: false
      }
    }, { 
      status: 503,
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache', 
        'Expires': '0'
      }
    })
  }
})