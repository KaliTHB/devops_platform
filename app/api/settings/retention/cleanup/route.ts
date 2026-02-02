import { NextResponse } from "next/server"
import { query } from '@/lib/postgres'

export async function POST() {
  try {
    console.log("[v0] Starting manual retention cleanup")

    // Get retention settings
    const retentionSettings = await query
    (`SELECT config_key, config_value 
      FROM app_config 
      WHERE config_key IN (
        'audit_logs_retention', 
        'scrape_metrics_retention', 
        'scrape_logs_retention',
        'log_retention_security',
        'log_retention_compliance',
        'log_retention_application',
        'log_retention_performance',
        'log_retention_system'
      )
    `)

    const settings = Object.fromEntries(
      retentionSettings.rows.map((row) => [row.config_key, Number.parseInt(row.config_value)]),
    )

    let totalDeleted = 0

    // Clean up audit_logs by log_type with specific retention periods
    for (const [logType, days] of [
      ["security", settings.log_retention_security || 90],
      ["compliance", settings.log_retention_compliance || 365],
      ["application", settings.log_retention_application || 30],
      ["performance", settings.log_retention_performance || 7],
      ["system", settings.log_retention_system || 30],
    ]) {
      const deleted = await query
      (`
        DELETE FROM audit_logs 
        WHERE log_type = ${logType} 
          AND created_at < NOW() - INTERVAL '${days} days'
      `)
      totalDeleted += deleted.rowCount
      console.log(`[v0] Deleted ${deleted.rowCount} ${logType} audit logs older than ${days} days`)
    }

    // Clean up scrape_metrics
    const metricsRetention = settings.scrape_metrics_retention || 7
    const deletedMetrics = await query(`
      DELETE FROM scrape_metrics 
      WHERE scraped_at < NOW() - INTERVAL '${metricsRetention} days'
    `)
    totalDeleted += deletedMetrics.rowCount
    console.log(`[v0] Deleted ${deletedMetrics.rowCount} scrape_metrics older than ${metricsRetention} days`)

    // Clean up scrape_logs
    const logsRetention = settings.scrape_logs_retention || 30
    const deletedLogs = await query(`
      DELETE FROM scrape_logs 
      WHERE logged_at < NOW() - INTERVAL '${logsRetention} days'
    `)
    totalDeleted += deletedLogs.rowCount
    console.log(`[v0] Deleted ${deletedLogs.rowCount} scrape_logs older than ${logsRetention} days`)

    // Log the cleanup activity
    await query(`
      INSERT INTO audit_logs (action, resource, details, severity, log_type)
      VALUES (
        'retention_cleanup',
        'System Maintenance',
        ${JSON.stringify({
          total_deleted: totalDeleted,
          audit_logs_deleted: totalDeleted - deletedMetrics.rowCount - deletedLogs.rowCount,
          scrape_metrics_deleted: deletedMetrics.rowCount,
          scrape_logs_deleted: deletedLogs.rowCount,
          retention_settings: settings,
        })},
        'info',
        'system'
      )
    `)

    console.log("[v0] Retention cleanup completed, total deleted:", totalDeleted)

    return NextResponse.json({
      success: true,
      message: `Cleanup completed. Deleted ${totalDeleted} records.`,
      details: {
        total_deleted: totalDeleted,
        scrape_metrics_deleted: deletedMetrics.rowCount,
        scrape_logs_deleted: deletedLogs.rowCount,
      },
    })
  } catch (error) {
    console.error("[v0] Error during retention cleanup:", error)
    return NextResponse.json({ success: false, error: "Failed to perform retention cleanup" }, { status: 500 })
  }
}
