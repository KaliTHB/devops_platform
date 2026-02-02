import { query } from "@/lib/postgres"
import { logger } from "@/lib/logger"
import { toError } from "@/lib/error-utils"

export interface CleanupOptions {
  clients?: boolean
  agents?: boolean
  jobs?: boolean
  schedules?: boolean
  notifications?: boolean
  heartbeats?: boolean
  activityLogs?: boolean
  all?: boolean
}

export async function selectiveCleanup(options: CleanupOptions = {}) {
  try {
    logger.info("Starting selective test data cleanup...", { options })

    const results: Record<string, number> = {}

    if (options.all || options.activityLogs) {
      const result = await query("DELETE FROM audit_logs WHERE user_id = 1 AND log_type = 'application'")
      results.activityLogs = result.rowCount || 0
      logger.info(`Cleaned up ${results.activityLogs} activity logs`)
    }

    if (options.all || options.heartbeats) {
      const result = await query(`
        DELETE FROM heartbeats 
        WHERE agent_name LIKE '%Server%' 
        OR agent_name LIKE '%Balancer%' 
        OR agent_name LIKE '%API%' 
        OR agent_name LIKE '%Backup%'
      `)
      results.heartbeats = result.rowCount || 0
      logger.info(`Cleaned up ${results.heartbeats} heartbeat records`)
    }

    if (options.all || options.notifications) {
      const result = await query(`
        DELETE FROM notification_channels 
        WHERE channel_name IN (
          'Slack Alerts', 'Email Notifications', 'Discord Bot', 
          'Teams Channel', 'SMS Alerts'
        )
      `)
      results.notifications = result.rowCount || 0
      logger.info(`Cleaned up ${results.notifications} notification channels`)
    }

    if (options.all || options.schedules) {
      const result = await query(`
        DELETE FROM schedules 
        WHERE schedule_name IN (
          'Daily Backup', 'Weekly Cleanup', 'Monday Updates', 
          'Health Monitoring', 'SSL Renewal'
        )
      `)
      results.schedules = result.rowCount || 0
      logger.info(`Cleaned up ${results.schedules} schedules`)
    }

    if (options.all || options.jobs) {
      const result = await query(`
        DELETE FROM jobs 
        WHERE job_name IN (
          'Database Backup', 'Log Cleanup', 'System Update', 
          'Deploy Application', 'Health Check', 'Certificate Renewal', 
          'Data Sync', 'Performance Test', 'Cache Clear', 'Backup Verification'
        )
      `)
      results.jobs = result.rowCount || 0
      logger.info(`Cleaned up ${results.jobs} jobs`)
    }

    if (options.all || options.agents) {
      const result = await query(`
        DELETE FROM agents 
        WHERE agent_name IN (
          'Production Server 1', 'Staging Server', 'Development Server', 
          'Test Environment', 'Load Balancer', 'Database Server', 
          'Web Server 1', 'Web Server 2', 'API Server', 'Backup Server'
        )
      `)
      results.agents = result.rowCount || 0
      logger.info(`Cleaned up ${results.agents} agents`)
    }

    if (options.all || options.clients) {
      const result = await query(`
        DELETE FROM clients 
        WHERE client_name IN (
          'Acme Corporation', 'TechStart Inc', 'Global Systems', 
          'Local Business', 'Enterprise Solutions'
        )
      `)
      results.clients = result.rowCount || 0
      logger.info(`Cleaned up ${results.clients} clients`)
    }

    logger.info("Selective cleanup completed successfully", { results })
    return { success: true, message: "Selective cleanup completed", results }
  } catch (error) {
    logger.error("Error during selective cleanup:", toError(error))
    throw error
  }
}

export async function cleanupByTimeRange(hoursAgo = 24) {
  try {
    logger.info(`Cleaning up test data older than ${hoursAgo} hours...`)

    const cutoffTime = new Date(Date.now() - hoursAgo * 60 * 60 * 1000)

    // Clean up old heartbeats
    const heartbeatsResult = await query("DELETE FROM heartbeats WHERE timestamp < $1 AND agent_name LIKE '%Test%'", [
      cutoffTime,
    ])

    const activityResult = await query(
      "DELETE FROM audit_logs WHERE created_at < $1 AND user_id = 1 AND log_type = 'application'",
      [cutoffTime],
    )

    const results = {
      heartbeats: heartbeatsResult.rowCount || 0,
      activityLogs: activityResult.rowCount || 0,
    }

    logger.info("Time-based cleanup completed", { results, cutoffTime })
    return { success: true, message: "Time-based cleanup completed", results }
  } catch (error) {
    logger.error("Error during time-based cleanup:", toError(error))
    throw error
  }
}

export async function verifyCleanup() {
  try {
    logger.info("Verifying cleanup completion...")

    const checks = [
      {
        name: "Test Clients",
        query:
          "SELECT COUNT(*) FROM clients WHERE client_name LIKE '%Test%' OR client_name IN ('Acme Corporation', 'TechStart Inc')",
      },
      {
        name: "Test Agents",
        query: "SELECT COUNT(*) FROM agents WHERE agent_name LIKE '%Server%' OR agent_name LIKE '%Test%'",
      },
      { name: "Test Jobs", query: "SELECT COUNT(*) FROM jobs WHERE job_name IN ('Database Backup', 'System Update')" },
      {
        name: "Test Schedules",
        query:
          "SELECT COUNT(*) FROM schedules WHERE schedule_name LIKE '%Test%' OR schedule_name IN ('Daily Backup', 'Weekly Cleanup')",
      },
      {
        name: "Test Notifications",
        query:
          "SELECT COUNT(*) FROM notification_channels WHERE channel_name LIKE '%Test%' OR channel_name IN ('Slack Alerts', 'Email Notifications')",
      },
      { name: "Test Heartbeats", query: "SELECT COUNT(*) FROM heartbeats WHERE agent_name LIKE '%Server%'" },
      {
        name: "Test Activity Logs",
        query: "SELECT COUNT(*) FROM audit_logs WHERE user_id = 1 AND log_type = 'application'",
      },
    ]

    const results: Record<string, number> = {}
    let totalRemaining = 0

    for (const check of checks) {
      const result = await query(check.query)
      const count = Number.parseInt(result.rows[0].count)
      results[check.name] = count
      totalRemaining += count
    }

    const isClean = totalRemaining === 0

    logger.info("Cleanup verification completed", { results, isClean, totalRemaining })
    return {
      success: true,
      isClean,
      totalRemaining,
      results,
      message: isClean ? "All test data cleaned up successfully" : `${totalRemaining} test records still remain`,
    }
  } catch (error) {
    logger.error("Error during cleanup verification:", toError(error))
    throw error
  }
}
