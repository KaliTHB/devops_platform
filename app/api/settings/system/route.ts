import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/postgres"

export async function GET(request: NextRequest) {
  try {
    console.log("[v0] Fetching system configuration...")

    const result = await query(`
      SELECT config_key, config_value 
      FROM app_config 
      WHERE config_key LIKE 'system_%'
    `)

    // Convert to config object
    const config = result.rows.reduce((acc: any, row: any) => {
      const key = row.config_key.replace("system_", "")
      let value = row.config_value

      // Parse boolean and number values
      if (value === "true") value = true
      else if (value === "false") value = false
      else if (!isNaN(value)) value = Number.parseInt(value)

      acc[key] = value
      return acc
    }, {})

    // Set defaults if not found
    const defaultConfig = {
      log_retention_days: 90,
      max_log_entries: 100000,
      enable_auto_cleanup: true,
      default_log_level: "info",
      enable_performance_monitoring: true,
      enable_system_logging: true,
      agent_heartbeat_interval: 15,
      ...config,
    }

    console.log("[v0] System configuration loaded:", defaultConfig)
    return NextResponse.json({ config: defaultConfig })
  } catch (error) {
    console.error("[v0] Error fetching system config:", error)
    return NextResponse.json({ error: "Failed to fetch system configuration" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const { config } = await request.json()
    console.log("[v0] Saving system configuration:", config)

    // Save each config value
    for (const [key, value] of Object.entries(config)) {
      await query(`
        INSERT INTO app_config (config_key, config_value, updated_at)
        VALUES (${`system_${key}`}, ${String(value)}, NOW())
        ON CONFLICT (config_key) 
        DO UPDATE SET config_value = ${String(value)}, updated_at = NOW()
      `)
    }

    console.log("[v0] System configuration saved successfully")
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("[v0] Error saving system config:", error)
    return NextResponse.json({ error: "Failed to save system configuration" }, { status: 500 })
  }
}
