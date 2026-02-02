import { type NextRequest, NextResponse } from "next/server"
import { createRequestContext, logger } from "@/lib/logger"
import { handleApiError, ValidationError } from "@/lib/api-error-handler"
import nodemailer from "nodemailer"

export async function POST(request: NextRequest) {
  const context = createRequestContext(request)

  try {
    const body = await request.json()
    const { to, subject, html, text } = body

    if (!to || !subject || (!html && !text)) {
      throw new ValidationError("Missing required fields: to, subject, and content")
    }

    // Get email configuration from system settings
    const emailConfig = await getEmailConfiguration()

    if (!emailConfig || emailConfig.provider === "none") {
      throw new ValidationError("Email is not configured in system settings")
    }

    // Create transporter based on configuration
    const transporter = await createEmailTransporter(emailConfig)

    // Send email
    const result = await transporter.sendMail({
      from: `"${emailConfig.fromName}" <${emailConfig.fromEmail}>`,
      to,
      subject,
      html,
      text,
    })

    logger.info("Email sent successfully", {
      ...context,
      to,
      subject,
      messageId: result.messageId,
    })

    return NextResponse.json({
      success: true,
      messageId: result.messageId,
    })
  } catch (error) {
    return handleApiError(error, context)
  }
}

async function getEmailConfiguration() {
  // In a real app, this would fetch from database
  // For now, return mock configuration
  return {
    provider: "smtp",
    host: process.env.SMTP_HOST,
    port: Number.parseInt(process.env.SMTP_PORT || "587"),
    username: process.env.SMTP_USERNAME,
    password: process.env.SMTP_PASSWORD,
    fromEmail: process.env.SMTP_FROM_EMAIL,
    fromName: process.env.SMTP_FROM_NAME || "DevOps Platform",
    secure: process.env.SMTP_SECURE === "true",
  }
}

async function createEmailTransporter(config: any) {
  switch (config.provider) {
    case "gmail":
      return nodemailer.createTransport({
        service: "gmail",
        auth: {
          type: "OAuth2",
          user: config.fromEmail,
          clientId: config.clientId,
          clientSecret: config.clientSecret,
          refreshToken: config.refreshToken,
        },
      })

    case "outlook":
      return nodemailer.createTransport({
        service: "hotmail",
        auth: {
          type: "OAuth2",
          user: config.fromEmail,
          clientId: config.clientId,
          clientSecret: config.clientSecret,
          refreshToken: config.refreshToken,
        },
      })

    case "smtp":
    default:
      return nodemailer.createTransport({
        host: config.host,
        port: config.port,
        secure: config.secure,
        auth: {
          user: config.username,
          pass: config.password,
        },
      })
  }
}
