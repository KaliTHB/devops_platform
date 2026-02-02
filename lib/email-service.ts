import { query } from "@/lib/postgres"
import { decrypt } from "@/lib/encryption"
import { logger } from "@/lib/logger"
import { toError } from "./error-utils"

interface EmailTemplate {
  subject: string
  html: string
  text: string
}

interface JobNotificationData {
  jobName: string
  jobId: string
  status: "success" | "failed" | "started"
  agentName: string
  startTime: string
  endTime?: string
  errorMessage?: string
  logUrl?: string
}

interface EmailConfig {
  provider: string
  fromEmail: string
  fromName: string
  [key: string]: any
}

export class EmailService {
  static async getEmailConfig(): Promise<EmailConfig | null> {
    try {
      const result = await query(`
        SELECT config_key, config_value, is_encrypted 
        FROM app_config 
        WHERE config_key LIKE 'email_%'
        ORDER BY config_key
      `)

      if (result.rows.length === 0) {
        return null
      }

      const config: Record<string, any> = {}

      for (const row of result.rows) {
        let value = row.config_value

        // Decrypt sensitive values
        if (row.is_encrypted && value) {
          try {
            value = decrypt(value)
          } catch (error) {
            logger.error("Failed to decrypt email config", toError(error),{ key: row.config_key })
            continue
          }
        }

        // Remove 'email_' prefix from key
        const key = row.config_key.replace("email_", "")
        config[key] = value
      }

      return config as EmailConfig
    } catch (error) {
      logger.error("Failed to get email configuration", toError(error), { key: 'email_config' })
      return null
    }
  }

  static async sendJobNotification(notificationChannelId: string, jobData: JobNotificationData) {
    try {
      // Get email configuration from database
      const emailConfig = await this.getEmailConfig()

      if (!emailConfig || emailConfig.provider === "none") {
        throw new Error("Email is not configured")
      }

      // Get notification channel details
      const channel = await this.getNotificationChannel(notificationChannelId)

      if (!channel || channel.type !== "email") {
        throw new Error("Invalid email notification channel")
      }

      // Generate email template based on job status
      const template = this.generateJobNotificationTemplate(jobData)

      // Send email using configured provider
      const response = await fetch("/api/email/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          to: channel.configuration.email,
          subject: template.subject,
          html: template.html,
          text: template.text,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to send email notification")
      }

      return await response.json()
    } catch (error) {
      logger.error("Email notification failed", toError(error),{ jobData })
      throw error
    }
  }

  private static async getNotificationChannel(channelId: string) {
    try {
      const result = await query("SELECT * FROM notification_channels WHERE id = $1 AND is_active = true", [channelId])

      if (result.rows.length === 0) {
        return null
      }

      return {
        id: result.rows[0].id,
        type: result.rows[0].type,
        configuration: result.rows[0].configuration,
      }
    } catch (error) {
      logger.error("Failed to get notification channel", toError(error),{ channelId  })
      return null
    }
  }

  private static generateJobNotificationTemplate(jobData: JobNotificationData): EmailTemplate {
    const statusColor = jobData.status === "success" ? "#10B981" : jobData.status === "failed" ? "#EF4444" : "#3B82F6"

    const statusText =
      jobData.status === "success" ? "Completed Successfully" : jobData.status === "failed" ? "Failed" : "Started"

    const subject = `Job ${statusText}: ${jobData.jobName}`

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background-color: ${statusColor}; color: white; padding: 20px; text-align: center;">
          <h1 style="margin: 0;">Job ${statusText}</h1>
        </div>
        
        <div style="padding: 20px; background-color: #f9f9f9;">
          <h2 style="color: #333; margin-top: 0;">${jobData.jobName}</h2>
          
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">Job ID:</td>
              <td style="padding: 8px; border-bottom: 1px solid #ddd;">${jobData.jobId}</td>
            </tr>
            <tr>
              <td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">Agent:</td>
              <td style="padding: 8px; border-bottom: 1px solid #ddd;">${jobData.agentName}</td>
            </tr>
            <tr>
              <td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">Status:</td>
              <td style="padding: 8px; border-bottom: 1px solid #ddd;">
                <span style="color: ${statusColor}; font-weight: bold;">${statusText}</span>
              </td>
            </tr>
            <tr>
              <td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">Start Time:</td>
              <td style="padding: 8px; border-bottom: 1px solid #ddd;">${jobData.startTime}</td>
            </tr>
            ${
              jobData.endTime
                ? `
            <tr>
              <td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">End Time:</td>
              <td style="padding: 8px; border-bottom: 1px solid #ddd;">${jobData.endTime}</td>
            </tr>
            `
                : ""
            }
            ${
              jobData.errorMessage
                ? `
            <tr>
              <td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">Error:</td>
              <td style="padding: 8px; border-bottom: 1px solid #ddd; color: #EF4444;">${jobData.errorMessage}</td>
            </tr>
            `
                : ""
            }
          </table>
          
          ${
            jobData.logUrl
              ? `
          <div style="margin-top: 20px; text-align: center;">
            <a href="${jobData.logUrl}" style="background-color: #3B82F6; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">View Logs</a>
          </div>
          `
              : ""
          }
        </div>
        
        <div style="padding: 20px; text-align: center; color: #666; font-size: 12px;">
          <p>This is an automated notification from the DevOps Platform.</p>
        </div>
      </div>
    `

    const text = `
Job ${statusText}: ${jobData.jobName}

Job Details:
- Job ID: ${jobData.jobId}
- Agent: ${jobData.agentName}
- Status: ${statusText}
- Start Time: ${jobData.startTime}
${jobData.endTime ? `- End Time: ${jobData.endTime}` : ""}
${jobData.errorMessage ? `- Error: ${jobData.errorMessage}` : ""}
${jobData.logUrl ? `- View Logs: ${jobData.logUrl}` : ""}

This is an automated notification from the DevOps Platform.
    `

    return { subject, html, text }
  }
}
