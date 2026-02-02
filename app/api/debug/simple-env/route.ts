import { NextResponse } from "next/server"

export async function GET() {
  const simpleTest = {
    timestamp: new Date().toISOString(),
    message: "Simple environment variable test",

    // Most basic access possible
    basicTest: {
      NODE_ENV: process.env.NODE_ENV || "NOT_FOUND",
      POSTGRES_HOST: process.env.POSTGRES_HOST || "NOT_FOUND",
      POSTGRES_USER: process.env.POSTGRES_USER || "NOT_FOUND",
      POSTGRES_PASSWORD: process.env.POSTGRES_PASSWORD ? "FOUND" : "NOT_FOUND",
      POSTGRES_DATABASE: process.env.POSTGRES_DATABASE || "NOT_FOUND",
      DATABASE_URL: process.env.DATABASE_URL ? "FOUND" : "NOT_FOUND",
    },

    // Count of all environment variables
    totalVars: Object.keys(process.env).length,

    // First 10 environment variable names (for debugging)
    firstTenVars: Object.keys(process.env).slice(0, 10),

    // Any variables containing 'POSTGRES'
    postgresVars: Object.keys(process.env).filter((key) => key.includes("POSTGRES")),

    // Any variables containing 'DATABASE'
    databaseVars: Object.keys(process.env).filter((key) => key.includes("DATABASE")),
  }

  return NextResponse.json(simpleTest)
}
