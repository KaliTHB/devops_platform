import { query } from "@/lib/postgres"
import { logger } from "@/lib/logger"
import { toError } from "@/lib/error-utils"

export async function insertTestData() {
  try {
    logger.info("Starting test data insertion...")

    // Insert test clients
    const clientsData = [
      {
        client_name: "Acme Corporation",
        description: "Large enterprise client",
        contact_email: "admin@acme.com",
        status: "active",
      },
      {
        client_name: "TechStart Inc",
        description: "Growing startup",
        contact_email: "contact@techstart.com",
        status: "active",
      },
      {
        client_name: "Global Systems",
        description: "International corporation",
        contact_email: "support@globalsys.com",
        status: "active",
      },
      {
        client_name: "Local Business",
        description: "Small local business",
        contact_email: "info@localbiz.com",
        status: "inactive",
      },
      {
        client_name: "Enterprise Solutions",
        description: "B2B service provider",
        contact_email: "hello@enterprise.com",
        status: "active",
      },
    ]

    const insertedClients = []
    for (const client of clientsData) {
      const result = await query(
        "INSERT INTO clients (client_name, description, contact_email, status) VALUES ($1, $2, $3, $4) RETURNING *",
        [client.client_name, client.description, client.contact_email, client.status],
      )
      insertedClients.push(result.rows[0])
    }

    // Insert test agents
    const agentsData = [
      {
        agent_name: "Production Server 1",
        client_id: insertedClients[0].id,
        environment: "production",
        status: "online",
        ssh_host: "prod1.acme.com",
        ssh_port: 22,
        ssh_username: "deploy",
      },
      {
        agent_name: "Staging Server",
        client_id: insertedClients[0].id,
        environment: "staging",
        status: "online",
        ssh_host: "staging.acme.com",
        ssh_port: 22,
        ssh_username: "deploy",
      },
      {
        agent_name: "Development Server",
        client_id: insertedClients[1].id,
        environment: "development",
        status: "offline",
        ssh_host: "dev.techstart.com",
        ssh_port: 22,
        ssh_username: "developer",
      },
      {
        agent_name: "Test Environment",
        client_id: insertedClients[1].id,
        environment: "testing",
        status: "online",
        ssh_host: "test.techstart.com",
        ssh_port: 22,
        ssh_username: "tester",
      },
      {
        agent_name: "Load Balancer",
        client_id: insertedClients[2].id,
        environment: "production",
        status: "online",
        ssh_host: "lb.globalsys.com",
        ssh_port: 22,
        ssh_username: "admin",
      },
      {
        agent_name: "Database Server",
        client_id: insertedClients[2].id,
        environment: "production",
        status: "maintenance",
        ssh_host: "db.globalsys.com",
        ssh_port: 22,
        ssh_username: "dbadmin",
      },
      {
        agent_name: "Web Server 1",
        client_id: insertedClients[3].id,
        environment: "production",
        status: "offline",
        ssh_host: "web1.localbiz.com",
        ssh_port: 22,
        ssh_username: "webmaster",
      },
      {
        agent_name: "Web Server 2",
        client_id: insertedClients[3].id,
        environment: "production",
        status: "online",
        ssh_host: "web2.localbiz.com",
        ssh_port: 22,
        ssh_username: "webmaster",
      },
      {
        agent_name: "API Server",
        client_id: insertedClients[4].id,
        environment: "production",
        status: "online",
        ssh_host: "api.enterprise.com",
        ssh_port: 22,
        ssh_username: "apiuser",
      },
      {
        agent_name: "Backup Server",
        client_id: insertedClients[4].id,
        environment: "production",
        status: "online",
        ssh_host: "backup.enterprise.com",
        ssh_port: 22,
        ssh_username: "backup",
      },
    ]

    const insertedAgents = []
    for (const agent of agentsData) {
      const result = await query(
        "INSERT INTO agents (agent_name, client_id, environment, status, ssh_host, ssh_port, ssh_username, agent_parameters) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *",
        [
          agent.agent_name,
          agent.client_id,
          agent.environment,
          agent.status,
          agent.ssh_host,
          agent.ssh_port,
          agent.ssh_username,
          JSON.stringify({}),
        ],
      )
      insertedAgents.push(result.rows[0])
    }

    // Insert test jobs
    const jobsData = [
      {
        job_name: "Database Backup",
        agent_id: insertedAgents[0].agent_id,
        job_type: "backup",
        command: "pg_dump -h localhost -U postgres mydb > backup.sql",
        schedule: "0 2 * * *",
        status: "active",
      },
      {
        job_name: "Log Cleanup",
        agent_id: insertedAgents[0].agent_id,
        job_type: "maintenance",
        command: 'find /var/log -name "*.log" -mtime +7 -delete',
        schedule: "0 3 * * 0",
        status: "active",
      },
      {
        job_name: "System Update",
        agent_id: insertedAgents[1].agent_id,
        job_type: "update",
        command: "apt update && apt upgrade -y",
        schedule: "0 4 * * 1",
        status: "active",
      },
      {
        job_name: "Deploy Application",
        agent_id: insertedAgents[1].agent_id,
        job_type: "deployment",
        command: "cd /app && git pull && npm install && pm2 restart all",
        schedule: null,
        status: "active",
      },
      {
        job_name: "Health Check",
        agent_id: insertedAgents[2].agent_id,
        job_type: "monitoring",
        command: "curl -f http://localhost:3000/health || exit 1",
        schedule: "*/5 * * * *",
        status: "paused",
      },
      {
        job_name: "Certificate Renewal",
        agent_id: insertedAgents[4].agent_id,
        job_type: "security",
        command: "certbot renew --quiet",
        schedule: "0 12 * * *",
        status: "active",
      },
      {
        job_name: "Data Sync",
        agent_id: insertedAgents[5].agent_id,
        job_type: "sync",
        command: "rsync -av /data/ backup@backup.server:/backups/",
        schedule: "0 1 * * *",
        status: "active",
      },
      {
        job_name: "Performance Test",
        agent_id: insertedAgents[3].agent_id,
        job_type: "testing",
        command: "ab -n 1000 -c 10 http://localhost/",
        schedule: null,
        status: "inactive",
      },
      {
        job_name: "Cache Clear",
        agent_id: insertedAgents[8].agent_id,
        job_type: "maintenance",
        command: "redis-cli FLUSHALL",
        schedule: "0 6 * * *",
        status: "active",
      },
      {
        job_name: "Backup Verification",
        agent_id: insertedAgents[9].agent_id,
        job_type: "verification",
        command: "tar -tzf /backups/latest.tar.gz > /dev/null",
        schedule: "0 8 * * *",
        status: "active",
      },
    ]

    const insertedJobs = []
    for (const job of jobsData) {
      const result = await query(
        "INSERT INTO jobs (job_name, agent_id, job_type, command, schedule, status) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *",
        [job.job_name, job.agent_id, job.job_type, job.command, job.schedule, job.status],
      )
      insertedJobs.push(result.rows[0])
    }

    // Insert test schedules
    const schedulesData = [
      {
        job_id: insertedJobs[0].id,
        schedule_name: "Daily Backup",
        cron_expression: "0 2 * * *",
        is_active: true,
        next_run: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
      {
        job_id: insertedJobs[1].id,
        schedule_name: "Weekly Cleanup",
        cron_expression: "0 3 * * 0",
        is_active: true,
        next_run: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
      {
        job_id: insertedJobs[2].id,
        schedule_name: "Monday Updates",
        cron_expression: "0 4 * * 1",
        is_active: true,
        next_run: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
      {
        job_id: insertedJobs[4].id,
        schedule_name: "Health Monitoring",
        cron_expression: "*/5 * * * *",
        is_active: false,
        next_run: new Date(Date.now() + 5 * 60 * 1000),
      },
      {
        job_id: insertedJobs[5].id,
        schedule_name: "SSL Renewal",
        cron_expression: "0 12 * * *",
        is_active: true,
        next_run: new Date(Date.now() + 12 * 60 * 60 * 1000),
      },
    ]

    for (const schedule of schedulesData) {
      await query(
        "INSERT INTO schedules (job_id, schedule_name, cron_expression, is_active, next_run) VALUES ($1, $2, $3, $4, $5)",
        [schedule.job_id, schedule.schedule_name, schedule.cron_expression, schedule.is_active, schedule.next_run],
      )
    }

    // Insert test notification channels
    const notificationChannelsData = [
      {
        channel_name: "Slack Alerts",
        channel_type: "slack",
        configuration: JSON.stringify({ webhook_url: "https://hooks.slack.com/test", channel: "#alerts" }),
        is_active: true,
      },
      {
        channel_name: "Email Notifications",
        channel_type: "email",
        configuration: JSON.stringify({ email: "admin@acme.com" }),
        is_active: true,
      },
      {
        channel_name: "Discord Bot",
        channel_type: "discord",
        configuration: JSON.stringify({ webhook_url: "https://discord.com/api/webhooks/test" }),
        is_active: false,
      },
      {
        channel_name: "Teams Channel",
        channel_type: "teams",
        configuration: JSON.stringify({ webhook_url: "https://outlook.office.com/webhook/test" }),
        is_active: true,
      },
      {
        channel_name: "SMS Alerts",
        channel_type: "sms",
        configuration: JSON.stringify({ phone: "+1234567890" }),
        is_active: false,
      },
    ]

    for (const channel of notificationChannelsData) {
      await query(
        "INSERT INTO notification_channels (channel_name, channel_type, configuration, is_active) VALUES ($1, $2, $3, $4)",
        [channel.channel_name, channel.channel_type, channel.configuration, channel.is_active],
      )
    }

    // Insert test heartbeats
    const heartbeatsData = []
    for (let i = 0; i < 10; i++) {
      const agent = insertedAgents[i % insertedAgents.length]
      const timestamp = new Date(Date.now() - Math.random() * 24 * 60 * 60 * 1000)
      heartbeatsData.push({
        agent_uuid: agent.agent_id,
        agent_name: agent.agent_name,
        status: Math.random() > 0.2 ? "healthy" : "unhealthy",
        cpu_usage: Math.floor(Math.random() * 100),
        memory_usage: Math.floor(Math.random() * 100),
        disk_usage: Math.floor(Math.random() * 100),
        timestamp,
      })
    }

    for (const heartbeat of heartbeatsData) {
      await query(
        "INSERT INTO heartbeats (agent_uuid, agent_name, status, cpu_usage, memory_usage, disk_usage, timestamp) VALUES ($1, $2, $3, $4, $5, $6, $7)",
        [
          heartbeat.agent_uuid,
          heartbeat.agent_name,
          heartbeat.status,
          heartbeat.cpu_usage,
          heartbeat.memory_usage,
          heartbeat.disk_usage,
          heartbeat.timestamp,
        ],
      )
    }

    const auditLogsData = [
      {
        user_id: 1,
        action: "agent_created",
        resource: "agent",
        agent_id: insertedAgents[0].agent_id,
        details: JSON.stringify({ agent_name: insertedAgents[0].agent_name }),
        log_type: "application",
      },
      {
        user_id: 1,
        action: "job_executed",
        resource: "job",
        job_id: insertedJobs[0].id,
        details: JSON.stringify({ job_name: insertedJobs[0].job_name, status: "success" }),
        log_type: "application",
      },
      {
        user_id: 1,
        action: "client_updated",
        resource: "client",
        details: JSON.stringify({ client_name: insertedClients[0].client_name }),
        log_type: "application",
      },
      {
        user_id: 1,
        action: "schedule_created",
        resource: "schedule",
        details: JSON.stringify({ schedule_name: "Daily Backup" }),
        log_type: "application",
      },
      {
        user_id: 1,
        action: "notification_sent",
        resource: "notification",
        details: JSON.stringify({ channel: "slack", message: "Job completed" }),
        log_type: "application",
      },
    ]

    for (const activity of auditLogsData) {
      await query(
        "INSERT INTO audit_logs (user_id, action, resource, agent_id, job_id, details, log_type) VALUES ($1, $2, $3, $4, $5, $6, $7)",
        [
          activity.user_id,
          activity.action,
          activity.resource,
          activity.agent_id,
          activity.job_id,
          activity.details,
          activity.log_type,
        ],
      )
    }

    logger.info("Test data insertion completed successfully")
    return { success: true, message: "Test data inserted successfully" }
  } catch (error) {
    logger.error("Error inserting test data:", toError(error))
    throw error
  }
}
