import { type NextRequest, NextResponse } from "next/server"
import { debugLogger, LogLevel } from "@/lib/debug-logger"
import { HeartbeatOperations } from "@/lib/database-operations"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)

    // Query parameters
    const level = searchParams.get("level") || "INFO"
    const agentUuid = searchParams.get("agent_uuid")
    const hostname = searchParams.get("hostname")
    const since = searchParams.get("since")
    const limit = Number.parseInt(searchParams.get("limit") || "100")
    const includeSystem = searchParams.get("include_system") === "true"

    // Filter for heartbeat-related logs
    const filter: any = {
      category: "HEARTBEAT",
      limit: limit,
    }

    if (level) {
      filter.level = LogLevel[level.toUpperCase() as keyof typeof LogLevel]
    }
    if (since) {
      filter.since = new Date(since)
    }

    // Get debug logs
    const debugLogs = debugLogger.getLogs(filter)
    
    // Get additional heartbeat categories
    const metricsLogs = debugLogger.getLogs({ 
      category: "METRICS", 
      limit: Math.floor(limit / 2) 
    })
    
    const connectionLogs = debugLogger.getLogs({ 
      category: "CONNECTION", 
      limit: Math.floor(limit / 4) 
    })

    // Get recent heartbeat data from database if agent specified
    let heartbeatHistory: any[] = []
    let agentHealth: any = null
    
    if (agentUuid) {
      heartbeatHistory = await HeartbeatOperations.getHeartbeatHistory(agentUuid, 10)
      agentHealth = await HeartbeatOperations.getAgentHealthStatus(agentUuid)
    }

    // Console.log pattern matching from metrics API
    const consoleLogPatterns = [
      "[v0] Metrics API: Processing agent heartbeat",
      "[v0] Metrics API: Agent heartbeat updated successfully",
      "[v0] Metrics API: Returning feature configuration",
      "[v0] Metrics API: Database error",
      "Heartbeat sent successfully",
      "Heartbeat failed with HTTP",
      "Server error:"
    ]

    const response = {
      success: true,
      timestamp: new Date().toISOString(),
      debug_info: {
        total_heartbeat_logs: debugLogs.length,
        filters_applied: filter,
        query_parameters: Object.fromEntries(searchParams.entries()),
      },
      logs: {
        heartbeat_debug: debugLogs,
        metrics_related: metricsLogs,
        connection_related: connectionLogs,
      },
      agent_data: agentUuid ? {
        uuid: agentUuid,
        health_status: agentHealth,
        recent_heartbeats: heartbeatHistory,
      } : null,
      system_info: includeSystem ? {
        heartbeat_interval: "15 minutes",
        timeout_detection: "5 minutes",
        supported_types: [
          "agentheartbeat", 
          "scrape_logs", 
          "scrape_dockerlogs", 
          "scrape_metrics", 
          "scrape_dockermetrics"
        ],
        console_log_patterns: consoleLogPatterns,
      } : null,
      stats: {
        debug_stats: debugLogger.getStats(),
        log_levels: {
          DEBUG: debugLogs.filter(log => log.level === LogLevel.DEBUG).length,
          INFO: debugLogs.filter(log => log.level === LogLevel.INFO).length,
          WARN: debugLogs.filter(log => log.level === LogLevel.WARN).length,
          ERROR: debugLogs.filter(log => log.level === LogLevel.ERROR).length,
          CRITICAL: debugLogs.filter(log => log.level === LogLevel.CRITICAL).length,
        }
      }
    }

    return NextResponse.json(response)

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error"
    console.error("[DEBUG] Heartbeat logs endpoint error:", error)
    
    return NextResponse.json({
      success: false,
      error: errorMessage,
      timestamp: new Date().toISOString(),
    }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { message, level = "INFO", metadata = {} } = body

    //  Fixed: Explicitly type the logLevel variable to resolve TypeScript narrowing issue
    const levelKey = level.toUpperCase() as keyof typeof LogLevel
    const logLevel: LogLevel = LogLevel[levelKey] ?? LogLevel.INFO
    
    // Create a debug log entry specifically for heartbeat testing
    const logMessage = `Manual debug entry: ${message}`
    const logContext = {
      ...metadata,
      source: "debug_endpoint",
      timestamp: new Date().toISOString(),
    }

    // Call the appropriate logging method based on the log level
    switch (logLevel) {
      case LogLevel.DEBUG:
        debugLogger.debug("HEARTBEAT_TEST", logMessage, logContext)
        break
      case LogLevel.INFO:
        debugLogger.info("HEARTBEAT_TEST", logMessage, logContext)
        break
      case LogLevel.WARN:
        debugLogger.warn("HEARTBEAT_TEST", logMessage, logContext)
        break
      case LogLevel.ERROR:
        debugLogger.error("HEARTBEAT_TEST", logMessage, undefined, logContext)
        break
      case LogLevel.CRITICAL:
        debugLogger.critical("HEARTBEAT_TEST", logMessage, undefined, logContext)
        break
      default:
        debugLogger.info("HEARTBEAT_TEST", logMessage, logContext)
        break
    }

    return NextResponse.json({
      success: true,
      message: "Debug log entry created",
      level: level.toUpperCase(),
      category: "HEARTBEAT_TEST",
      timestamp: new Date().toISOString(),
    })

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error"
    return NextResponse.json({
      success: false,
      error: errorMessage,
    }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const category = searchParams.get("category")
    
    if (category) {
      // Clear logs for specific category
      debugLogger.clearLogs()
      debugLogger.info("SYSTEM", `Cleared ${category} debug logs via API`)
    } else {
      // Clear all heartbeat-related logs
      debugLogger.clearLogs()
      debugLogger.info("SYSTEM", "Cleared all heartbeat debug logs via API")
    }

    return NextResponse.json({
      success: true,
      message: category ? `Cleared ${category} logs` : "Cleared all heartbeat logs",
      timestamp: new Date().toISOString(),
    })

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error"
    return NextResponse.json({
      success: false,
      error: errorMessage,
    }, { status: 500 })
  }
}