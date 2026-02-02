import { NextResponse } from "next/server"

export async function GET() {
  try {
    // Test the exact same logic as env-check endpoint
    const requiredVars = ["DATABASE_URL", "POSTGRES_HOST", "POSTGRES_USER", "POSTGRES_PASSWORD", "POSTGRES_DATABASE"]

    const envStatus: Record<string, any> = {}
    const missing: string[] = []
    const present: string[] = []

    console.log("=== ENV-CHECK DEBUG ===")
    console.log("process.env keys count:", Object.keys(process.env).length)

    for (const varName of requiredVars) {
      const value = process.env[varName]
      const exists = !!value && value.trim() !== ""

      console.log(`${varName}: exists=${exists}, value=${value ? "[PRESENT]" : "[MISSING]"}`)

      envStatus[varName] = {
        present: exists,
        value: exists ? (varName.includes("PASSWORD") ? "[MASKED]" : value) : null,
      }

      if (exists) {
        present.push(varName)
      } else {
        missing.push(varName)
      }
    }

    const canProceed = missing.length === 0

    console.log("Missing vars:", missing)
    console.log("Present vars:", present)
    console.log("Can proceed:", canProceed)

    return NextResponse.json({
      success: true,
      canProceed,
      environmentVariables: envStatus,
      missingRequired: missing,
      presentRequired: present,
      debug: {
        totalEnvVars: Object.keys(process.env).length,
        nodeEnv: process.env.NODE_ENV,
        timestamp: new Date().toISOString(),
      },
    })
  } catch (error) {
    console.error("Env check error:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
        canProceed: false,
      },
      { status: 500 },
    )
  }
}
