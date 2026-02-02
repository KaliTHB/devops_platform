import { type NextRequest, NextResponse } from "next/server"

export const dynamic = "force-dynamic"

// v0 environment detection
const isV0Environment = () => {
  try {
    require("@/lib/postgres")
    return false
  } catch {
    return true
  }
}

export async function GET(request: NextRequest) {
  try {
    console.log("[v0] App configs API called")

    if (isV0Environment()) {
      console.log("[v0] Using v0 fallback for app configs")
      // Mock app config data for v0 environment
      const mockConfigs = [
        {
          key: "app_name",
          value: "SSH Tunnel Management Platform",
          description: "Application name displayed in the UI",
        },
        {
          key: "app_description",
          value: "DevOps platform for managing SSH tunnels and automation",
          description: "Application description",
        },
        { key: "timezone", value: "UTC", description: "Default timezone for the application" },
        { key: "email_provider", value: "smtp", description: "Email provider configuration" },
        { key: "email_host", value: "smtp.example.com", description: "SMTP server hostname" },
        { key: "email_port", value: "587", description: "SMTP server port" },
        { key: "email_username", value: "admin@example.com", description: "SMTP username" },
        { key: "email_password", value: "••••••••", description: "SMTP password (masked)" },
        { key: "database_url", value: "••••••••", description: "Database connection URL (masked)" },
        { key: "jwt_secret", value: "••••••••", description: "JWT signing secret (masked)" },
        { key: "api_key", value: "••••••••", description: "API access key (masked)" },
        { key: "max_users_per_client", value: "50", description: "Maximum users allowed per client" },
        { key: "session_timeout", value: "30", description: "Session timeout in minutes" },
        { key: "maintenance_mode", value: "false", description: "Maintenance mode status" },
        { key: "registration_enabled", value: "true", description: "User registration enabled" },
      ]

      return NextResponse.json({
        success: true,
        configs: mockConfigs,
        message: "App configurations retrieved (v0 environment)",
      })
    }

    // Production environment - fetch from database
    const { query } = await import("@/lib/postgres")

    const result = await query(`
      SELECT key, value, description, created_at, updated_at
      FROM app_config 
      ORDER BY key ASC
    `)

    // Mask sensitive values
    const maskedConfigs = result.rows.map((config: any) => ({
      ...config,
      value: shouldMaskValue(config.key) ? maskValue(config.value) : config.value,
    }))

    return NextResponse.json({
      success: true,
      configs: maskedConfigs,
      message: "App configurations retrieved successfully",
    })
  } catch (error) {
    console.error("[v0] Failed to fetch app configs:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch app configurations",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}

// Helper function to determine if a value should be masked
function shouldMaskValue(key: string): boolean {
  const sensitiveKeys = [
    "password",
    "secret",
    "key",
    "token",
    "auth",
    "credential",
    "database_url",
    "connection_string",
    "private_key",
    "api_key",
    "jwt_secret",
    "encryption_key",
    "oauth_secret",
    "webhook_secret",
  ]

  const lowerKey = key.toLowerCase()
  return sensitiveKeys.some((sensitiveKey) => lowerKey.includes(sensitiveKey))
}

// Helper function to mask sensitive values
function maskValue(value: string): string {
  if (!value || typeof value !== "string") return "••••••••"
  if (value.length <= 8) return "••••••••"

  // Show first 2 and last 2 characters for longer values
  return value.substring(0, 2) + "••••••••" + value.substring(value.length - 2)
}
