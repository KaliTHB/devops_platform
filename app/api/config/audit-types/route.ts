import { type NextRequest, NextResponse } from "next/server"

let query: any
let ValidationError: any

try {
  const postgres = require("@/lib/postgres")
  query = postgres.query
  ValidationError = postgres.ValidationError
} catch (error) {
  console.log("[v0] Postgres import failed, treating as v0 environment")
}

//  Define proper types for the response data
interface LogType {
  value: string
  label: string
}

export async function GET(request: NextRequest) {
  console.log("[v0] Audit types config API called")

  try {
    if (!query) {
      console.log("[v0] Using v0 environment fallback for audit types")
      return NextResponse.json({
        resourceTypes: [
          "Authentication",
          "Job Management",
          "Agent Management",
          "User Management",
          "System Settings",
          "Client Management",
          "Request Management",
          "Notification Management",
        ],
        logTypes: [
          { value: "security", label: "Security Monitoring" },
          { value: "compliance", label: "Compliance Monitoring" },
          { value: "application", label: "Application Monitoring" },
          { value: "performance", label: "Performance Monitoring" },
          { value: "system", label: "System Logging" },
        ],
      })
    }

    const configQuery = `
      SELECT config_key, config_value 
      FROM app_config 
      WHERE config_key IN ('available_resourcetypes', 'available_logtypes') 
      AND is_active = true
    `

    const result = await query(configQuery)

    //  Explicitly type the variables to fix TypeScript error
    let resourceTypes: string[] = []
    let logTypes: LogType[] = []

    result.forEach((row: any) => {
      if (row.config_key === "available_resourcetypes") {
        resourceTypes = JSON.parse(row.config_value) as string[]
      } else if (row.config_key === "available_logtypes") {
        logTypes = JSON.parse(row.config_value) as LogType[]
      }
    })

    //  Provide defaults with proper typing
    if (resourceTypes.length === 0) {
      resourceTypes = [
        "Authentication", 
        "Job Management", 
        "Agent Management", 
        "User Management", 
        "System Settings"
      ]
    }

    if (logTypes.length === 0) {
      logTypes = [
        { value: "security", label: "Security Monitoring" },
        { value: "compliance", label: "Compliance Monitoring" },
        { value: "application", label: "Application Monitoring" },
        { value: "performance", label: "Performance Monitoring" },
        { value: "system", label: "System Logging" },
      ]
    }

    console.log("[v0] Audit types retrieved successfully")
    return NextResponse.json({ resourceTypes, logTypes })
  } catch (error) {
    console.error("[v0] Error fetching audit types:", error)
    return NextResponse.json({ error: "Failed to fetch audit types" }, { status: 500 })
  }
}