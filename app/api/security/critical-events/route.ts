import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/postgres"
import { getSession } from "@/lib/session"

async function handler(request: NextRequest) {
  console.log("[API] Critical events endpoint called")

  const session = await getSession()
  if (!session?.user || session.user.role !== "ADMIN") {
    console.log("[API] Unauthorized access to critical events")
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    // Get query parameters
    const url = new URL(request.url)
    const limit = parseInt(url.searchParams.get("limit") || "25", 10)
    const hours = parseInt(url.searchParams.get("hours") || "24", 10)

    console.log("[API] Fetching critical events from recent_critical_events view")

    // Fetch from the recent_critical_events view
    const criticalEventsResult = await query(`
      SELECT 
        source,
        id,
        event_type,
        resource,
        user_id,
        details,
        ip_address,
        severity,
        created_at
      FROM recent_critical_events 
      WHERE created_at >= NOW() - INTERVAL '${hours} hours'
      ORDER BY created_at DESC 
      LIMIT $1
    `, [limit])

    const events = criticalEventsResult.rows.map((row: any) => ({
      source: row.source,
      id: row.id,
      event_type: row.event_type,
      resource: row.resource || 'Unknown',
      user_id: row.user_id,
      details: row.details,
      ip_address: row.ip_address || 'Unknown',
      severity: row.severity || 'unknown',
      created_at: row.created_at
    }))

    // Get summary statistics for different time periods
    const summaryResult = await query(`
      SELECT 
        COUNT(*) as total_events,
        COUNT(CASE WHEN severity = 'critical' THEN 1 END) as critical_events,
        COUNT(CASE WHEN severity = 'error' THEN 1 END) as error_events,
        COUNT(CASE WHEN source = 'audit' THEN 1 END) as audit_events,
        COUNT(CASE WHEN source = 'threat' THEN 1 END) as threat_events,
        COUNT(CASE WHEN created_at >= NOW() - INTERVAL '1 hour' THEN 1 END) as events_last_hour,
        COUNT(CASE WHEN created_at >= NOW() - INTERVAL '24 hours' THEN 1 END) as events_last_24h
      FROM recent_critical_events
    `)

    const summary = summaryResult.rows[0] || {
      total_events: 0,
      critical_events: 0,
      error_events: 0,
      audit_events: 0,
      threat_events: 0,
      events_last_hour: 0,
      events_last_24h: 0
    }

    // Get event trends by hour for the last 24 hours
    const trendsResult = await query(`
      SELECT 
        EXTRACT(HOUR FROM created_at) as hour,
        COUNT(*) as event_count,
        COUNT(CASE WHEN severity = 'critical' THEN 1 END) as critical_count
      FROM recent_critical_events 
      WHERE created_at >= NOW() - INTERVAL '24 hours'
      GROUP BY EXTRACT(HOUR FROM created_at)
      ORDER BY hour
    `)

    const hourly_trends = trendsResult.rows.map((row: any) => ({
      hour: parseInt(row.hour || "0"),
      event_count: parseInt(row.event_count || "0"),
      critical_count: parseInt(row.critical_count || "0")
    }))

    // Get top event types
    const topEventsResult = await query(`
      SELECT 
        event_type,
        COUNT(*) as count,
        severity
      FROM recent_critical_events 
      WHERE created_at >= NOW() - INTERVAL '24 hours'
      GROUP BY event_type, severity
      ORDER BY count DESC
      LIMIT 10
    `)

    const top_event_types = topEventsResult.rows.map((row: any) => ({
      event_type: row.event_type,
      count: parseInt(row.count || "0"),
      severity: row.severity
    }))

    // Get affected resources
    const resourcesResult = await query(`
      SELECT 
        resource,
        COUNT(*) as count,
        COUNT(DISTINCT ip_address) as unique_ips
      FROM recent_critical_events 
      WHERE created_at >= NOW() - INTERVAL '24 hours'
      AND resource IS NOT NULL
      GROUP BY resource
      ORDER BY count DESC
      LIMIT 10
    `)

    const affected_resources = resourcesResult.rows.map((row: any) => ({
      resource: row.resource,
      event_count: parseInt(row.count || "0"),
      unique_ips: parseInt(row.unique_ips || "0")
    }))

    console.log("[API] Critical events retrieved successfully:", {
      total_events: events.length,
      critical_count: parseInt(summary.critical_events || "0"),
      error_count: parseInt(summary.error_events || "0"),
      last_hour: parseInt(summary.events_last_hour || "0"),
      last_24h: parseInt(summary.events_last_24h || "0")
    })

    return NextResponse.json({
      success: true,
      events,
      summary: {
        total_events: parseInt(summary.total_events || "0"),
        critical_events: parseInt(summary.critical_events || "0"),
        error_events: parseInt(summary.error_events || "0"),
        audit_events: parseInt(summary.audit_events || "0"),
        threat_events: parseInt(summary.threat_events || "0"),
        events_last_hour: parseInt(summary.events_last_hour || "0"),
        events_last_24h: parseInt(summary.events_last_24h || "0")
      },
      hourly_trends,
      top_event_types,
      affected_resources,
      timeframe: `${hours} hours`,
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error("[API] Error fetching critical events:", error)
    return NextResponse.json(
      { 
        error: "Failed to fetch critical events",
        details: error instanceof Error ? error.message : "Unknown error"
      }, 
      { status: 500 }
    )
  }
}

export const GET = handler