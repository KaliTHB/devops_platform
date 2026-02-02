import { type NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  try {
    const isBuildTime = process.env.NODE_ENV === "production" && Object.keys(process.env).length < 50

    const requiredEnvVars = [
      { name: "DATABASE_URL", description: "Complete PostgreSQL connection string", required: false },
      { name: "POSTGRES_HOST", description: "PostgreSQL server hostname", required: true },
      { name: "POSTGRES_PORT", description: "PostgreSQL server port", required: false },
      { name: "POSTGRES_USER", description: "PostgreSQL username", required: true },
      { name: "POSTGRES_PASSWORD", description: "PostgreSQL password", required: true },
      { name: "POSTGRES_DATABASE", description: "PostgreSQL database name", required: true },
    ]

    if (isBuildTime) {
      console.log("Build-time detected, skipping environment variable validation")
      const buildTimeVars = requiredEnvVars.map((envVar) => ({
        name: envVar.name,
        value: "[BUILD_TIME_SKIP]",
        present: true, // Pretend they're present during build
        required: envVar.required,
        description: envVar.description,
      }))

      return NextResponse.json({
        success: true,
        environmentVariables: buildTimeVars,
        canProceed: true, // Allow build to proceed
        missingRequired: [],
        buildTime: true,
        timestamp: new Date().toISOString(),
      })
    }

    console.log(`Runtime detected, checking environment variables. Total env keys: ${Object.keys(process.env).length}`)

    const environmentVariables = requiredEnvVars.map((envVar) => {
      const value = process.env[envVar.name]
      const present = Boolean(value)

      console.log(`${envVar.name}: exists=${present}, value=${present ? "[PRESENT]" : "[MISSING]"}`)

      return {
        name: envVar.name,
        value: value || null,
        present,
        required: envVar.required,
        description: envVar.description,
      }
    })

    const missingRequired = environmentVariables.filter((env) => env.required && !env.present)
    const hasConnectionString = environmentVariables.find((env) => env.name === "DATABASE_URL")?.present

    console.log(`Missing required vars: ${missingRequired.map((v) => v.name)}`)

    return NextResponse.json({
      success: true,
      environmentVariables,
      canProceed: missingRequired.length === 0 || hasConnectionString,
      missingRequired: missingRequired.map((env) => env.name),
      buildTime: false,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error("Environment check error:", error)
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
      environmentVariables: [],
      canProceed: false,
      missingRequired: [],
      buildTime: false,
      timestamp: new Date().toISOString(),
    })
  }
}
