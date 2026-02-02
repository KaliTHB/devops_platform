// app/api/dashboard/stats/route.ts
import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/postgres"
import { handleApiError, createRequestContext } from "@/lib/api-error-handler"

// Helper function to safely get error message from unknown error type
function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message
  }
  if (typeof error === 'string') {
    return error
  }
  return String(error)
}

export async function GET(request: NextRequest) {
  const context = createRequestContext(request, "GET /api/dashboard/stats")

  try {
    console.log("[Dashboard] Starting dashboard stats fetch")

    // Initialize default values
    let totalAgents = 0
    let onlineAgents = 0
    let activeJobs = 0
    let runningJobs = 0
    let successRate = "0.0"
    let failedJobs = 0
    let avgRuntime = "0m"

    // Get agents statistics
    try {
      const agentsResult = await query(`
        SELECT 
          COUNT(*) as total,
          COUNT(CASE WHEN LOWER(status) IN ('online', 'connected') THEN 1 END) as online
        FROM agents
      `)

      if (agentsResult.rows.length > 0) {
        totalAgents = parseInt(agentsResult.rows[0].total) || 0
        onlineAgents = parseInt(agentsResult.rows[0].online) || 0
      }

      console.log("[Dashboard] Agent stats:", { totalAgents, onlineAgents })
    } catch (error) {
      //  Fixed: Use helper function to handle unknown error type
      console.warn("[Dashboard] Failed to fetch agent stats:", getErrorMessage(error))
      // Keep default values
    }

    // Get jobs statistics
    try {
      const jobsResult = await query(`
        SELECT 
          COUNT(*) as total,
          COUNT(CASE WHEN LOWER(status) IN ('running', 'pending') THEN 1 END) as active,
          COUNT(CASE WHEN LOWER(status) = 'running' THEN 1 END) as running
        FROM jobs
      `)

      if (jobsResult.rows.length > 0) {
        const totalJobs = parseInt(jobsResult.rows[0].total) || 0
        activeJobs = totalJobs  // All jobs are considered "active" 
        runningJobs = parseInt(jobsResult.rows[0].running) || 0
      }

      console.log("[Dashboard] Job stats:", { activeJobs, runningJobs })
    } catch (error) {
      //  Fixed: Use helper function to handle unknown error type
      console.warn("[Dashboard] Failed to fetch job stats:", getErrorMessage(error))
      // Keep default values
    }

    // Get job execution statistics from audit logs (if available)
    try {
      const executionStatsResult = await query(`
        SELECT 
          COUNT(*) as total_executions,
          COUNT(CASE WHEN details->>'status' IN ('completed', 'success') THEN 1 END) as successful,
          COUNT(CASE WHEN details->>'status' IN ('failed', 'error') AND created_at >= NOW() - INTERVAL '24 hours' THEN 1 END) as failed_last_24h,
          AVG(CASE 
            WHEN details->>'duration' IS NOT NULL AND details->>'duration' ~ '^[0-9]+$' 
            THEN (details->>'duration')::integer 
          END) as avg_duration_seconds
        FROM audit_logs 
        WHERE action IN ('job_executed', 'job_completed', 'job_failed')
        AND log_type = 'application'
        AND created_at >= NOW() - INTERVAL '7 days'
      `)

      if (executionStatsResult.rows.length > 0) {
        const execStats = executionStatsResult.rows[0]
        const totalExecutions = parseInt(execStats.total_executions) || 0
        const successful = parseInt(execStats.successful) || 0
        
        // Calculate success rate
        if (totalExecutions > 0) {
          successRate = ((successful / totalExecutions) * 100).toFixed(1)
        }

        // Failed jobs in last 24 hours
        failedJobs = parseInt(execStats.failed_last_24h) || 0

        // Average runtime
        const avgDurationSeconds = parseFloat(execStats.avg_duration_seconds) || 0
        if (avgDurationSeconds > 0) {
          const minutes = Math.round(avgDurationSeconds / 60)
          avgRuntime = minutes > 0 ? `${minutes}m` : `${Math.round(avgDurationSeconds)}s`
        }
      }

      console.log("[Dashboard] Execution stats:", { successRate, failedJobs, avgRuntime })
    } catch (error) {
      //  Fixed: Use helper function to handle unknown error type
      console.warn("[Dashboard] Failed to fetch execution stats:", getErrorMessage(error))
      // Keep default values - this is expected if audit_logs table doesn't exist yet
    }

    // Calculate overall system performance score
    let performanceScore = 0
    if (totalAgents > 0) {
      const agentHealthScore = (onlineAgents / totalAgents) * 100
      const jobSuccessScore = parseFloat(successRate)
      const failurePenalty = Math.max(0, 100 - (failedJobs * 5)) // 5% penalty per failed job
      
      performanceScore = Math.round((agentHealthScore * 0.4) + (jobSuccessScore * 0.4) + (failurePenalty * 0.2))
    }

    const stats = {
      totalAgents,
      onlineAgents,
      activeJobs,
      runningJobs,
      successRate: `${successRate}%`,
      failedJobs,
      avgRuntime,
      performance: `${performanceScore}%`,
      // Debug information
      _debug: {
        agentHealthScore: totalAgents > 0 ? Math.round((onlineAgents / totalAgents) * 100) : 0,
        executionData: successRate !== "0.0" ? "from_audit_logs" : "no_data",
        performanceCalculation: {
          agentHealth: totalAgents > 0 ? `${onlineAgents}/${totalAgents}` : "0/0",
          jobSuccess: `${successRate}%`,
          recentFailures: failedJobs
        }
      }
    }

    console.log("[Dashboard] Final stats calculated:", {
      totalAgents: stats.totalAgents,
      onlineAgents: stats.onlineAgents,
      activeJobs: stats.activeJobs,
      runningJobs: stats.runningJobs,
      performance: stats.performance
    })

    return NextResponse.json(stats)

  } catch (error) {
    console.error("[Dashboard] Dashboard stats error:", error)
    
    // Return default stats instead of error to prevent dashboard from breaking
    const fallbackStats = {
      totalAgents: 0,
      onlineAgents: 0,
      activeJobs: 0,
      runningJobs: 0,
      successRate: "0.0%",
      failedJobs: 0,
      avgRuntime: "0m",
      performance: "0%",
      _error: "Failed to fetch stats",
      _errorMessage: getErrorMessage(error)
    }

    console.log("[Dashboard] Returning fallback stats due to error")
    return NextResponse.json(fallbackStats)
  }
}