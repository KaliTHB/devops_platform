import { type NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  // Simple, direct environment variable access test
  const timestamp = new Date().toISOString()

  const debugInfo = {
    timestamp,
    requestInfo: {
      url: request.url,
      method: request.method,
      headers: Object.fromEntries(request.headers.entries()),
    },
    processInfo: {
      nodeVersion: process.version,
      platform: process.platform,
      pid: process.pid,
      uptime: process.uptime(),
      cwd: process.cwd(),
      argv: process.argv,
    },
    environmentAccess: {
      // Direct access test
      directAccess: {
        NODE_ENV: process.env.NODE_ENV,
        POSTGRES_HOST: process.env.POSTGRES_HOST,
        POSTGRES_USER: process.env.POSTGRES_USER,
        POSTGRES_PASSWORD: process.env.POSTGRES_PASSWORD ? "[MASKED]" : undefined,
        POSTGRES_DATABASE: process.env.POSTGRES_DATABASE,
        DATABASE_URL: process.env.DATABASE_URL ? "[MASKED]" : undefined,
      },

      // Object methods test
      objectMethods: {
        hasOwnProperty_POSTGRES_HOST: process.env.hasOwnProperty("POSTGRES_HOST"),
        in_operator_POSTGRES_HOST: "POSTGRES_HOST" in process.env,
        Object_keys_includes: Object.keys(process.env).includes("POSTGRES_HOST"),
        Object_hasOwn: Object.hasOwn ? Object.hasOwn(process.env, "POSTGRES_HOST") : "Not available",
      },

      // All environment variables (first 50 for debugging)
      allEnvVars: Object.keys(process.env)
        .sort()
        .slice(0, 50)
        .reduce(
          (acc, key) => {
            const value = process.env[key]
            acc[key] = value ? `[${value.length} chars] ${value.substring(0, 20)}...` : "[EMPTY]"
            return acc
          },
          {} as Record<string, string>,
        ),

      // PostgreSQL related variables
      postgresVars: Object.keys(process.env)
        .filter((key) => key.toLowerCase().includes("postgres") || key.toLowerCase().includes("database"))
        .reduce(
          (acc, key) => {
            const value = process.env[key]
            acc[key] = value ? `[${value.length} chars]` : "[EMPTY]"
            return acc
          },
          {} as Record<string, string>,
        ),

      // Azure specific variables
      azureVars: Object.keys(process.env)
        .filter((key) => key.includes("AZURE") || key.includes("WEBSITE") || key.includes("APPSETTING"))
        .reduce(
          (acc, key) => {
            const value = process.env[key]
            acc[key] = value ? `[${value.length} chars]` : "[EMPTY]"
            return acc
          },
          {} as Record<string, string>,
        ),

      // Total count
      totalEnvVars: Object.keys(process.env).length,
    },

    // Runtime tests
    runtimeTests: {
      canAccessProcess: typeof process !== "undefined",
      canAccessProcessEnv: typeof process.env !== "undefined",
      processEnvType: typeof process.env,
      processEnvConstructor: process.env.constructor.name,
      isProcessEnvObject: process.env instanceof Object,

      // Try different access patterns
      bracketAccess: process.env["POSTGRES_HOST"],
      dotAccess: (process.env as any).POSTGRES_HOST,
      destructuring: (() => {
        try {
          const { POSTGRES_HOST } = process.env
          return POSTGRES_HOST
        } catch (e) {
          return `Error: ${e}`
        }
      })(),
    },

    // Azure specific debugging
    azureDebugging: {
      isAzureEnvironment: !!(process.env.WEBSITE_SITE_NAME || process.env.AZURE_CLIENT_ID),
      websiteSiteName: process.env.WEBSITE_SITE_NAME,
      azureClientId: process.env.AZURE_CLIENT_ID ? "[MASKED]" : undefined,

      // Check for common Azure environment indicators
      azureIndicators: {
        WEBSITE_SITE_NAME: !!process.env.WEBSITE_SITE_NAME,
        WEBSITE_RESOURCE_GROUP: !!process.env.WEBSITE_RESOURCE_GROUP,
        WEBSITE_OWNER_NAME: !!process.env.WEBSITE_OWNER_NAME,
        AZURE_CLIENT_ID: !!process.env.AZURE_CLIENT_ID,
        APPSETTING_WEBSITE_SITE_NAME: !!process.env.APPSETTING_WEBSITE_SITE_NAME,
      },

      // Check if variables might be prefixed
      prefixedVariables: Object.keys(process.env)
        .filter((key) => key.includes("POSTGRES") || key.includes("DATABASE"))
        .map((key) => ({
          key,
          hasValue: !!process.env[key],
          length: process.env[key]?.length || 0,
        })),
    },
  }

  return NextResponse.json(debugInfo, {
    status: 200,
    headers: {
      "Cache-Control": "no-cache, no-store, must-revalidate",
      Pragma: "no-cache",
      Expires: "0",
    },
  })
}
