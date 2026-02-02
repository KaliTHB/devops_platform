import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/postgres"
import {
  ValidationError,
  DatabaseError,
  createRequestContext,
  withErrorHandler,
  UnauthorizedError,
} from "@/lib/api-error-handler"
import { logger } from "@/lib/logger"
import { getSession } from "@/lib/session"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export const GET = withErrorHandler(async (request: NextRequest) => {
  const context = createRequestContext(request)

  logger.info("Fetching schedules list", context)

  const session = await getSession()
  if (!session.isLoggedIn) {
    throw new UnauthorizedError("Authentication required")
  }

  // Build query with proper joins to get related data
  let schedulesQuery = `
    SELECT 
      s.id,
      s.name,
      s.description,
      s.cron_pattern,
      s.is_active,
      s.timezone,
      s.next_run,
      s.last_run,
      s.created_at,
      s.updated_at,
      j.id as job_id,
      j.job_name,
      j.status as job_status,
      a.agent_id,
      a.agent_name,
      c.client_id,
      c.name as client_name,
      CASE 
        WHEN s.is_active = true THEN 'active'
        ELSE 'paused'
      END as status
    FROM schedules s
    LEFT JOIN jobs j ON s.job_id = j.id
    LEFT JOIN agents a ON s.agent_id = a.agent_id
    LEFT JOIN clients c ON a.client_uuid = c.client_id
  `

  const queryParams: any[] = []

  // Add role-based filtering for non-admin users
  if (session.role !== "ADMIN") {
    // Check if user has access to specific clients or all clients
    if (session.clients && session.clients !== "ALL") {
      const clientIds = session.clients.split(",").filter(Boolean)
      if (clientIds.length > 0) {
        schedulesQuery += ` WHERE a.client_uuid = ANY($${queryParams.length + 1})`
        queryParams.push(clientIds)
      } else {
        // User has no assigned clients
        schedulesQuery += ` WHERE 1 = 0`
      }
    }
    // If clients = "ALL", no additional filtering needed
  }

  schedulesQuery += ` ORDER BY s.created_at DESC`

  const result = await query(schedulesQuery, queryParams).catch((error) => {
    logger.error("Database query failed during schedules fetch", error, context)
    throw new DatabaseError("Failed to fetch schedules from database", error)
  })

  const schedules = result.rows.map((row) => ({
    id: row.id.toString(),
    name: row.name,
    description: row.description,
    cron_pattern: row.cron_pattern,
    timezone: row.timezone,
    is_active: row.is_active,
    status: row.status,
    next_run: row.next_run,
    last_run: row.last_run,
    created_at: row.created_at,
    updated_at: row.updated_at,
    job_id: row.job_id?.toString(),
    job_name: row.job_name,
    job_status: row.job_status,
    agent_id: row.agent_id,
    agent_name: row.agent_name,
    client_id: row.client_id,
    client_name: row.client_name,
  }))

  logger.info("Schedules fetched successfully", { ...context, count: schedules.length })

  return NextResponse.json({
    success: true,
    schedules,
    count: schedules.length,
  })
})

export const POST = withErrorHandler(async (request: NextRequest) => {
  const context = createRequestContext(request)

  logger.info("Creating new schedule", context)

  const body = await request.json().catch((error) => {
    logger.error("Invalid JSON in request body", error, context)
    throw new ValidationError("Invalid JSON in request body")
  })

  const { 
    name, 
    description, 
    cron_pattern, 
    timezone = "UTC", 
    job_id, 
    agent_id, 
    is_active = true 
  } = body

  if (!name || typeof name !== "string" || name.trim().length === 0) {
    throw new ValidationError("Schedule name is required and must be a non-empty string", "name")
  }

  if (!cron_pattern || typeof cron_pattern !== "string" || cron_pattern.trim().length === 0) {
    throw new ValidationError("Cron pattern is required and must be a non-empty string", "cron_pattern")
  }

  if (!job_id || typeof job_id !== "string") {
    throw new ValidationError("Job ID is required and must be a string", "job_id")
  }

  if (!agent_id || typeof agent_id !== "string") {
    throw new ValidationError("Agent ID is required and must be a string", "agent_id")
  }

  const session = await getSession()
  if (!session.isLoggedIn) {
    throw new UnauthorizedError("Authentication required")
  }

  // Verify job exists and user has access
  const jobCheck = await query("SELECT id FROM jobs WHERE id = $1", [job_id]).catch((error) => {
    logger.error("Failed to verify job existence", error, context)
    throw new DatabaseError("Failed to verify job", error)
  })

  if (jobCheck.rows.length === 0) {
    throw new ValidationError("Job not found", "job_id")
  }

  // Verify agent exists
  const agentCheck = await query("SELECT agent_id FROM agents WHERE agent_id = $1", [agent_id]).catch((error) => {
    logger.error("Failed to verify agent existence", error, context)
    throw new DatabaseError("Failed to verify agent", error)
  })

  if (agentCheck.rows.length === 0) {
    throw new ValidationError("Agent not found", "agent_id")
  }

  const result = await query(
    `INSERT INTO schedules (name, description, cron_pattern, timezone, job_id, agent_id, is_active, created_at, updated_at) 
     VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW()) 
     RETURNING *`,
    [
      name.trim(),
      description?.trim() || null,
      cron_pattern.trim(),
      timezone,
      parseInt(job_id),
      agent_id,
      is_active,
    ],
  ).catch((error) => {
    logger.error("Database query failed during schedule creation", error, context)
    throw new DatabaseError("Failed to create schedule in database", error)
  })

  const newSchedule = result.rows[0]

  logger.audit("schedule_created", "schedule", context.userId, { 
    scheduleId: newSchedule.id, 
    scheduleName: name,
    jobId: job_id,
    agentId: agent_id 
  }, context)
  
  logger.info("Schedule created successfully", { ...context, scheduleId: newSchedule.id })

  return NextResponse.json({
    success: true,
    schedule: {
      ...newSchedule,
      id: newSchedule.id.toString(),
      job_id: newSchedule.job_id?.toString(),
      status: newSchedule.is_active ? 'active' : 'paused'
    },
    message: "Schedule created successfully",
  })
})