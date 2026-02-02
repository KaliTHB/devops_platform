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
import { auditLogger } from "@/lib/audit-logger"
import { toError } from "@/lib/error-utils"


//  UUID validation helper
const isValidUUID = (uuid: any): boolean => {
  if (!uuid || typeof uuid !== "string") return false
  const trimmed = uuid.trim()
  if (trimmed === "") return false
  
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  return uuidRegex.test(trimmed)
}

export const GET = withErrorHandler(async (request: NextRequest) => {
  const context = createRequestContext(request)

  logger.info("Fetching jobs list", context)

  const session = await getSession()
  if (!session.isLoggedIn) {
    throw new UnauthorizedError("Authentication required")
  }

  let jobsQuery = `
  SELECT 
    j.id,
    j.job_name,
    j.description,
    j.command,
    j.status,
    j.priority,
    j.output,
    j.error_output,
    j.exit_code,
    j.started_at,
    j.completed_at,
    j.created_at,
    j.updated_at,
    j.agent_id,
    j.client_uuid,
    j.created_by,
    a.agent_name,
    a.hostname,
    c.name as client_name
  FROM jobs j
  LEFT JOIN agents a ON (j.agent_id IS NOT NULL AND a.agent_id IS NOT NULL AND j.agent_id = a.agent_id)
  LEFT JOIN clients c ON (j.client_uuid IS NOT NULL AND c.client_id IS NOT NULL AND j.client_uuid = c.client_id)
  WHERE j.agent_id::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    AND (j.client_uuid IS NULL OR j.client_uuid::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$')
  ORDER BY j.created_at DESC
`;

  const result = await query(jobsQuery).catch((error) => {
    logger.error("Database query failed during jobs fetch", error, context)
    throw new DatabaseError("Failed to fetch jobs from database", error)
  })

  //  FIXED: Filter out jobs with invalid UUIDs
  const jobs = result.rows
    .filter(row => row.agent_id && row.agent_id.trim() !== "" && row.client_uuid && row.client_uuid.trim() !== "")
    .map((row) => ({
      ...row,
      agent: row.agent_name ? { id: row.agent_id, name: row.agent_name, hostname: row.hostname } : null,
      client: row.client_name ? { uuid: row.client_uuid, name: row.client_name } : null,
    }))

  logger.info("Jobs fetched successfully", { ...context, count: jobs.length })

  return NextResponse.json({ jobs: jobs, success: true })
})

export const POST = withErrorHandler(async (request: NextRequest) => {
  const context = createRequestContext(request)

  logger.info("Creating new job", context)

  const body = await request.json().catch((error) => {
    logger.error("Invalid JSON in request body", error, context)
    throw new ValidationError("Invalid JSON in request body")
  })

  const { job_name, description, command, agent_id, client_id, priority = "medium", is_scheduled = false } = body

  //  FIXED: Enhanced validation for required fields
  if (!job_name || typeof job_name !== "string" || job_name.trim().length === 0) {
    throw new ValidationError("Job name is required and must be a non-empty string", "job_name")
  }

  if (!command || typeof command !== "string" || command.trim().length === 0) {
    throw new ValidationError("Command is required and must be a non-empty string", "command")
  }

  //  FIXED: Validate UUID format and non-empty for agent_id
  if (!isValidUUID(agent_id)) {
    throw new ValidationError(
      "Agent ID is required and must be a valid UUID format", 
      "agent_id"
    )
  }

  //  FIXED: Validate UUID format and non-empty for client_id
  if (!isValidUUID(client_id)) {
    throw new ValidationError(
      "Client ID is required and must be a valid UUID format", 
      "client_id"
    )
  }

  const trimmedAgentId = agent_id.trim()
  const trimmedClientId = client_id.trim()

  const session = await getSession()
  if (!session.isLoggedIn) {
    throw new UnauthorizedError("Authentication required")
  }

  //  FIXED: Verify agent exists with better error handling
  const agentCheck = await query("SELECT agent_id FROM agents WHERE agent_id = $1", [trimmedAgentId]).catch((error) => {
    logger.error("Failed to verify agent existence", toError(error), context)
    
    if (error.message.includes("invalid input syntax for type uuid")) {
      throw new ValidationError("Invalid agent ID format", "agent_id")
    }
    
    throw new DatabaseError("Failed to verify agent", toError(error))
  })

  if (agentCheck.rows.length === 0) {
    throw new ValidationError("Specified agent does not exist", "agent_id")
  }

  //  FIXED: Verify client exists with better error handling
  const clientCheck = await query("SELECT client_id FROM clients WHERE client_id = $1", [trimmedClientId]).catch((error) => {
    logger.error("Failed to verify client existence", toError(error), context)

    
    if (error.message.includes("invalid input syntax for type uuid")) {
      throw new ValidationError("Invalid client ID format", "client_id")
    }
    
    throw new DatabaseError("Failed to verify client", toError(error))

  })

  if (clientCheck.rows.length === 0) {
    throw new ValidationError("Specified client does not exist", "client_id")
  }

  //  FIXED: Validate priority value
  const validPriorities = ["low", "medium", "high", "critical"]
  if (!validPriorities.includes(priority.toLowerCase())) {
    throw new ValidationError("Priority must be one of: low, medium, high, critical", "priority")
  }

  const result = await query(
    `INSERT INTO jobs (job_name, description, command, agent_id, client_uuid, priority, status, created_by, created_at, updated_at) 
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), NOW()) 
     RETURNING *`,
    [
      job_name.trim(),
      description?.trim() || null,
      command.trim(),
      trimmedAgentId, //  FIXED: Use validated and trimmed UUID
      trimmedClientId, //  FIXED: Use validated and trimmed UUID
      priority.toLowerCase(),
      "pending",
      session.userId,
    ],
  ).catch((error) => {
    logger.error("Database query failed during job creation", error, context)
    
    //  FIXED: Better error handling for UUID constraints
    if (error.message.includes("invalid input syntax for type uuid")) {
      throw new ValidationError("Invalid UUID format in agent_id or client_id", "uuid_format")
    }
    if (error.message.includes("foreign key")) {
      throw new ValidationError("Invalid agent_id or client_id - referenced records do not exist", "foreign_key")
    }
    
    throw new DatabaseError("Failed to create job in database", error)
  })

  const newJob = result.rows[0]

    // Job created
  await auditLogger.log({
    action: "Job Created",
    resource: "JOB_MANAGEMENT",
    jobId: newJob.id.toString(),
    userId: session.userId?.toString(),
    clientId: trimmedClientId, //  FIXED: clientId should be 4th parameter
    agentId: trimmedAgentId,  //  FIXED: agentId should be 5th parameter
    severity: "INFO",
    details: {
      jobName: job_name,
      clientId: trimmedClientId,
      priority,
      command:
        typeof command === "string" && command
          ? command.substring(0, 100) + (command.length > 100 ? "..." : "")
          : "No command specified",
    },
    request
  })
  logger.audit("job_created", "job", context.userId, { jobId: newJob.id, jobName: job_name }, context)
  logger.info("Job created successfully", { ...context, jobId: newJob.id })

  return NextResponse.json({
    success: true,
    job: newJob,
    message: "Job created successfully",
  })
})