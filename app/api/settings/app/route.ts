import { type NextRequest, NextResponse } from "next/server"
import { Pool } from "pg"
import { encrypt, decrypt } from "@/lib/encryption"
import { withErrorHandler } from "@/lib/api-error-handler"
import { logger } from "@/lib/logger"
import { toError } from "@/lib/error-utils"


const pool = new Pool({
  connectionString: process.env.POSTGRES_URL,
})

export const GET = withErrorHandler(async (request: NextRequest) => {
  const client = await pool.connect()

  try {
    logger.info("Fetching all application configurations")

    const result = await client.query(`
      SELECT config_key, config_value, is_encrypted, description 
      FROM app_config 
      ORDER BY config_key
    `)

    const configs: Record<string, any> = {}

    for (const row of result.rows) {
      let value = row.config_value

      // Decrypt sensitive values
      if (row.is_encrypted && value) {
        try {
          value = decrypt(value)
        } catch (error) {
          logger.error(`Failed to decrypt config ${row.config_key}:`, toError(error))
          continue
        }
      }

      // Parse JSON values
      try {
        value = JSON.parse(value)
      } catch {
        // Keep as string if not valid JSON
      }

      configs[row.config_key] = value
    }

    logger.info(`Retrieved ${result.rows.length} configuration settings`)

    return NextResponse.json({
      success: true,
      configs,
    })
  } catch (error) {
    logger.error("Failed to fetch app configurations:", toError(error))
    throw error
  } finally {
    client.release()
  }
})

export const POST = withErrorHandler(async (request: NextRequest) => {
  const client = await pool.connect()

  try {
    const { configs } = await request.json()

    if (!configs || typeof configs !== "object") {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid configuration data",
        },
        { status: 400 },
      )
    }

    logger.info("Updating application configurations", { configCount: Object.keys(configs).length })

    await client.query("BEGIN")

    for (const [key, value] of Object.entries(configs)) {
      const isEncrypted = shouldEncrypt(key)
      let configValue = JSON.stringify(value)

      // Encrypt sensitive values
      if (isEncrypted) {
        configValue = encrypt(configValue)
      }

      await client.query(
        `
        INSERT INTO app_config (config_key, config_value, is_encrypted, description, updated_at)
        VALUES ($1, $2, $3, $4, NOW())
        ON CONFLICT (config_key) 
        DO UPDATE SET 
          config_value = EXCLUDED.config_value,
          is_encrypted = EXCLUDED.is_encrypted,
          updated_at = NOW()
      `,
        [key, configValue, isEncrypted, getConfigDescription(key)],
      )
    }

    await client.query("COMMIT")

    logger.info("Successfully updated application configurations")

    return NextResponse.json({
      success: true,
      message: "Configuration updated successfully",
    })
  } catch (error) {
    await client.query("ROLLBACK")
    logger.error("Failed to update app configurations:", toError(error))
    throw error
  } finally {
    client.release()
  }
})

function shouldEncrypt(key: string): boolean {
  const sensitiveKeys = [
    "email_password",
    "email_client_secret",
    "email_refresh_token",
    "smtp_password",
    "oauth_client_secret",
    "api_keys",
    "webhook_secrets",
  ]

  return sensitiveKeys.some((sensitiveKey) => key.toLowerCase().includes(sensitiveKey))
}

function getConfigDescription(key: string): string {
  const descriptions: Record<string, string> = {
    app_name: "Application name displayed in the interface",
    app_description: "Application description for branding",
    timezone: "Default timezone for the application",
    maintenance_mode: "Enable/disable maintenance mode",
    max_login_attempts: "Maximum failed login attempts before lockout",
    session_timeout: "Session timeout in minutes",
    email_provider: "Email service provider configuration",
    email_from_email: "Default sender email address",
    security_enforce_https: "Enforce HTTPS connections",
    security_password_min_length: "Minimum password length requirement",
    notifications_enable_email: "Enable email notifications",
    notifications_digest_frequency: "Notification digest frequency",
  }

  return descriptions[key] || `Configuration setting: ${key}`
}
