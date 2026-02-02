import { query } from "@/lib/postgres"
import { logger } from "@/lib/logger"
import { toError } from "@/lib/error-utils"

export async function cleanupTestData() {
  try {
    logger.info("Starting test data cleanup...")

    // Delete in reverse order of dependencies
    await query("DELETE FROM audit_logs WHERE user_id = 1 AND log_type = 'application'")
    await query(
      "DELETE FROM heartbeats WHERE agent_name LIKE '%Server%' OR agent_name LIKE '%Balancer%' OR agent_name LIKE '%API%' OR agent_name LIKE '%Backup%'",
    )
    await query(
      "DELETE FROM notification_channels WHERE channel_name IN ('Slack Alerts', 'Email Notifications', 'Discord Bot', 'Teams Channel', 'SMS Alerts')",
    )
    await query(
      "DELETE FROM schedules WHERE schedule_name IN ('Daily Backup', 'Weekly Cleanup', 'Monday Updates', 'Health Monitoring', 'SSL Renewal')",
    )
    await query(
      "DELETE FROM jobs WHERE job_name IN ('Database Backup', 'Log Cleanup', 'System Update', 'Deploy Application', 'Health Check', 'Certificate Renewal', 'Data Sync', 'Performance Test', 'Cache Clear', 'Backup Verification')",
    )
    await query(
      "DELETE FROM agents WHERE agent_name IN ('Production Server 1', 'Staging Server', 'Development Server', 'Test Environment', 'Load Balancer', 'Database Server', 'Web Server 1', 'Web Server 2', 'API Server', 'Backup Server')",
    )
    await query(
      "DELETE FROM clients WHERE client_name IN ('Acme Corporation', 'TechStart Inc', 'Global Systems', 'Local Business', 'Enterprise Solutions')",
    )

    logger.info("Test data cleanup completed successfully")
    return { success: true, message: "Test data cleaned up successfully" }
  } catch (error) {
    logger.error("Error cleaning up test data:", toError(error))
    throw error
  }
}
