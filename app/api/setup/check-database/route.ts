import { type NextRequest, NextResponse } from "next/server"
import { query, healthCheck } from "@/lib/postgres"

export const runtime = "nodejs"

export async function GET(request: NextRequest) {
  const diagnostics = {
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "development",
    checks: [] as any[],
    recommendations: [] as string[],
    configurationGuide: {} as any,
    azureDebugInfo: {
      processInfo: {
        platform: process.platform,
        nodeVersion: process.version,
        pid: process.pid,
        uptime: process.uptime(),
        cwd: process.cwd(),
        execPath: process.execPath,
      },
      environmentInfo: {
        totalEnvVars: Object.keys(process.env).length,
        hasAzureVars: Object.keys(process.env).some((key) => key.includes("AZURE") || key.includes("WEBSITE")),
        azureSpecificVars: Object.keys(process.env)
          .filter((key) => key.includes("AZURE") || key.includes("WEBSITE") || key.includes("APPSETTING"))
          .reduce(
            (acc, key) => {
              acc[key] = process.env[key] ? "[SET]" : "[EMPTY]"
              return acc
            },
            {} as Record<string, string>,
          ),
        allEnvVarKeys: Object.keys(process.env).sort(),
        postgresRelatedKeys: Object.keys(process.env)
          .filter(
            (key) =>
              key.toLowerCase().includes("postgres") ||
              key.toLowerCase().includes("database") ||
              key.toLowerCase().includes("db_") ||
              key.toLowerCase().includes("pg"),
          )
          .map((key) => ({
            key,
            value: process.env[key] ? `[${process.env[key]?.length} chars]` : "[EMPTY]",
            hasValue: !!process.env[key],
          })),
      },
      runtimeChecks: {
        canAccessProcessEnv: typeof process !== "undefined" && typeof process.env !== "undefined",
        processEnvType: typeof process.env,
        sampleEnvVar: process.env.NODE_ENV || "[NODE_ENV not set]",
        exactVariableCheck: {
          POSTGRES_HOST: {
            exists: "POSTGRES_HOST" in process.env,
            hasValue: !!process.env.POSTGRES_HOST,
            value: process.env.POSTGRES_HOST
              ? `[${process.env.POSTGRES_HOST.length} chars] ${process.env.POSTGRES_HOST.substring(0, 10)}...`
              : "[NOT SET]",
            type: typeof process.env.POSTGRES_HOST,
          },
          POSTGRES_USER: {
            exists: "POSTGRES_USER" in process.env,
            hasValue: !!process.env.POSTGRES_USER,
            value: process.env.POSTGRES_USER
              ? `[${process.env.POSTGRES_USER.length} chars] ${process.env.POSTGRES_USER.substring(0, 5)}...`
              : "[NOT SET]",
            type: typeof process.env.POSTGRES_USER,
          },
          POSTGRES_PASSWORD: {
            exists: "POSTGRES_PASSWORD" in process.env,
            hasValue: !!process.env.POSTGRES_PASSWORD,
            value: process.env.POSTGRES_PASSWORD ? `[${process.env.POSTGRES_PASSWORD.length} chars] ***` : "[NOT SET]",
            type: typeof process.env.POSTGRES_PASSWORD,
          },
          POSTGRES_DATABASE: {
            exists: "POSTGRES_DATABASE" in process.env,
            hasValue: !!process.env.POSTGRES_DATABASE,
            value: process.env.POSTGRES_DATABASE
              ? `[${process.env.POSTGRES_DATABASE.length} chars] ${process.env.POSTGRES_DATABASE}`
              : "[NOT SET]",
            type: typeof process.env.POSTGRES_DATABASE,
          },
        },
        environmentAnalysis: {
          totalVariables: Object.keys(process.env).length,
          variablesSample: Object.keys(process.env).slice(0, 10),
          hasPostgresVars: Object.keys(process.env).some((key) => key.includes("POSTGRES")),
          postgresVarCount: Object.keys(process.env).filter((key) => key.includes("POSTGRES")).length,
          allPostgresVars: Object.keys(process.env)
            .filter((key) => key.includes("POSTGRES"))
            .reduce(
              (acc, key) => {
                acc[key] = process.env[key] ? `[${process.env[key]?.length} chars]` : "[EMPTY]"
                return acc
              },
              {} as Record<string, string>,
            ),
          caseVariations: {
            postgres_host: process.env.postgres_host ? "[FOUND lowercase]" : "[NOT FOUND]",
            POSTGRES_HOST: process.env.POSTGRES_HOST ? "[FOUND uppercase]" : "[NOT FOUND]",
            Postgres_Host: process.env.Postgres_Host ? "[FOUND mixed case]" : "[NOT FOUND]",
          },
        },
      },
    },
  }

  try {
    const envCheck = {
      name: "Environment Variables",
      status: "checking",
      details: {} as any,
    }

    const requiredEnvVars = [
      {
        key: "POSTGRES_HOST",
        description: "PostgreSQL server hostname",
        example: "localhost",
        azureAlternatives: ["POSTGRES_HOST", "DATABASE_HOST", "DB_HOST", "PGHOST"],
      },
      {
        key: "POSTGRES_PORT",
        description: "PostgreSQL server port",
        example: "5432",
        optional: true,
        azureAlternatives: ["POSTGRES_PORT", "DATABASE_PORT", "DB_PORT", "PGPORT"],
      },
      {
        key: "POSTGRES_USER",
        description: "PostgreSQL username",
        example: "postgres",
        azureAlternatives: ["POSTGRES_USER", "DATABASE_USER", "DB_USER", "PGUSER"],
      },
      {
        key: "POSTGRES_PASSWORD",
        description: "PostgreSQL password",
        example: "your_password_here",
        azureAlternatives: ["POSTGRES_PASSWORD", "DATABASE_PASSWORD", "DB_PASSWORD", "PGPASSWORD"],
      },
      {
        key: "POSTGRES_DATABASE",
        description: "PostgreSQL database name",
        example: "devops_platform",
        azureAlternatives: ["POSTGRES_DATABASE", "DATABASE_NAME", "DB_NAME", "PGDATABASE"],
      },
    ]

    const allEnvVars = Object.keys(process.env)
      .filter(
        (key) => key.includes("POSTGRES") || key.includes("DATABASE") || key.includes("DB_") || key.includes("PG"),
      )
      .reduce(
        (acc, key) => {
          const value = process.env[key]
          acc[key] = value ? `[${value.length} chars] ${value.substring(0, 20)}...` : "[EMPTY]"
          return acc
        },
        {} as Record<string, string>,
      )

    const envStatus = {
      present: [] as string[],
      missing: [] as string[],
      hasConnectionString: !!process.env.DATABASE_URL || !!process.env.POSTGRES_URL,
      foundVariables: {} as Record<string, string>,
      allDatabaseVars: allEnvVars,
      detailedAnalysis: {} as Record<string, any>,
      criticalDebugInfo: {
        directAccess: {
          POSTGRES_HOST: process.env.POSTGRES_HOST || null,
          POSTGRES_USER: process.env.POSTGRES_USER || null,
          POSTGRES_PASSWORD: process.env.POSTGRES_PASSWORD ? "[MASKED]" : null,
          POSTGRES_DATABASE: process.env.POSTGRES_DATABASE || null,
        },
        objectKeysCheck: Object.keys(process.env).includes("POSTGRES_HOST"),
        hasOwnPropertyCheck: process.env.hasOwnProperty("POSTGRES_HOST"),
        inOperatorCheck: "POSTGRES_HOST" in process.env,
        getOwnPropertyDescriptor: Object.getOwnPropertyDescriptor(process.env, "POSTGRES_HOST"),
      },
    }

    requiredEnvVars.forEach((envVar) => {
      let foundValue = null
      let foundKey = null
      const searchResults: Record<string, string> = {}

      for (const altKey of envVar.azureAlternatives) {
        const value = process.env[altKey]
        searchResults[altKey] = value ? `[FOUND: ${value.length} chars]` : "[NOT FOUND]"

        if (value && !foundValue) {
          foundValue = value
          foundKey = altKey
        }
      }

      envStatus.detailedAnalysis[envVar.key] = {
        searchResults,
        foundKey,
        foundValue: foundValue ? `[${foundValue.length} chars]` : null,
        alternatives: envVar.azureAlternatives,
      }

      if (foundValue && foundKey) {
        envStatus.present.push(envVar.key)
        envStatus.foundVariables[envVar.key] = `${foundKey}=[${foundValue.length} chars]`
      } else if (!envVar.optional) {
        envStatus.missing.push(envVar.key)
      }
    })

    const connectionStringChecks = {
      DATABASE_URL: process.env.DATABASE_URL,
      POSTGRES_URL: process.env.POSTGRES_URL,
      POSTGRESQL_URL: process.env.POSTGRESQL_URL,
      CONNECTION_STRING: process.env.CONNECTION_STRING,
      DB_CONNECTION_STRING: process.env.DB_CONNECTION_STRING,
    }

    const connectionStrings = Object.entries(connectionStringChecks)
      .filter(([_, value]) => value)
      .map(([key, value]) => ({ key, length: value?.length || 0 }))

    if (connectionStrings.length > 0) {
      envStatus.hasConnectionString = true
      envStatus.foundVariables["CONNECTION_STRING"] =
        `Found ${connectionStrings.length} connection string(s): ${connectionStrings.map((cs) => `${cs.key}(${cs.length} chars)`).join(", ")}`
    }

    envCheck.details = {
      ...envStatus,
      connectionStringProvided: envStatus.hasConnectionString,
      canProceed: envStatus.missing.length === 0 || envStatus.hasConnectionString,
      debugInfo: {
        totalEnvVars: Object.keys(process.env).length,
        databaseRelatedVars: Object.keys(allEnvVars).length,
        nodeEnv: process.env.NODE_ENV,
        platform: process.platform,
        foundMappings: envStatus.foundVariables,
        connectionStringAnalysis: connectionStringChecks,
        azureSpecificInfo: diagnostics.azureDebugInfo,
      },
    }

    if (envStatus.missing.length > 0 && !envStatus.hasConnectionString) {
      envCheck.status = "failed"
      diagnostics.checks.push(envCheck)

      diagnostics.configurationGuide = {
        title: "Database Configuration Required",
        description: "Your application needs database connection details to proceed.",
        azureDebugging: {
          title: "Azure Environment Variable Debugging",
          processInfo: diagnostics.azureDebugInfo.processInfo,
          environmentAnalysis: diagnostics.azureDebugInfo.environmentInfo,
          runtimeChecks: diagnostics.azureDebugInfo.runtimeChecks,
          commonIssues: [
            "Azure App Service requires restart after setting environment variables",
            "Environment variables might be cached - try restarting the app",
            "Check if variables are set in 'Configuration' not 'Connection strings'",
            "Verify no typos in variable names (case sensitive)",
            "Ensure variables are not accidentally prefixed or suffixed",
          ],
          azureSpecificSteps: [
            "Go to Azure Portal → App Services → Your App → Configuration → Application settings",
            "Verify each variable is listed with correct name and value",
            "Click 'Save' after making changes",
            "Go to 'Overview' tab and click 'Restart' to restart the app",
            "Wait 2-3 minutes for the app to fully restart",
            "Refresh this page to check again",
          ],
        },
        debugInformation: {
          title: "Current Environment State",
          availableVars: allEnvVars,
          searchedPatterns: requiredEnvVars.flatMap((v) => v.azureAlternatives),
          detailedAnalysis: envStatus.detailedAnalysis,
          recommendations: [
            "Check if your Azure App Settings are properly configured",
            "Ensure environment variables are not prefixed unexpectedly",
            "Verify that the application has restarted after setting variables",
            "Check for typos in variable names",
            "Try setting a test variable like TEST_VAR=hello and see if it appears in the debug info above",
          ],
        },
        missingVariables: requiredEnvVars
          .filter((env) => envStatus.missing.includes(env.key))
          .map((env) => ({
            name: env.key,
            description: env.description,
            example: env.example,
            required: !env.optional,
            azureAlternatives: env.azureAlternatives,
            currentStatus: envStatus.detailedAnalysis[env.key],
          })),
        setupInstructions: [
          {
            step: 1,
            title: "Set Environment Variables in Azure",
            description: "Add these environment variables to your Azure App Service Configuration:",
            examples: requiredEnvVars
              .filter((env) => envStatus.missing.includes(env.key))
              .map((env) => `${env.key}=${env.example}`),
            azureInstructions: [
              "Go to Azure Portal → App Services → Your App → Configuration",
              "Click 'New application setting' for each variable",
              "Restart your app after adding all variables",
            ],
          },
          {
            step: 2,
            title: "Alternative: Use DATABASE_URL",
            description: "Or provide a complete connection string:",
            examples: [
              "DATABASE_URL=postgresql://username:password@hostname:5432/database_name",
              "POSTGRES_URL=postgresql://username:password@hostname:5432/database_name",
            ],
          },
          {
            step: 3,
            title: "Verify Configuration",
            description: "Restart your application and check this page again",
          },
        ],
        troubleshooting: [
          {
            issue: "Variables set in Azure but not detected",
            solution: "Restart your Azure App Service after setting environment variables",
          },
          {
            issue: "Connection refused",
            solution: "Check if PostgreSQL server is running and accessible from Azure",
          },
          {
            issue: "Authentication failed",
            solution: "Verify username and password are correct and user has proper permissions",
          },
          {
            issue: "Database does not exist",
            solution: "Create the database or update POSTGRES_DATABASE to an existing database",
          },
        ],
      }

      return NextResponse.json({
        success: false,
        error: "Database configuration not available",
        diagnostics,
      })
    }

    envCheck.status = "passed"
    diagnostics.checks.push(envCheck)

    const connectivityCheck = {
      name: "Database Connectivity",
      status: "checking",
      details: {} as any,
    }

    try {
      const healthResult = await healthCheck()

      if (healthResult.healthy) {
        connectivityCheck.status = "passed"
        connectivityCheck.details = {
          connected: true,
          serverInfo: healthResult.details,
          connectionTime: new Date().toISOString(),
        }
      } else {
        connectivityCheck.status = "failed"
        connectivityCheck.details = {
          connected: false,
          error: healthResult.error,
          connectionDetails: healthResult.details,
        }

        diagnostics.recommendations.push("Check if PostgreSQL server is running and accessible from this application")
        diagnostics.recommendations.push("Verify network connectivity and firewall settings")
      }
    } catch (connectError) {
      connectivityCheck.status = "failed"
      connectivityCheck.details = {
        connected: false,
        error: connectError instanceof Error ? connectError.message : "Unknown connection error",
        errorCode: (connectError as any)?.code,
      }

      const errorCode = (connectError as any)?.code
      if (errorCode === "ECONNREFUSED") {
        diagnostics.recommendations.push("PostgreSQL server is not running or not accepting connections")
        diagnostics.recommendations.push("Check if PostgreSQL is installed and running on the specified host")
      } else if (errorCode === "ENOTFOUND") {
        diagnostics.recommendations.push("Cannot resolve database hostname - check POSTGRES_HOST value")
      } else if (errorCode === "28P01") {
        diagnostics.recommendations.push("Authentication failed - check POSTGRES_USER and POSTGRES_PASSWORD")
      } else if (errorCode === "3D000") {
        diagnostics.recommendations.push("Database does not exist - check POSTGRES_DATABASE value")
      }
    }

    diagnostics.checks.push(connectivityCheck)

    if (connectivityCheck.status === "passed") {
      const schemaCheck = {
        name: "Database Schema",
        status: "checking",
        details: {} as any,
      }

      try {
        const tablesResult = await query(
          `
          SELECT table_name, 
                 (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = t.table_name) as column_count
          FROM information_schema.tables t
          WHERE table_schema = 'public' 
          AND table_name IN ('users', 'agents', 'jobs', 'clients', 'app_config', 'scrape_metrics')
          ORDER BY table_name
        `,
          [],
        )

        const existingTables = tablesResult.rows.map((row) => ({
          name: row.table_name,
          columns: row.column_count,
        }))

        const requiredTables = ["users", "agents", "jobs", "clients", "app_config", "scrape_metrics"]
        const existingTableNames = existingTables.map((t) => t.name)
        const missingTables = requiredTables.filter((table) => !existingTableNames.includes(table))

        schemaCheck.details = {
          existingTables,
          missingTables,
          requiresBootstrap: missingTables.length > 0,
          totalTablesFound: existingTables.length,
          totalTablesRequired: requiredTables.length,
        }

        if (missingTables.length > 0) {
          schemaCheck.status = "incomplete"
          diagnostics.recommendations.push(`Database bootstrap required - missing tables: ${missingTables.join(", ")}`)
          diagnostics.recommendations.push("Click 'Start Setup' to automatically create the required database schema")
        } else {
          schemaCheck.status = "passed"
        }
      } catch (schemaError) {
        schemaCheck.status = "failed"
        schemaCheck.details = {
          error: schemaError instanceof Error ? schemaError.message : "Unknown schema error",
        }
      }

      diagnostics.checks.push(schemaCheck)
    }

    const allPassed = diagnostics.checks.every((check) => check.status === "passed")
    const canProceed = diagnostics.checks.every((check) => check.status !== "failed")

    return NextResponse.json({
      success: allPassed,
      canProceed,
      message: allPassed
        ? "Database connection successful and all tables exist"
        : canProceed
          ? "Database connection successful but setup required"
          : "Database configuration issues detected",
      diagnostics,
    })
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown database error"

    diagnostics.checks.push({
      name: "Critical Error",
      status: "failed",
      details: {
        error: errorMessage,
        stack: error instanceof Error ? error.stack : undefined,
      },
    })

    return NextResponse.json({
      success: false,
      canProceed: false,
      error: errorMessage,
      diagnostics,
    })
  }
}
