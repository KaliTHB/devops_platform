import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/postgres"
import { logger } from "@/lib/logger"
import { toError } from "@/lib/error-utils"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

// Threat intelligence analysis function
async function getThreatIntelligence() {
  try {
    // Get threat patterns and intelligence data
    const threatPatternsResult = await query(`
      SELECT 
        ip_address,
        COUNT(*) as incident_count,
        COUNT(DISTINCT user_id) as affected_users,
        MAX(created_at) as last_incident,
        array_agg(DISTINCT action) as threat_types,
        array_agg(DISTINCT resource) as targeted_resources
      FROM audit_logs 
      WHERE 
        severity IN ('critical', 'high') 
        AND created_at >= NOW() - INTERVAL '7 days'
        AND ip_address IS NOT NULL
      GROUP BY ip_address
      HAVING COUNT(*) >= 5
      ORDER BY incident_count DESC
      LIMIT 20
    `)

    // Get threat categories analysis
    const threatCategoriesResult = await query(`
      SELECT 
        CASE 
          WHEN action ILIKE '%login%' OR action ILIKE '%auth%' THEN 'Authentication Threats'
          WHEN action ILIKE '%access%' OR action ILIKE '%permission%' THEN 'Access Control Threats'
          WHEN action ILIKE '%data%' OR action ILIKE '%file%' THEN 'Data Security Threats'
          WHEN action ILIKE '%system%' OR action ILIKE '%config%' THEN 'System Threats'
          ELSE 'Other Threats'
        END as threat_category,
        COUNT(*) as count,
        COUNT(CASE WHEN severity = 'critical' THEN 1 END) as critical_count,
        COUNT(CASE WHEN created_at >= NOW() - INTERVAL '24 hours' THEN 1 END) as recent_count
      FROM audit_logs 
      WHERE 
        severity IN ('critical', 'high', 'medium')
        AND created_at >= NOW() - INTERVAL '30 days'
      GROUP BY threat_category
      ORDER BY count DESC
    `)

    // Get geographical threat distribution
    const geoThreatsResult = await query(`
      SELECT 
        COALESCE(location_country, 'Unknown') as country,
        COUNT(*) as threat_count,
        COUNT(DISTINCT ip_address) as unique_ips,
        COUNT(CASE WHEN severity = 'critical' THEN 1 END) as critical_threats
      FROM audit_logs 
      WHERE 
        severity IN ('critical', 'high')
        AND created_at >= NOW() - INTERVAL '7 days'
      GROUP BY location_country
      ORDER BY threat_count DESC
      LIMIT 15
    `)

    // Get attack timeline
    const timelineResult = await query(`
      SELECT 
        DATE_TRUNC('hour', created_at) as hour,
        COUNT(*) as incident_count,
        COUNT(CASE WHEN severity = 'critical' THEN 1 END) as critical_incidents,
        COUNT(DISTINCT ip_address) as unique_sources
      FROM audit_logs 
      WHERE 
        severity IN ('critical', 'high')
        AND created_at >= NOW() - INTERVAL '24 hours'
      GROUP BY DATE_TRUNC('hour', created_at)
      ORDER BY hour DESC
    `)

    return {
      threat_patterns: threatPatternsResult.rows.map((row: any) => ({
        ip_address: row.ip_address,
        incident_count: parseInt(row.incident_count || "0"),
        affected_users: parseInt(row.affected_users || "0"),
        last_incident: row.last_incident,
        threat_types: Array.isArray(row.threat_types) ? row.threat_types : [],
        targeted_resources: Array.isArray(row.targeted_resources) ? row.targeted_resources : [],
        risk_level: parseInt(row.incident_count || "0") >= 20 ? 'critical' : 
                   parseInt(row.incident_count || "0") >= 10 ? 'high' : 'medium'
      })),
      threat_categories: threatCategoriesResult.rows.map((row: any) => ({
        category: row.threat_category,
        total_count: parseInt(row.count || "0"),
        critical_count: parseInt(row.critical_count || "0"),
        recent_count: parseInt(row.recent_count || "0")
      })),
      geographical_threats: geoThreatsResult.rows.map((row: any) => ({
        country: row.country,
        threat_count: parseInt(row.threat_count || "0"),
        unique_ips: parseInt(row.unique_ips || "0"),
        critical_threats: parseInt(row.critical_threats || "0")
      })),
      attack_timeline: timelineResult.rows.map((row: any) => ({
        timestamp: row.hour,
        incident_count: parseInt(row.incident_count || "0"),
        critical_incidents: parseInt(row.critical_incidents || "0"),
        unique_sources: parseInt(row.unique_sources || "0")
      }))
    }
  } catch (error) {
    logger.error("Error fetching threat intelligence", toError(error))
    throw error
  }
}

// Security analytics summary function
async function getSecurityAnalytics(timeframe: string = '24h') {
  try {
    const hours = timeframe === '7d' ? 168 : timeframe === '30d' ? 720 : 24

    // Get security summary statistics
    const summaryResult = await query(`
      SELECT 
        COUNT(*) as total_security_events,
        COUNT(CASE WHEN severity = 'critical' THEN 1 END) as critical_events,
        COUNT(CASE WHEN severity = 'high' THEN 1 END) as high_severity_events,
        COUNT(CASE WHEN log_type = 'security' THEN 1 END) as security_logs,
        COUNT(CASE WHEN log_type = 'compliance' THEN 1 END) as compliance_logs,
        COUNT(DISTINCT ip_address) as unique_source_ips,
        COUNT(DISTINCT user_id) as affected_users
      FROM audit_logs 
      WHERE created_at >= NOW() - INTERVAL '${hours} hours'
    `)

    // Get security trend analysis
    const trendResult = await query(`
      SELECT 
        DATE_TRUNC('hour', created_at) as hour,
        COUNT(*) as event_count,
        COUNT(CASE WHEN severity IN ('critical', 'high') THEN 1 END) as high_risk_count,
        COUNT(CASE WHEN log_type = 'security' THEN 1 END) as security_count
      FROM audit_logs 
      WHERE created_at >= NOW() - INTERVAL '${hours} hours'
      GROUP BY DATE_TRUNC('hour', created_at)
      ORDER BY hour DESC
    `)

    // Get top security events
    const topEventsResult = await query(`
      SELECT 
        action,
        COUNT(*) as count,
        severity,
        log_type,
        COUNT(DISTINCT ip_address) as unique_sources
      FROM audit_logs 
      WHERE 
        created_at >= NOW() - INTERVAL '${hours} hours'
        AND log_type IN ('security', 'compliance')
      GROUP BY action, severity, log_type
      ORDER BY count DESC
      LIMIT 10
    `)

    const summary = summaryResult.rows[0] || {}

    return {
      summary: {
        total_security_events: parseInt(summary.total_security_events || "0"),
        critical_events: parseInt(summary.critical_events || "0"),
        high_severity_events: parseInt(summary.high_severity_events || "0"),
        security_logs: parseInt(summary.security_logs || "0"),
        compliance_logs: parseInt(summary.compliance_logs || "0"),
        unique_source_ips: parseInt(summary.unique_source_ips || "0"),
        affected_users: parseInt(summary.affected_users || "0")
      },
      trends: trendResult.rows.map((row: any) => ({
        timestamp: row.hour,
        event_count: parseInt(row.event_count || "0"),
        high_risk_count: parseInt(row.high_risk_count || "0"),
        security_count: parseInt(row.security_count || "0")
      })),
      top_events: topEventsResult.rows.map((row: any) => ({
        action: row.action,
        count: parseInt(row.count || "0"),
        severity: row.severity,
        log_type: row.log_type,
        unique_sources: parseInt(row.unique_sources || "0")
      })),
      timeframe: `${hours} hours`
    }
  } catch (error) {
    logger.error("Error fetching security analytics", toError(error))
    throw error
  }
}

export async function GET(request: NextRequest) {
  const context = { 
    function: "GET /api/security/analytics",
    timestamp: new Date().toISOString()
  }

  try {
    logger.info("Fetching security analytics data", context)

    const { searchParams } = new URL(request.url)
    const includeThreats = searchParams.get("include_threats") === "true"
    const timeframe = searchParams.get("timeframe") || "24h"

    // Get basic security analytics
    const analytics = await getSecurityAnalytics(timeframe)

    // Get threat intelligence if requested
    let threatIntelligence = null
    if (includeThreats) {
      threatIntelligence = await getThreatIntelligence()
    }

    // Calculate risk score based on recent events
    const riskScore = Math.min(100, 
      (analytics.summary.critical_events * 20) + 
      (analytics.summary.high_severity_events * 10) + 
      (analytics.summary.unique_source_ips * 2)
    )

    const riskLevel = riskScore >= 80 ? 'critical' : 
                     riskScore >= 60 ? 'high' : 
                     riskScore >= 40 ? 'medium' : 'low'

    const response = {
      success: true,
      data: {
        ...analytics,
        risk_assessment: {
          risk_score: riskScore,
          risk_level: riskLevel,
          assessment_time: new Date().toISOString()
        },
        ...(threatIntelligence && { threat_intelligence: threatIntelligence })
      },
      metadata: {
        generated_at: new Date().toISOString(),
        timeframe: timeframe,
        includes_threats: includeThreats
      }
    }

    logger.info("Security analytics data fetched successfully", {
      ...context,
      timeframe,
      totalEvents: analytics.summary.total_security_events,
      criticalEvents: analytics.summary.critical_events,
      riskScore,
      riskLevel
    })

    return NextResponse.json(response)

  } catch (error) {
    logger.error("Error fetching security analytics", toError(error), context)
    
    return NextResponse.json(
      { 
        success: false,
        error: "Failed to fetch security analytics",
        details: error instanceof Error ? error.message : "Unknown error"
      }, 
      { status: 500 }
    )
  }
}