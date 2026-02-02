import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/postgres"
import { encrypt, decrypt } from "@/lib/encryption"
import { toError } from "@/lib/error-utils"
import {
  createRequestContext,
  withErrorHandler,
  ValidationError,
  DatabaseError,
  UnauthorizedError,
} from "@/lib/api-error-handler"
import { logger } from "@/lib/logger"
import { getSession } from "@/lib/session"
import { auditLogger } from "@/lib/audit-logger"
import { describe } from "node:test"

export const GET = withErrorHandler(async (request: NextRequest) => {
  const context = createRequestContext(request)

  logger.info("Fetching email configuration", context)

  const session = await getSession()
  if (!session.isLoggedIn || session.user?.role !== "ADMIN") {
    await auditLogger.log({
      action: "Unauthorized Email Config Access Attempt",
      resource: "SYSTEM_SETTINGS",
      userId: session.userId?.toString(),
      severity: "INFO",
      details: { userRole: session.user?.role },
      request
    })
    throw new UnauthorizedError("Admin access required for email configuration")
  }

  await auditLogger.log({
    action: "Email Configuration Accessed",
    resource: "SYSTEM_SETTINGS",
    userId: session.userId?.toString(),
    severity: "INFO",
    details: { adminUserId: session.userId },
    request
  })
  const result = await query(`
    SELECT config_key, config_value, is_encrypted 
    FROM app_config 
    WHERE config_key LIKE 'email_%'
    ORDER BY config_key
  `).catch((error) => {
    logger.error("Failed to fetch email configuration from database", error, context)
    throw new DatabaseError("Failed to fetch email configuration", error)
  })

  const emailConfig: Record<string, any> = {}

  for (const row of result.rows) {
    let value = row.config_value

    if (row.is_encrypted && value) {
      try {
        value = decrypt(value)
      } catch (error) {
        logger.error("Failed to decrypt config value", toError(error), { ...context, key: row.config_key })
        value = ""
      }
    }

    const key = row.config_key.replace("email_", "")
    emailConfig[key] = value
  }

  logger.info("Email configuration retrieved successfully", { ...context, configKeys: Object.keys(emailConfig) })

  return NextResponse.json({ success: true, config: emailConfig })
})

export const POST = withErrorHandler(async (request: NextRequest) => {
  const context = createRequestContext(request)

  logger.info("Updating email configuration", context)

  const session = await getSession()
  if (!session.isLoggedIn || session.user?.role !== "ADMIN") {
    await auditLogger.log({
      action: "Unauthorized Email Config Update Attempt",
      resource: "SYSTEM_SETTINGS",
      userId: session.userId?.toString(),
      severity: "INFO",
      details: { userRole: session.user?.role },
      request
    })
    throw new UnauthorizedError("Admin access required for email configuration")
  }

  const body = await request.json().catch((error) => {
    logger.error("Invalid JSON in request body", error, context)
    throw new ValidationError("Invalid JSON in request body")
  })

  const { provider, config } = body

  if (!provider || typeof provider !== "string") {
    throw new ValidationError("Provider is required and must be a string", "provider")
  }

  if (!config || typeof config !== "object") {
    throw new ValidationError("Config is required and must be an object", "config")
  }

  const validProviders = ["smtp", "gmail", "outlook"]
  if (!validProviders.includes(provider)) {
    throw new ValidationError(`Provider must be one of: ${validProviders.join(", ")}`, "provider")
  }

  if (provider === "smtp") {
    if (!config.host || !config.username || !config.password) {
      throw new ValidationError("SMTP configuration requires host, username, and password", "config")
    }
  } else if (provider === "gmail" || provider === "outlook") {
    if (!config.clientId || !config.clientSecret || !config.refreshToken) {
      throw new ValidationError(`${provider} configuration requires clientId, clientSecret, and refreshToken`, "config")
    }
  }

  try {
    await query("DELETE FROM app_config WHERE config_key LIKE $1", ["email_%"]).catch((error) => {
      logger.error("Failed to clear existing email configuration", error, context)
      throw new DatabaseError("Failed to clear existing email configuration", error)
    })

    const configEntries = [
      { key: "email_provider", value: provider, encrypted: false },
      { key: "email_from_email", value: config.fromEmail || "", encrypted: false },
      { key: "email_from_name", value: config.fromName || "", encrypted: false },
    ]

    if (provider === "smtp") {
      configEntries.push(
        { key: "email_smtp_host", value: config.host || "", encrypted: false },
        { key: "email_smtp_port", value: config.port || "587", encrypted: false },
        { key: "email_smtp_username", value: config.username || "", encrypted: false },
        { key: "email_smtp_password", value: config.password || "", encrypted: true },
        { key: "email_smtp_secure", value: config.secure ? "true" : "false", encrypted: false },
      )
    } else if (provider === "gmail") {
      configEntries.push(
        { key: "email_gmail_client_id", value: config.clientId || "", encrypted: false },
        { key: "email_gmail_client_secret", value: config.clientSecret || "", encrypted: true },
        { key: "email_gmail_refresh_token", value: config.refreshToken || "", encrypted: true },
      )
    } else if (provider === "outlook") {
      configEntries.push(
        { key: "email_outlook_client_id", value: config.clientId || "", encrypted: false },
        { key: "email_outlook_client_secret", value: config.clientSecret || "", encrypted: true },
        { key: "email_outlook_refresh_token", value: config.refreshToken || "", encrypted: true },
      )
    }

    for (const entry of configEntries) {
      let value = entry.value

      if (entry.encrypted && value) {
        try {
          value = encrypt(value)
        } catch (error) {
          logger.error("Failed to encrypt config value", toError(error), { ...context, key: entry.key })
          throw new DatabaseError("Failed to encrypt sensitive configuration", toError(error))
        }
      }

      await query(
        `INSERT INTO app_config (config_key, config_value, is_encrypted, description, updated_at)
         VALUES ($1, $2, $3, $4, NOW())
         ON CONFLICT (config_key) 
         DO UPDATE SET 
           config_value = EXCLUDED.config_value,
           is_encrypted = EXCLUDED.is_encrypted,
           updated_at = NOW()`,
        [entry.key, value, entry.encrypted, `Email configuration for ${provider}`],
      ).catch((error) => {
        logger.error("Failed to save email configuration entry", error, { ...context, key: entry.key })
        throw new DatabaseError("Failed to save email configuration", error)
      })
    }

    // System configuration updated
    await auditLogger.log({
      action: "Email Configuration Updated",
      resource: "SYSTEM_SETTINGS",
      userId: session.userId,
      severity: "WARNING", // Config changes are important
      details: { 
        configSection:  Object.keys(config),
        provider: provider
      },
      request
    })

    logger.audit("email_config_updated", "settings", session.userId, { provider }, context)
    logger.info("Email configuration updated successfully", { ...context, provider })

    return NextResponse.json({ success: true, message: "Email configuration saved successfully" })
  } catch (error) {
    if (error instanceof ValidationError || error instanceof DatabaseError || error instanceof UnauthorizedError) {
      throw error
    }
    logger.error("Unexpected error during email configuration update", toError(error), context)
    throw new DatabaseError("Failed to save email configuration", toError(error))

  }
})

export const DELETE = withErrorHandler(async (request: NextRequest) => {
  const context = createRequestContext(request)

  logger.info("Clearing email configuration", context)

  const session = await getSession()
  if (!session.isLoggedIn || session.user?.role !== "ADMIN") {
    await auditLogger.log({
      action: "Email Configuration Cleared",
      resource: "SYSTEM_SETTINGS",
      userId: session.userId?.toString(),
      severity: "WARNING",
      details: { userid : session.userId ,userRole: session.user?.role,description : "Unauthorized Email Config Delete Attempt" },
      request
    })
    throw new UnauthorizedError("Admin access required for email configuration")
  }

  await query("DELETE FROM app_config WHERE config_key LIKE $1", ["email_%"]).catch((error) => {
    logger.error("Failed to clear email configuration", toError(error), context)
    throw new DatabaseError("Failed to clear email configuration", toError(error))
  })

  await auditLogger.log({
      action: "Email Configuration Cleared",
      resource: "SYSTEM_SETTINGS",
      userId: session.userId?.toString(),
      severity: "WARNING",
      details: { userid : session.userId ,userRole: session.user?.role },
      request
    })
  logger.audit("email_config_cleared", "settings", session.userId, {}, context)
  logger.info("Email configuration cleared successfully", context)

  return NextResponse.json({ success: true, message: "Email configuration cleared" })
})
