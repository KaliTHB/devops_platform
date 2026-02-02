import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/postgres"
import { logger } from "@/lib/logger"
import { handleApiError, createRequestContext } from "@/lib/api-error-handler"
import { toError } from "@/lib/error-utils"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  const context = createRequestContext(request, `GET /api/schedules/${params.id}`)

  try {
    logger.info("Fetching schedule details", { ...context, scheduleId: params.id })

    // Get schedule details with related job and agent information
    const scheduleQuery = `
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
      WHERE s.id = $1
    `

    const result = await query(scheduleQuery, [parseInt(params.id)])

    if (result.rows.length === 0) {
      return NextResponse.json({ error: "Schedule not found" }, { status: 404 })
    }

    const schedule = result.rows[0]

    const responseData = {
      id: schedule.id.toString(),
      name: schedule.name,
      description: schedule.description,
      cron_pattern: schedule.cron_pattern,
      timezone: schedule.timezone,
      is_active: schedule.is_active,
      status: schedule.status,
      next_run: schedule.next_run,
      last_run: schedule.last_run,
      created_at: schedule.created_at,
      updated_at: schedule.updated_at,
      job: schedule.job_id ? {
        id: schedule.job_id.toString(),
        name: schedule.job_name,
        status: schedule.job_status
      } : null,
      agent: schedule.agent_id ? {
        id: schedule.agent_id,
        name: schedule.agent_name
      } : null,
      client: schedule.client_id ? {
        id: schedule.client_id,
        name: schedule.client_name
      } : null
    }

    logger.info("Successfully fetched schedule details", {
      ...context,
      scheduleId: schedule.id,
      scheduleName: schedule.name,
    })

    return NextResponse.json({
      success: true,
      schedule: responseData
    })
  } catch (error) {
    logger.error("Error fetching schedule details", toError(error), context)
    return handleApiError(error, context)
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const context = createRequestContext(request, `PUT /api/schedules/${params.id}`)

  try {
    const body = await request.json()
    const { name, description, cron_pattern, timezone, is_active } = body

    if (!name) {
      return NextResponse.json({ error: "Schedule name is required" }, { status: 400 })
    }

    if (!cron_pattern) {
      return NextResponse.json({ error: "Cron pattern is required" }, { status: 400 })
    }

    logger.info("Updating schedule", { ...context, scheduleId: params.id, name })

    const result = await query(
      `UPDATE schedules 
       SET name = $1, description = $2, cron_pattern = $3, timezone = $4, is_active = $5, updated_at = NOW()
       WHERE id = $6
       RETURNING *`,
      [name, description || null, cron_pattern, timezone || 'UTC', is_active !== false, parseInt(params.id)],
    )

    if (result.rows.length === 0) {
      return NextResponse.json({ error: "Schedule not found" }, { status: 404 })
    }

    const schedule = result.rows[0]

    logger.info("Successfully updated schedule", {
      ...context,
      scheduleId: schedule.id,
      scheduleName: schedule.name,
    })

    return NextResponse.json({
      success: true,
      schedule: {
        ...schedule,
        id: schedule.id.toString(),
        status: schedule.is_active ? 'active' : 'paused'
      }
    })
  } catch (error) {
    logger.error("Error updating schedule", toError(error), context)
    return handleApiError(error, context)
  }
}

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  const context = createRequestContext(request, `PATCH /api/schedules/${params.id}`)

  try {
    const body = await request.json()
    const { is_active, status } = body

    logger.info("Updating schedule status", { ...context, scheduleId: params.id, is_active, status })

    // Convert status to is_active boolean if needed
    let activeValue = is_active
    if (status !== undefined) {
      activeValue = status === 'active'
    }

    const result = await query(
      `UPDATE schedules 
       SET is_active = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING *`,
      [activeValue, parseInt(params.id)],
    )

    if (result.rows.length === 0) {
      return NextResponse.json({ error: "Schedule not found" }, { status: 404 })
    }

    const schedule = result.rows[0]

    logger.info("Successfully updated schedule status", {
      ...context,
      scheduleId: schedule.id,
      is_active: schedule.is_active,
    })

    return NextResponse.json({
      success: true,
      schedule: {
        ...schedule,
        id: schedule.id.toString(),
        status: schedule.is_active ? 'active' : 'paused'
      }
    })
  } catch (error) {
    logger.error("Error updating schedule status", toError(error), context)
    return handleApiError(error, context)
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  const context = createRequestContext(request, `DELETE /api/schedules/${params.id}`)

  try {
    logger.info("Deleting schedule", { ...context, scheduleId: params.id })

    const result = await query("DELETE FROM schedules WHERE id = $1 RETURNING *", [parseInt(params.id)])

    if (result.rows.length === 0) {
      return NextResponse.json({ error: "Schedule not found" }, { status: 404 })
    }

    logger.info("Successfully deleted schedule", {
      ...context,
      scheduleId: params.id,
    })

    return NextResponse.json({ 
      success: true,
      message: "Schedule deleted successfully" 
    })
  } catch (error) {
    logger.error("Error deleting schedule", toError(error), context)
    return handleApiError(error, context)
  }
}