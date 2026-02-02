import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/postgres"
import { handleApiError, createRequestContext } from "@/lib/api-error-handler"

export async function GET(request: NextRequest) {
  const context = createRequestContext(request, "GET /api/dashboard/jobs")

  try {
    // Get recent job executions with agent information
    const result = await query(`
      SELECT 
        j.id,
        j.job_name,
        j.agent_id,
        a.agent_name,
        j.status,
        j.priority as job_type,
        al.details,
        al.created_at,
        CASE 
          WHEN j.status = 'active' AND s.is_active = true THEN 'running'
          WHEN al.details->>'status' = 'success' THEN 'completed'
          WHEN al.details->>'status' = 'failed' THEN 'failed'
          ELSE 'pending'
        END as execution_status,
        COALESCE(al.details->>'duration', '0') as duration_seconds
      FROM jobs j
      LEFT JOIN agents a ON j.agent_id = a.agent_id
      LEFT JOIN schedules s ON j.id = s.job_id
      LEFT JOIN LATERAL (
        SELECT details, created_at
        FROM audit_logs 
        WHERE action = 'job_executed' 
        AND log_type = 'application'
        AND job_id = j.id
        ORDER BY created_at DESC 
        LIMIT 1
      ) al ON true
      ORDER BY COALESCE(al.created_at, j.created_at) DESC
      LIMIT 10
    `)

    const jobs = result.rows.map((row) => {
      const durationSeconds = Number.parseInt(row.duration_seconds) || 0
      const duration = durationSeconds > 0 ? `${Math.floor(durationSeconds / 60)}m ${durationSeconds % 60}s` : "-"

      const startedAt = row.created_at
        ? new Date(row.created_at).toLocaleTimeString("en-US", {
            hour: "numeric",
            minute: "2-digit",
            hour12: true,
          })
        : "Not started"

      // Determine priority based on job type
      const priority =
        row.job_type === "backup" || row.job_type === "security"
          ? "high"
          : row.job_type === "maintenance" || row.job_type === "update"
            ? "medium"
            : "low"

      return {
        id: row.id,
        job_name: row.job_name,
        agent_id: row.agent_id,
        agent_name: row.agent_name || "Unknown Agent",
        status: row.execution_status,
        duration,
        startedAt,
        priority,
      }
    })

    return NextResponse.json(jobs)
  } catch (error) {
    return handleApiError(error, context)
  }
}
