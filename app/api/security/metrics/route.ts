// app/api/security/metrics/route.ts - Fixed version for missing details column
import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/session"
import { query } from "@/lib/postgres"
import {
  withErrorHandler,
  createRequestContext,
  UnauthorizedError,
  ForbiddenError,
} from "@/lib/api-error-handler"
import { logger } from "@/lib/logger"
import { toError } from "@/lib/error-utils"

export const dynamic = "force-dynamic"

export const GET = withErrorHandler(async (request: NextRequest) => {
  const context = createRequestContext(request)
  const { searchParams } = new URL(request.url)

  logger.info("Fetching security metrics", context)

  const session = await getSession()
  if (!session?.user?.id) {
    throw new UnauthorizedError("Authentication required")
  }

  // Only admins can view security metrics
  if (session.user.role !== "ADMIN") {
    throw new ForbiddenError("Only administrators can access security metrics")
  }

  const timeframe = searchParams.get('timeframe') || '24h'

  try {
    // First check what columns actually exist in audit_logs
    const columnCheckResult = await query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'audit_logs' 
      AND table_schema = 'public'
    `)
    
    const availableColumns = columnCheckResult.rows.map(row => row.column_name)
    const hasDetails = availableColumns.includes('details')
    const hasLocationCountry = availableColumns.includes('location_country')
    
    logger.info("Available audit_logs columns", { 
      ...context, 
      availableColumns,
      hasDetails,
      hasLocationCountry
    })

    // Basic security event counts (last 24 hours)
    const securityEventsQuery = `
      SELECT 
        COUNT(*) as total_events,
        COUNT(CASE WHEN log_type = 'security' THEN 1 END) as security_events,
        COUNT(CASE WHEN severity = 'critical' THEN 1 END) as critical_events,
        COUNT(CASE WHEN severity = 'warning' THEN 1 END) as warning_events,
        COUNT(CASE WHEN action ILIKE '%login%' AND action ILIKE '%failed%' THEN 1 END) as failed_logins,
        COUNT(CASE WHEN action ILIKE '%login%' AND action NOT ILIKE '%failed%' THEN 1 END) as successful_logins
      FROM audit_logs 
      WHERE created_at >= NOW() - INTERVAL '${timeframe === '24h' ? '24 hours' : timeframe === '7d' ? '7 days' : '30 days'}'
    `

    const securityEventsResult = await query(securityEventsQuery)
    const securitySummary = securityEventsResult.rows[0] || {
      total_events: 0,
      security_events: 0,
      critical_events: 0,
      warning_events: 0,
      failed_logins: 0,
      successful_logins: 0
    }

    // Authentication trends (hourly for 24h, daily for longer periods)
    const authTrendsQuery = timeframe === '24h' ? `
      SELECT 
        EXTRACT(HOUR FROM created_at) as hour,
        COUNT(CASE WHEN action ILIKE '%login%' AND action NOT ILIKE '%failed%' THEN 1 END) as successful,
        COUNT(CASE WHEN action ILIKE '%login%' AND action ILIKE '%failed%' THEN 1 END) as failed
      FROM audit_logs 
      WHERE created_at >= NOW() - INTERVAL '24 hours'
      AND action ILIKE '%login%'
      GROUP BY EXTRACT(HOUR FROM created_at)
      ORDER BY hour
    ` : `
      SELECT 
        DATE(created_at) as date,
        COUNT(CASE WHEN action ILIKE '%login%' AND action NOT ILIKE '%failed%' THEN 1 END) as successful,
        COUNT(CASE WHEN action ILIKE '%login%' AND action ILIKE '%failed%' THEN 1 END) as failed
      FROM audit_logs 
      WHERE created_at >= NOW() - INTERVAL '${timeframe === '7d' ? '7 days' : '30 days'}'
      AND action ILIKE '%login%'
      GROUP BY DATE(created_at)
      ORDER BY date
    `

    const authTrendsResult = await query(authTrendsQuery)

    // Event distribution by log type
    const eventDistributionQuery = `
      SELECT 
        log_type as type,
        COUNT(*) as count,
        CASE 
          WHEN log_type = 'security' THEN '#ef4444'
          WHEN log_type = 'compliance' THEN '#f59e0b'
          WHEN log_type = 'application' THEN '#3b82f6'
          WHEN log_type = 'performance' THEN '#10b981'
          WHEN log_type = 'system' THEN '#8b5cf6'
          ELSE '#6b7280'
        END as color
      FROM audit_logs 
      WHERE created_at >= NOW() - INTERVAL '${timeframe === '24h' ? '24 hours' : timeframe === '7d' ? '7 days' : '30 days'}'
      GROUP BY log_type
      ORDER BY count DESC
    `

    const eventDistributionResult = await query(eventDistributionQuery)

    // Top actions (most frequent)
    const topActionsQuery = `
      SELECT 
        action,
        COUNT(*) as count,
        log_type,
        severity
      FROM audit_logs 
      WHERE created_at >= NOW() - INTERVAL '${timeframe === '24h' ? '24 hours' : timeframe === '7d' ? '7 days' : '30 days'}'
      GROUP BY action, log_type, severity
      ORDER BY count DESC
      LIMIT 10
    `

    const topActionsResult = await query(topActionsQuery)

    // Recent critical events
    const criticalEventsQuery = `
      SELECT 
        id,
        action,
        resource,
        user_id,
        severity,
        log_type,
        created_at,
        ip_address
        ${hasDetails ? ', details' : ''}
        ${hasLocationCountry ? ', location_country' : ''}
      FROM audit_logs 
      WHERE severity IN ('critical', 'error')
      AND created_at >= NOW() - INTERVAL '${timeframe === '24h' ? '24 hours' : timeframe === '7d' ? '7 days' : '30 days'}'
      ORDER BY created_at DESC
      LIMIT 20
    `

    const criticalEventsResult = await query(criticalEventsQuery)

    // User activity summary (top active users)
    const userActivityQuery = `
      SELECT 
        audit_logs.user_id,
        users.name as user_name,
        users.email as user_email,
        COUNT(*) as activity_count,
        COUNT(CASE WHEN audit_logs.severity = 'critical' THEN 1 END) as critical_count,
        MAX(audit_logs.created_at) as last_activity
      FROM audit_logs
      LEFT JOIN users ON audit_logs.user_id = users.id
      WHERE audit_logs.created_at >= NOW() - INTERVAL '${timeframe === '24h' ? '24 hours' : timeframe === '7d' ? '7 days' : '30 days'}'
      AND audit_logs.user_id IS NOT NULL
      GROUP BY audit_logs.user_id, users.name, users.email
      ORDER BY activity_count DESC
      LIMIT 10
    `

    const userActivityResult = await query(userActivityQuery)

    const metrics = {
      timeframe,
      summary: {
        total_events: parseInt(securitySummary.total_events || '0'),
        security_events: parseInt(securitySummary.security_events || '0'),
        critical_events: parseInt(securitySummary.critical_events || '0'),
        warning_events: parseInt(securitySummary.warning_events || '0'),
        failed_logins: parseInt(securitySummary.failed_logins || '0'),
        successful_logins: parseInt(securitySummary.successful_logins || '0'),
        threats_detected: parseInt(securitySummary.critical_events || '0'), // Using critical events as proxy
        threats_resolved: Math.max(0, parseInt(securitySummary.critical_events || '0') - 1) // Mock resolution
      },
      trends: {
        authentication_events: authTrendsResult.rows.map(row => ({
          timestamp: timeframe === '24h' ? `Hour ${row.hour}` : row.date,
          successful: parseInt(row.successful || '0'),
          failed: parseInt(row.failed || '0')
        })),
        threat_detection: criticalEventsResult.rows.slice(0, 24).map(row => ({
          timestamp: row.created_at,
          threats_detected: 1,
          threats_resolved: 0
        }))
      },
      event_distribution: eventDistributionResult.rows.map(row => ({
        type: row.type,
        count: parseInt(row.count || '0'),
        color: row.color
      })),
      top_actions: topActionsResult.rows.map(row => ({
        action: row.action,
        count: parseInt(row.count || '0'),
        log_type: row.log_type,
        severity: row.severity
      })),
      recent_critical_events: criticalEventsResult.rows.map(row => ({
        id: row.id,
        action: row.action,
        resource: row.resource,
        user_id: row.user_id,
        severity: row.severity,
        log_type: row.log_type,
        created_at: row.created_at,
        ip_address: row.ip_address,
        details: hasDetails ? row.details : {},
        location_country: hasLocationCountry ? row.location_country : null
      })),
      user_activity: userActivityResult.rows.map(row => ({
        user_id: row.user_id,
        user_name: row.user_name,
        user_email: row.user_email,
        activity_count: parseInt(row.activity_count || '0'),
        critical_count: parseInt(row.critical_count || '0'),
        last_activity: row.last_activity
      })),
      compliance_score: Math.max(60, 100 - parseInt(securitySummary.critical_events || '0') * 5), // Mock compliance score
      availability_percentage: 99.5 // Mock availability
    }

    logger.info("Security metrics fetched successfully", { 
      ...context, 
      timeframe,
      totalEvents: metrics.summary.total_events,
      securityEvents: metrics.summary.security_events,
      criticalEvents: metrics.summary.critical_events
    })

    return NextResponse.json({
      success: true,
      data: metrics
    })

  } catch (error) {
    logger.error("Error fetching security metrics", toError(error), context)
    throw error
  }
})