import { NextResponse } from "next/server"

// Dynamic route to prevent static generation
export const dynamic = "force-dynamic"

let query: any
try {
  query = require("@/lib/postgres").query
} catch (error) {
  console.log("[v0] Postgres Import Failed - Treating as v0 environment due to import failure")
  query = null
}

export async function GET() {
  try {
    // v0 environment fallback
    if (!query) {
      return NextResponse.json({
        name: "DevOps Orchestration Platform",
        shortName: "DevOps Platform",
        description: "Comprehensive DevOps management and automation platform",
        iconUrl: "/favicon.ico",
        logoUrl: "/logo.png",
        version: "1.0.0",
        author: "DevOps Team",
        supportEmail: "support@devops-platform.com",
      })
    }

    // Fetch app metadata from database
    const result = await query(`
      SELECT config_key, config_value 
      FROM app_config 
      WHERE config_key IN (
        'app_name', 'app_short_name', 'app_description', 
        'app_version', 'app_author', 'app_support_email',
        'app_icon_url', 'app_logo_url'
      )
    `)

    // Transform database results to config object
    const config = {
      name: "DevOps Orchestration Platform",
      shortName: "DevOps Platform",
      description: "Comprehensive DevOps management and automation platform",
      iconUrl: "/favicon.ico",
      logoUrl: "/logo.png",
      version: "1.0.0",
      author: "DevOps Team",
      supportEmail: "support@devops-platform.com",
    }

    result.rows.forEach((row: any) => {
      switch (row.config_key) {
        case "app_name":
          config.name = row.config_value
          break
        case "app_short_name":
          config.shortName = row.config_value
          break
        case "app_description":
          config.description = row.config_value
          break
        case "app_version":
          config.version = row.config_value
          break
        case "app_author":
          config.author = row.config_value
          break
        case "app_support_email":
          config.supportEmail = row.config_value
          break
        case "app_icon_url":
          config.iconUrl = row.config_value
          break
        case "app_logo_url":
          config.logoUrl = row.config_value
          break
      }
    })

    return NextResponse.json(config)
  } catch (error) {
    console.error("Failed to fetch app metadata:", error)

    // Return fallback config on error
    return NextResponse.json({
      name: "DevOps Orchestration Platform",
      shortName: "DevOps Platform",
      description: "Comprehensive DevOps management and automation platform",
      iconUrl: "/favicon.ico",
      logoUrl: "/logo.png",
      version: "1.0.0",
      author: "DevOps Team",
      supportEmail: "support@devops-platform.com",
    })
  }
}
