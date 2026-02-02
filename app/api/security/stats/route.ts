import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/postgres"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

export async function GET(request: NextRequest) {
  try {
    console.log("[v0] Fetching security statistics...")

    // Get total events count
    const totalResult = await query
    (`SELECT COUNT(*) as count 
      FROM audit_logs 
      WHERE log_type IN ('security', 'compliance')`)
    const totalEvents =
      totalResult && Array.isArray(totalResult) && totalResult[0] ? Number(totalResult[0].count || 0) : 0

    // Get critical events count
    const criticalResult = await query
    (`SELECT COUNT(*) as count 
      FROM audit_logs 
      WHERE log_type IN ('security', 'compliance') 
      AND severity = 'critical'`)
    const criticalEvents =
      criticalResult && Array.isArray(criticalResult) && criticalResult[0] ? Number(criticalResult[0].count || 0) : 0

    // Get warning events count
    const warningResult = await query
    (`SELECT COUNT(*) as count 
      FROM audit_logs 
      WHERE log_type IN ('security', 'compliance') 
      AND severity = 'warning'`)
    const warningEvents =
      warningResult && Array.isArray(warningResult) && warningResult[0] ? Number(warningResult[0].count || 0) : 0

    // Get recent events (last 24 hours)
    const recentResult = await query
    (`SELECT id, action, severity, log_type, created_at, ip_address
      FROM audit_logs 
      WHERE log_type IN ('security', 'compliance')
      AND created_at >= NOW() - INTERVAL '24 hours'
      ORDER BY created_at DESC 
      LIMIT 10`)

    const stats = {
      totalEvents,
      criticalEvents,
      warningEvents,
      recentEvents: Array.isArray(recentResult) ? recentResult : [],
    }

    console.log("[v0] Security stats compiled:", stats)
    return NextResponse.json(stats)
  } catch (error) {
    console.error("[v0] Error fetching security stats:", error)
    return NextResponse.json({
      totalEvents: 0,
      criticalEvents: 0,
      warningEvents: 0,
      recentEvents: [],
      error: "Database connection failed - showing fallback data",
    })
  }
}
