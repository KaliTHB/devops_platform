// app/api/security/audit-logs/route.ts
import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/session"
import { query } from "@/lib/postgres"
import {
  withErrorHandler,
  createRequestContext,
  UnauthorizedError,
  ForbiddenError,
  ValidationError,
} from "@/lib/api-error-handler"
import { logger } from "@/lib/logger"
import { toError } from "@/lib/error-utils"

export const dynamic = "force-dynamic"

export const GET = withErrorHandler(async (request: NextRequest) => {
  const context = createRequestContext(request)
  const { searchParams } = new URL(request.url)

  logger.info("Fetching audit logs", context)

  const session = await getSession()
  if (!session?.user?.id) {
    throw new UnauthorizedError("Authentication required")
  }

  // Only admins can view audit logs
  if (session.user.role !== "ADMIN") {
    throw new ForbiddenError("Only administrators can access audit logs")
  }

  // Parse query parameters
  const page = parseInt(searchParams.get('page') || '1')
  const limit = Math.min(parseInt(searchParams.get('limit') || '50'), 100) // Max 100 records
  const offset = (page - 1) * limit

  // Filter parameters
  const search = searchParams.get('search') || ''
  const resource_type = searchParams.get('resource_type') || ''
  const log_type = searchParams.get('log_type') || ''
  const severity = searchParams.get('severity') || ''
  const user_id = searchParams.get('user_id') || ''
  const start_date = searchParams.get('start_date') || ''
  const end_date = searchParams.get('end_date') || ''
  const ip_address = searchParams.get('ip_address') || ''

  try {
    // Build WHERE clause dynamically
    const whereConditions = []
    const queryParams: any[] = []
    let paramIndex = 1

    if (search) {
      whereConditions.push(`(
        audit_logs.action ILIKE $${paramIndex} OR 
        audit_logs.resource ILIKE $${paramIndex + 1} OR 
        audit_logs.details::text ILIKE $${paramIndex + 2} OR
        users.name ILIKE $${paramIndex + 3} OR
        users.email ILIKE $${paramIndex + 4}
      )`)
      const searchPattern = `%${search}%`
      queryParams.push(searchPattern, searchPattern, searchPattern, searchPattern, searchPattern)
      paramIndex += 5
    }

    if (resource_type) {
      whereConditions.push(`audit_logs.resource = $${paramIndex}`)
      queryParams.push(resource_type)
      paramIndex++
    }

    if (log_type) {
      whereConditions.push(`audit_logs.log_type = $${paramIndex}`)
      queryParams.push(log_type)
      paramIndex++
    }

    if (severity) {
      whereConditions.push(`audit_logs.severity = $${paramIndex}`)
      queryParams.push(severity)
      paramIndex++
    }

    if (user_id) {
      whereConditions.push(`audit_logs.user_id = $${paramIndex}`)
      queryParams.push(parseInt(user_id))
      paramIndex++
    }

    if (start_date) {
      whereConditions.push(`audit_logs.created_at >= $${paramIndex}`)
      queryParams.push(start_date)
      paramIndex++
    }

    if (end_date) {
      whereConditions.push(`audit_logs.created_at <= $${paramIndex}`)
      queryParams.push(end_date)
      paramIndex++
    }

    if (ip_address) {
      whereConditions.push(`audit_logs.ip_address = $${paramIndex}`)
      queryParams.push(ip_address)
      paramIndex++
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : ''

    // Get total count
    const countQuery = `
      SELECT COUNT(*) as total
      FROM audit_logs 
      LEFT JOIN users ON audit_logs.user_id = users.id
      ${whereClause}
    `
    const countResult = await query(countQuery, queryParams)
    const totalLogs = parseInt(countResult.rows[0]?.total || '0')

    // Get logs with user information - join with users table
    const logsQuery = `
      SELECT 
        audit_logs.id,
        audit_logs.action,
        audit_logs.resource,
        audit_logs.user_id,
        users.name as user_name,
        users.email as user_email,
        audit_logs.client_id,
        audit_logs.details,
        audit_logs.ip_address,
        audit_logs.user_agent,
        audit_logs.location_country,
        audit_logs.location_state,
        audit_logs.location_city,
        audit_logs.location_full,
        audit_logs.severity,
        audit_logs.log_type,
        audit_logs.created_at
      FROM audit_logs 
      LEFT JOIN users ON audit_logs.user_id = users.id
      ${whereClause}
      ORDER BY audit_logs.created_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `

    queryParams.push(limit, offset)
    const logsResult = await query(logsQuery, queryParams)

    const logs = logsResult.rows.map(row => ({
      id: row.id.toString(),
      action: row.action,
      resource: row.resource,
      user_id: row.user_id,
      user_name: row.user_name,
      user_email: row.user_email,
      client_id: row.client_id,
      details: row.details || {},
      ip_address: row.ip_address,
      user_agent: row.user_agent,
      location_country: row.location_country,
      location_state: row.location_state,
      location_city: row.location_city,
      location_full: row.location_full,
      severity: row.severity,
      log_type: row.log_type,
      created_at: row.created_at
    }))

    logger.info("Audit logs fetched successfully", { 
      ...context, 
      totalLogs, 
      returnedLogs: logs.length,
      page,
      limit,
      filters: {
        search: !!search,
        resource_type: !!resource_type,
        log_type: !!log_type,
        severity: !!severity,
        user_id: !!user_id,
        date_range: !!(start_date || end_date),
        ip_address: !!ip_address
      }
    })

    return NextResponse.json({
      success: true,
      logs,
      total: totalLogs,
      page,
      limit,
      totalPages: Math.ceil(totalLogs / limit)
    })

  } catch (error) {
    logger.error("Error fetching audit logs", toError(error), context)
    throw error
  }
})

export const POST = withErrorHandler(async (request: NextRequest) => {
  const context = createRequestContext(request)

  logger.info("Creating audit log entry", context)

  const session = await getSession()
  if (!session?.user?.id) {
    throw new UnauthorizedError("Authentication required")
  }

  const body = await request.json().catch((error) => {
    logger.error("Invalid JSON in audit log request", error, context)
    throw new ValidationError("Invalid JSON in request body")
  })

  const { 
    action, 
    resource, 
    resource_id, 
    details, 
    severity = 'info',
    log_type = 'application',
    client_id 
  } = body

  // Validation
  if (!action || typeof action !== "string") {
    throw new ValidationError("Action is required and must be a string", "action")
  }

  if (!resource || typeof resource !== "string") {
    throw new ValidationError("Resource is required and must be a string", "resource")
  }

  const validSeverities = ['info', 'warning', 'error', 'critical']
  if (!validSeverities.includes(severity)) {
    throw new ValidationError(`Severity must be one of: ${validSeverities.join(', ')}`, "severity")
  }

  const validLogTypes = ['security', 'compliance', 'application', 'performance', 'system']
  if (!validLogTypes.includes(log_type)) {
    throw new ValidationError(`Log type must be one of: ${validLogTypes.join(', ')}`, "log_type")
  }

  try {
    // Get client IP and user agent
    const ip_address = request.headers.get('x-forwarded-for') || 
                      request.headers.get('x-real-ip') || 
                      '127.0.0.1'
    const user_agent = request.headers.get('user-agent') || ''

    const result = await query(
      `INSERT INTO audit_logs (
        action, resource, user_id, agent_id, job_id, client_id, details, 
        ip_address, user_agent, severity, log_type, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW()) 
      RETURNING id, action, resource, severity, log_type, created_at`,
      [
        action,
        resource,
        session.user.id,
        null, // agent_id
        null, // job_id  
        client_id || null,
        details || {},
        ip_address,
        user_agent,
        severity,
        log_type
      ]
    )

    const auditLog = result.rows[0]

    logger.info("Audit log entry created successfully", { 
      ...context, 
      auditLogId: auditLog.id,
      action,
      resource,
      severity,
      log_type
    })

    return NextResponse.json({
      success: true,
      audit_log: auditLog,
      message: "Audit log entry created successfully"
    })

  } catch (error) {
    logger.error("Error creating audit log entry", toError(error), context)
    throw error
  }
})