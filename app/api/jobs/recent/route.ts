import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/postgres"
import { getSession } from "@/lib/session"

async function handler(request: NextRequest) {
  console.log("[API] Recent jobs endpoint called")

  const session = await getSession()
  if (!session?.user || session.user.role !== "ADMIN") {
    console.log("[API] Unauthorized access to recent jobs")
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    // Get query parameters
    const url = new URL(request.url)
    const limit = parseInt(url.searchParams.get("limit") || "50", 10)
    const status = url.searchParams.get("status")
    const agent_id = url.searchParams.get("agent_id")

    console.log("[API] Fetching recent job executions from job_executions view")

    // Build the query with optional filters
    let queryStr = `
      SELECT 
        je.id,
        je.job_id,
        je.job_name,
        je.agent_id,
        je.client_uuid,
        je.status,
        je.action,
        je.started_at,
        je.completed_at,
        je.output,
        je.error_output,
        je.exit_code,
        je.execution_time,
        je.duration,
        je.created_at,
        je.updated_at,
        -- Get agent name from agents table
        a.agent_name,
        a.hostname,
        -- Get client name
        c.name as client_name
      FROM job_executions je
      LEFT JOIN agents a ON je.agent_id = a.agent_id
      LEFT JOIN clients c ON je.client_uuid = c.client_id
      WHERE 1=1
    `

    const params: any[] = []
    let paramCount = 0

    if (status) {
      paramCount++
      queryStr += ` AND je.status = $${paramCount}`
      params.push(status)
    }

    if (agent_id) {
      paramCount++
      queryStr += ` AND je.agent_id = $${paramCount}`
      params.push(agent_id)
    }

    queryStr += ` ORDER BY je.started_at DESC LIMIT $${paramCount + 1}`
    params.push(limit)

    const jobExecutionsResult = await query(queryStr, params)

    const jobs = jobExecutionsResult.rows.map((row: any) => ({
      id: row.id,
      job_id: row.job_id,
      job_name: row.job_name,
      agent_id: row.agent_id,
      agent_name: row.agent_name || 'Unknown',
      hostname: row.hostname,
      client_uuid: row.client_uuid,
      client_name: row.client_name,
      status: row.status || 'unknown',
      action: row.action,
      started_at: row.started_at,
      completed_at: row.completed_at,
      execution_time: row.execution_time || row.duration,
      duration: row.duration || row.execution_time,
      output: row.output,
      error_output: row.error_output,
      exit_code: row.exit_code,
      created_at: row.created_at,
      updated_at: row.updated_at
    }))

    // Calculate summary statistics
    const summary = {
      total: jobs.length,
      successful: jobs.filter(j => 
        j.status === 'completed' || 
        j.status === 'success' || 
        j.exit_code === 0
      ).length,
      failed: jobs.filter(j => 
        j.status === 'failed' || 
        j.status === 'error' || 
        (j.exit_code !== null && j.exit_code !== 0)
      ).length,
      running: jobs.filter(j => 
        j.status === 'running' || 
        j.status === 'in_progress' || 
        j.status === 'executing'
      ).length,
      pending: jobs.filter(j => 
        j.status === 'pending' || 
        j.status === 'queued'
      ).length
    }

    // Get execution statistics for the last 24 hours
    const statsResult = await query(`
      SELECT 
        COUNT(*) as total_executions,
        COUNT(CASE WHEN status = 'completed' OR exit_code = 0 THEN 1 END) as successful_executions,
        COUNT(CASE WHEN status = 'failed' OR (exit_code IS NOT NULL AND exit_code != 0) THEN 1 END) as failed_executions,
        COUNT(CASE WHEN status IN ('running', 'in_progress', 'executing') THEN 1 END) as running_executions,
        AVG(CASE WHEN execution_time IS NOT NULL THEN execution_time ELSE duration END) as avg_execution_time
      FROM job_executions 
      WHERE started_at >= NOW() - INTERVAL '24 hours'
    `)

    const stats = statsResult.rows[0] || {
      total_executions: 0,
      successful_executions: 0,
      failed_executions: 0,
      running_executions: 0,
      avg_execution_time: 0
    }

    console.log("[API] Recent job executions retrieved successfully:", {
      total_jobs: jobs.length,
      stats_24h: {
        total: parseInt(stats.total_executions || "0"),
        successful: parseInt(stats.successful_executions || "0"),
        failed: parseInt(stats.failed_executions || "0"),
        running: parseInt(stats.running_executions || "0"),
        avg_duration: parseFloat(stats.avg_execution_time || "0")
      }
    })

    return NextResponse.json({
      success: true,
      jobs,
      summary,
      stats_24h: {
        total_executions: parseInt(stats.total_executions || "0"),
        successful_executions: parseInt(stats.successful_executions || "0"),
        failed_executions: parseInt(stats.failed_executions || "0"),
        running_executions: parseInt(stats.running_executions || "0"),
        avg_execution_time: parseFloat(stats.avg_execution_time || "0")
      },
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error("[API] Error fetching recent job executions:", error)
    return NextResponse.json(
      { 
        error: "Failed to fetch recent job executions",
        details: error instanceof Error ? error.message : "Unknown error"
      }, 
      { status: 500 }
    )
  }
}

export const GET = handler