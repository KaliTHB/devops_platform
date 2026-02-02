import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/postgres"
import { 
  createRequestContext, 
  withErrorHandler, 
  UnauthorizedError,
  DatabaseError 
} from "@/lib/api-error-handler"
import { logger } from "@/lib/logger"
import { getSession } from "@/lib/session"
import { toError } from "@/lib/error-utils"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export const GET = withErrorHandler(async (request: NextRequest, { params }: { params: { id: string } }) => {
  const context = createRequestContext(request, `GET /api/agents/${params.id}/jobs`)
  const agentId = params.id

  logger.info("Fetching agent jobs", { ...context, agentId })

  const session = await getSession()
  if (!session.isLoggedIn) {
    throw new UnauthorizedError("Authentication required")
  }

  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status') // active, completed, failed, cancelled
  const limit = parseInt(searchParams.get('limit') || '20')
  const offset = parseInt(searchParams.get('offset') || '0')

  try {
    // Verify agent exists and user has permission
    const agentCheck = await query(`
      SELECT a.agent_id, a.agent_name, a.client_uuid, c.name as client_name
      FROM agents a
      LEFT JOIN clients c ON a.client_uuid = c.client_id
      WHERE a.agent_id = $1
    `, [agentId])

    if (agentCheck.rows.length === 0) {
      return NextResponse.json({ error: "Agent not found" }, { status: 404 })
    }

    const agent = agentCheck.rows[0]

    // Role-based permission check
    if (session.role !== "ADMIN") {
      if (session.clients && session.clients !== "ALL") {
        const clientIds = session.clients.split(",").filter(Boolean)
        if (!clientIds.includes(agent.client_uuid)) {
          throw new UnauthorizedError("Access denied: no permissions for this agent")
        }
      }
    }

    // Build jobs query
    let jobsQuery = `
      SELECT 
        j.id,
        j.job_name,
        j.job_type,
        j.description,
        j.status,
        j.cron_schedule,
        j.created_at,
        j.updated_at,
        j.parameters,
        s.is_active as schedule_active,
        s.next_run as next_scheduled_run,
        c.name as client_name,
        -- Get latest execution info from audit logs
        (
          SELECT json_build_object(
            'status', al.details->>'status',
            'started_at', al.details->>'started_at',
            'completed_at', al.details->>'completed_at',
            'duration', al.details->>'duration',
            'output', al.details->>'output',
            'error', al.details->>'error'
          )
          FROM audit_logs al
          WHERE al.job_id = j.id 
          AND al.action = 'job_executed'
          ORDER BY al.created_at DESC
          LIMIT 1
        ) as last_execution,
        -- Count total executions
        (
          SELECT COUNT(*)
          FROM audit_logs al
          WHERE al.job_id = j.id 
          AND al.action = 'job_executed'
        ) as execution_count
      FROM jobs j
      LEFT JOIN schedules s ON j.id = s.job_id
      LEFT JOIN clients c ON j.client_uuid = c.client_id
      WHERE j.agent_id = $1
    `

    const queryParams = [agentId]
    let paramIndex = 2

    // Add status filter if specified
    if (status) {
      jobsQuery += ` AND j.status = ${paramIndex}`
      queryParams.push(status)
      paramIndex++
    }

    jobsQuery += ` ORDER BY j.created_at DESC LIMIT ${paramIndex} OFFSET ${paramIndex + 1}`
    queryParams.push(String(limit), String(offset))

    const jobsResult = await query(jobsQuery, queryParams)
    const jobs = jobsResult.rows || []

    // Get total count for pagination
    let countQuery = `SELECT COUNT(*) as total FROM jobs j WHERE j.agent_id = $1`
    const countParams = [agentId]
    
    if (status) {
      countQuery += ` AND j.status = $2`
      countParams.push(status)
    }

    const countResult = await query(countQuery, countParams)
    const total = parseInt(countResult.rows[0]?.total || '0')

    // Format jobs for response
    const formattedJobs = jobs.map(job => {
      const lastExecution = job.last_execution || {}
      const executionStatus = lastExecution.status || 'never_run'
      
      // Calculate next run time
      let nextRun = null
      if (job.schedule_active && job.next_scheduled_run) {
        nextRun = job.next_scheduled_run
      } else if (job.cron_schedule && job.schedule_active) {
        // For display purposes, show "Scheduled" if active
        nextRun = "Scheduled"
      }

      // Parse parameters
      let parameters = {}
      try {
        parameters = typeof job.parameters === 'string' ? JSON.parse(job.parameters) : (job.parameters || {})
      } catch (e) {
        // Ignore parse errors
      }

      return {
        id: job.id,
        name: job.job_name,
        type: job.job_type,
        description: job.description,
        status: job.status,
        execution_status: executionStatus,
        cron_schedule: job.cron_schedule,
        schedule_active: job.schedule_active || false,
        next_run: nextRun,
        execution_count: parseInt(job.execution_count) || 0,
        created_at: job.created_at,
        updated_at: job.updated_at,
        client_name: job.client_name,
        parameters,
        last_execution: {
          status: lastExecution.status,
          started_at: lastExecution.started_at,
          completed_at: lastExecution.completed_at,
          duration: lastExecution.duration,
          output: lastExecution.output ? 
            String(lastExecution.output).substring(0, 200) : null, // Truncate output
          error: lastExecution.error
        }
      }
    })

    logger.info("Agent jobs fetched successfully", { 
      ...context, 
      agentId,
      jobCount: jobs.length,
      total
    })

    return NextResponse.json({
      success: true,
      agent: {
        id: agent.agent_id,
        name: agent.agent_name,
        client: agent.client_name
      },
      jobs: formattedJobs,
      pagination: {
        total,
        limit,
        offset,
        has_more: offset + limit < total
      }
    })

  } catch (error) {
    logger.error("Failed to fetch agent jobs", toError(error), { ...context, agentId })
    throw new DatabaseError("Failed to fetch agent jobs from database", toError(error))
  }
})