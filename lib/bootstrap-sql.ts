import fs from "fs"
import path from "path"
import { getClient } from "./postgres"
import { progressTracker, type ProgressStep } from "./progress-tracker"
import { debugLogger } from "./debug-logger"

interface DatabaseRow {
  table_name: string
}

async function installMainAgent(client: any, sessionId: string) {
  debugLogger.info("BOOTSTRAP", "Installing main agent (thbdevops.jar)...", {}, sessionId)
  progressTracker.addStepDetail(sessionId, "main-agent", "Installing main agent (thbdevops.jar)...")

  try {
    // Check if main agent already exists
    debugLogger.debug("BOOTSTRAP", "Checking for existing main agent", {}, sessionId)
    const existingAgent = await client!.query(`
      SELECT * FROM agents WHERE agent_name = 'main-server' AND hostname = 'localhost'
    `)

    if (existingAgent.rows.length > 0) {
      debugLogger.info(
        "BOOTSTRAP",
        "Main agent already exists, skipping installation",
        { existingCount: existingAgent.rows.length },
        sessionId,
      )
      progressTracker.addStepDetail(sessionId, "main-agent", "Main agent already exists, skipping installation")
      return
    }

    // Generate UUID for main agent
    const mainAgentUuid = "main-" + Date.now().toString(36) + Math.random().toString(36).substr(2)

    // Get server hostname and IP
    const hostname = process.env.HOSTNAME || "localhost"
    const serverIp = process.env.SERVER_IP || "127.0.0.1"

    debugLogger.debug("BOOTSTRAP", "Creating main agent", { mainAgentUuid, hostname, serverIp }, sessionId)
    progressTracker.addStepDetail(
      sessionId,
      "main-agent",
      `Creating main agent with hostname: ${hostname}, IP: ${serverIp}`,
    )

    // Insert main agent record
    const agentResult = await client.query(
      `
      INSERT INTO agents (
        agent_id, agent_name, description, hostname, ip_address, 
        status, environment, version, os, port, client_id, 
        parameters, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
      RETURNING *
    `,
      [
        mainAgentUuid,
        "main-server",
        "Main DevOps platform server agent for monitoring and metrics collection",
        hostname,
        serverIp,
        "active",
        "production",
        "1.0.0",
        process.platform,
        22,
        null, // No client association for main agent
        JSON.stringify({
          type: "main-agent",
          role: "server",
          capabilities: ["metrics-collection", "monitoring", "reverse-tunnel-host"],
          autoStart: true,
        }),
        new Date().toISOString(),
        new Date().toISOString(),
      ],
    )

    debugLogger.info("BOOTSTRAP", "Main agent created successfully", { agentId: agentResult.rows[0].id }, sessionId)
    progressTracker.addStepDetail(sessionId, "main-agent", `Main agent created with ID: ${mainAgentUuid}`)

    // Create initial metrics entry
    await client.query(
      `
      INSERT INTO scrape_metrics (
        agent_id, agent_name, hostname, scraped_at,
        cpu_usage_percent, memory_used_bytes, memory_total_bytes,
        disk_used_bytes, disk_total_bytes, network_rx_bytes_per_sec, network_tx_bytes_per_sec,
        load_average_1m, load_average_5m, load_average_15m,
        uptime_seconds, processes_total, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
    `,
      [
        agentResult.rows[0].id, // Use the actual agent ID from database
        "main",
        hostname,
        new Date().toISOString(),
        0.0, // Initial CPU usage
        0, // Initial memory used
        1073741824, // 1GB default memory total
        0, // Initial disk used
        10737418240, // 10GB default disk total
        0, // Initial network RX
        0, // Initial network TX
        0.0, // Load average 1m
        0.0, // Load average 5m
        0.0, // Load average 15m
        0, // Uptime seconds
        1, // Process count
        new Date().toISOString(),
      ],
    )

    debugLogger.info("BOOTSTRAP", "Initial metrics entry created successfully", {}, sessionId)
    progressTracker.addStepDetail(sessionId, "main-agent", "Initial metrics entry created for main agent")

    // Add configuration entry to mark main agent as installed
    await client.query(`
      INSERT INTO app_config (config_key, config_value, description, is_encrypted, created_at, updated_at)
      VALUES ('main_agent_installed', 'true', 'Indicates if main agent has been installed', false, NOW(), NOW())
      ON CONFLICT (config_key) DO UPDATE SET 
        config_value = 'true',
        updated_at = NOW()
    `)

    debugLogger.info("BOOTSTRAP", "Main agent installation completed successfully", { mainAgentUuid }, sessionId)
    progressTracker.addStepDetail(sessionId, "main-agent", "Main agent installation completed successfully")
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : "Unknown error"
    debugLogger.error(
      "BOOTSTRAP",
      "Failed to install main agent",
      error instanceof Error ? error : undefined,
      { errorMsg },
      sessionId,
    )
    progressTracker.addStepDetail(sessionId, "main-agent", `Failed to install main agent: ${errorMsg}`)
    throw error
  }
}

export async function bootstrapDatabase(sessionId?: string): Promise<void> {
  const trackingId = sessionId || `bootstrap-${Date.now()}`

  debugLogger.startSession(trackingId, "Database Bootstrap", {
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "development",
  })

  if (!sessionId) {
    const steps: Omit<ProgressStep, "status" | "startTime" | "endTime" | "duration">[] = [
      {
        id: "database-connect",
        title: "Database Connection",
        description: "Establishing connection to PostgreSQL database",
      },
      {
        id: "schema-validation",
        title: "Schema Validation",
        description: "Checking existing database schema and tables",
      },
      {
        id: "table-creation",
        title: "Table Creation",
        description: "Creating database tables and indexes",
      },
      {
        id: "data-seeding",
        title: "Data Seeding",
        description: "Inserting default data and configurations",
      },
      {
        id: "main-agent",
        title: "Main Agent Installation",
        description: "Installing and configuring main monitoring agent",
      },
      {
        id: "configuration",
        title: "System Configuration",
        description: "Setting up default configurations and settings",
      },
    ]

    progressTracker.createSession(
      trackingId,
      "Database Bootstrap",
      "Initializing database schema and system configuration",
      steps,
    )
  }

  const scriptsPath = path.resolve(process.cwd(), "scripts")

  try {
    debugLogger.info("BOOTSTRAP", "Starting database bootstrap process", { scriptsPath, trackingId }, trackingId)
    progressTracker.startStep(trackingId, "database-connect")

    if (!fs.existsSync(scriptsPath)) {
      const error = new Error(`Scripts directory not found: ${scriptsPath}`)
      debugLogger.error("BOOTSTRAP", "Scripts directory not found", error, { scriptsPath }, trackingId)
      throw error
    }

    debugLogger.debug("BOOTSTRAP", "Scripts directory found", { scriptsPath }, trackingId)
    progressTracker.addStepDetail(trackingId, "database-connect", `Scanning for SQL files in: ${scriptsPath}`)

    const createTablesFile = "create-tables.sql"
    const seedDataFile = "seed-data.sql"
    const createTablesPath = path.join(scriptsPath, createTablesFile)
    const seedDataPath = path.join(scriptsPath, seedDataFile)

    if (!fs.existsSync(createTablesPath)) {
      const error = new Error(`Create tables file not found: ${createTablesFile}`)
      debugLogger.error(
        "BOOTSTRAP",
        "SQL file not found",
        error,
        { filePath: createTablesPath, createTablesFile },
        trackingId,
      )
      throw error
    }

    const sqlContent = fs.readFileSync(createTablesPath, "utf8")
    debugLogger.info(
      "BOOTSTRAP",
      "SQL file read successfully",
      {
        file: createTablesFile,
        size: sqlContent.length,
        lines: sqlContent.split("\n").length,
      },
      trackingId,
    )
    progressTracker.addStepDetail(
      trackingId,
      "database-connect",
      `Read SQL file: ${createTablesFile} (${sqlContent.length} characters)`,
    )

    debugLogger.debug("BOOTSTRAP", "Attempting database connection", {}, trackingId)
    const client = await getClient()

    if (!client) {
      throw new Error('Failed to acquire database client')
    }
    
    debugLogger.info("BOOTSTRAP", "Database client obtained", {}, trackingId)
    progressTracker.completeStep(trackingId, "database-connect", "Database connection established")

    try {
      progressTracker.startStep(trackingId, "schema-validation")
      debugLogger.info("BOOTSTRAP", "Starting schema validation", {}, trackingId)

      // Test database connectivity with timing
      const connectTimer = debugLogger.time("database-connectivity-test", "BOOTSTRAP", trackingId)
      const connectTest = await client!.query("SELECT NOW() as current_time")
      connectTimer()

      debugLogger.info(
        "BOOTSTRAP",
        "Database connectivity test successful",
        {
          currentTime: connectTest.rows[0].current_time,
        },
        trackingId,
      )
      progressTracker.addStepDetail(
        trackingId,
        "schema-validation",
        `Database connection successful. Current time: ${connectTest.rows[0].current_time}`,
      )

      // Check existing tables with detailed logging
      debugLogger.debug("BOOTSTRAP", "Querying existing tables", {}, trackingId)
      const existingTables = await client!.query(`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        ORDER BY table_name
      `)

      const tableNames = existingTables.rows.map((r: any) => r.table_name)
      debugLogger.info(
        "BOOTSTRAP",
        "Existing tables found",
        {
          count: existingTables.rowCount,
          tables: tableNames,
        },
        trackingId,
      )
      progressTracker.addStepDetail(
        trackingId,
        "schema-validation",
        `Found ${existingTables.rowCount} existing tables: ${tableNames.join(", ")}`,
      )

      progressTracker.completeStep(trackingId, "schema-validation", "Schema validation completed")

      progressTracker.startStep(trackingId, "table-creation")
      debugLogger.info("BOOTSTRAP", "Starting table creation process", {}, trackingId)

      debugLogger.debug("BOOTSTRAP", "Beginning database transaction", {}, trackingId)
      progressTracker.addStepDetail(trackingId, "table-creation", "Starting transaction (BEGIN)")
      await client!.query("BEGIN")

      const statements = parseSQL(sqlContent)
      debugLogger.info(
        "BOOTSTRAP",
        "SQL statements parsed",
        {
          totalStatements: statements.length,
          avgStatementLength: Math.round(statements.reduce((sum, stmt) => sum + stmt.length, 0) / statements.length),
        },
        trackingId,
      )
      progressTracker.addStepDetail(trackingId, "table-creation", `Parsed ${statements.length} SQL statements`)

      // Execute statements with comprehensive debugging
      for (let i = 0; i < statements.length; i++) {
        const statement = statements[i]
        if (statement.trim()) {
          const statementPreview = statement.substring(0, 100).replace(/\s+/g, " ")
          const statementType = statement.trim().split(" ")[0].toUpperCase()

          debugLogger.debug(
            "BOOTSTRAP",
            `Executing statement ${i + 1}/${statements.length}`,
            {
              statementIndex: i + 1,
              statementType,
              statementLength: statement.length,
              preview: statementPreview,
            },
            trackingId,
          )

          progressTracker.addStepDetail(
            trackingId,
            "table-creation",
            `[${i + 1}/${statements.length}] Executing: ${statementPreview}${statement.length > 100 ? "..." : ""}`,
          )

          const statementTimer = debugLogger.time(`statement-${i + 1}`, "BOOTSTRAP", trackingId)
          const startTime = Date.now()

          try {
            const result = await client!.query(statement)
            const duration = Date.now() - startTime
            statementTimer()

            debugLogger.info(
              "BOOTSTRAP",
              `Statement ${i + 1} executed successfully`,
              {
                statementIndex: i + 1,
                command: result.command,
                rowCount: result.rowCount,
                duration: `${duration}ms`,
                statementType,
              },
              trackingId,
            )

            // Log different types of results
            if (result.command === "CREATE") {
              progressTracker.addStepDetail(trackingId, "table-creation", `Created successfully (${duration}ms)`)
            } else if (result.command === "INSERT") {
              progressTracker.addStepDetail(
                trackingId,
                "table-creation",
                `Inserted ${result.rowCount} row(s) (${duration}ms)`,
              )
            } else {
              progressTracker.addStepDetail(trackingId, "table-creation", `${result.command} completed (${duration}ms)`)
            }
          } catch (statementError) {
            const duration = Date.now() - startTime
            statementTimer()

            const errorMsg = statementError instanceof Error ? statementError.message : "Unknown error"
            const errorCode = (statementError as any)?.code
            const errorDetail = (statementError as any)?.detail

            debugLogger.error(
              "BOOTSTRAP",
              `Statement ${i + 1} failed`,
              statementError instanceof Error ? statementError : undefined,
              {
                statementIndex: i + 1,
                duration: `${duration}ms`,
                errorCode,
                errorDetail,
                statementType,
                statementPreview,
              },
              trackingId,
            )

            progressTracker.addStepDetail(
              trackingId,
              "table-creation",
              `Statement failed after ${duration}ms: ${errorMsg}`,
            )
            throw statementError
          }
        }
      }

      // Final verification with detailed logging
      debugLogger.debug("BOOTSTRAP", "Performing final table verification", {}, trackingId)
      const finalTables = await client!.query(`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name IN ('users', 'clients', 'agents', 'jobs', 'app_config', 'scrape_metrics')
        ORDER BY table_name
      `)

      const createdTables = finalTables.rows.map((r: DatabaseRow) => r.table_name)
      debugLogger.info(
        "BOOTSTRAP",
        "Final table verification completed",
        {
          expectedTables: ["users", "clients", "agents", "jobs", "app_config", "scrape_metrics"],
          createdTables,
          allTablesCreated: createdTables.length === 6,
        },
        trackingId,
      )

      progressTracker.addStepDetail(trackingId, "table-creation", `Key tables created: ${createdTables.join(", ")}`)

      debugLogger.debug("BOOTSTRAP", "Committing database transaction", {}, trackingId)
      progressTracker.addStepDetail(trackingId, "table-creation", "Committing transaction (COMMIT)")
      await client!.query("COMMIT")

      debugLogger.info("BOOTSTRAP", "Database transaction committed successfully", {}, trackingId)
      progressTracker.completeStep(trackingId, "table-creation", "Database tables created successfully")

      progressTracker.startStep(trackingId, "data-seeding")
      debugLogger.info("BOOTSTRAP", "Starting data seeding process", {}, trackingId)

      if (fs.existsSync(seedDataPath)) {
        const seedContent = fs.readFileSync(seedDataPath, "utf8")
        debugLogger.info(
          "BOOTSTRAP",
          "Seed data file read successfully",
          {
            file: seedDataFile,
            size: seedContent.length,
            lines: seedContent.split("\n").length,
          },
          trackingId,
        )

        const seedStatements = parseSQL(seedContent)
        debugLogger.info(
          "BOOTSTRAP",
          "Seed data statements parsed",
          { totalStatements: seedStatements.length },
          trackingId,
        )

        await client!.query("BEGIN")
        for (let i = 0; i < seedStatements.length; i++) {
          const statement = seedStatements[i]
          if (statement.trim()) {
            try {
              await client!.query(statement)
              debugLogger.debug("BOOTSTRAP", `Seed statement ${i + 1} executed successfully`, {}, trackingId)
            } catch (seedError) {
              debugLogger.warn(
                "BOOTSTRAP",
                `Seed statement ${i + 1} failed (continuing)`,
                seedError instanceof Error ? seedError : undefined,
                trackingId,
              )
            }
          }
        }
        await client!.query("COMMIT")
        progressTracker.completeStep(trackingId, "data-seeding", "Default data seeded successfully")
      } else {
        debugLogger.warn("BOOTSTRAP", "Seed data file not found, skipping data seeding", { seedDataPath }, trackingId)
        progressTracker.completeStep(trackingId, "data-seeding", "Seed data file not found, skipped")
      }

      // Install main agent with debugging
      progressTracker.startStep(trackingId, "main-agent")
      debugLogger.info("BOOTSTRAP", "Starting main agent installation", {}, trackingId)

      if (
        finalTables.rows.some((r : any) => r.table_name === "agents") &&
        finalTables.rows.some((r: any) => r.table_name === "scrape_metrics")
      ) {
        await installMainAgent(client, trackingId)
      } else {
        debugLogger.warn(
  "BOOTSTRAP",
  "Skipping main agent installation - required tables not found",
  {
    hasAgentsTable: finalTables.rows.some((r: any) => r.table_name === "agents"),
    hasMetricsTable: finalTables.rows.some((r: any) => r.table_name === "scrape_metrics"),
  },
  trackingId,
)
      }
      progressTracker.completeStep(trackingId, "main-agent", "Main agent installation completed")

      // System configuration
      progressTracker.startStep(trackingId, "configuration")
      debugLogger.info("BOOTSTRAP", "System configuration handled by SQL script", {}, trackingId)
      progressTracker.addStepDetail(trackingId, "configuration", "System configuration already handled by SQL script")
      progressTracker.completeStep(trackingId, "configuration", "System configuration completed")

      debugLogger.info(
  "BOOTSTRAP",
  "Database bootstrap completed successfully",
  {
    totalDuration: progressTracker.getSession(trackingId)?.startTime 
      ? Date.now() - progressTracker.getSession(trackingId)!.startTime.getTime()
      : 0,
  },
  trackingId,
)

    } catch (error) {
      debugLogger.error(
        "BOOTSTRAP",
        "Bootstrap process failed, rolling back transaction",
        error instanceof Error ? error : undefined,
        {},
        trackingId,
      )
      progressTracker.addStepDetail(trackingId, "table-creation", "Rolling back transaction (ROLLBACK)")
      await client!.query("ROLLBACK")

      const errorMsg = error instanceof Error ? error.message : "Unknown error"
      const currentStep = progressTracker.getSession(trackingId)?.steps.find((s) => s.status === "running")
      if (currentStep) {
        progressTracker.failStep(trackingId, currentStep.id, errorMsg)
      }

      debugLogger.endSession(trackingId, "failed")
      throw error
    } finally {
      debugLogger.debug("BOOTSTRAP", "Releasing database client", {}, trackingId)
      client!.release()
    }

    debugLogger.endSession(trackingId, "completed")
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : "Unknown error"
    debugLogger.critical(
      "BOOTSTRAP",
      "Bootstrap process failed critically",
      error instanceof Error ? error : undefined,
      { errorMsg },
      trackingId,
    )

    const currentStep = progressTracker.getSession(trackingId)?.steps.find((s) => s.status === "running")
    if (currentStep) {
      progressTracker.failStep(trackingId, currentStep.id, errorMsg)
    }

    debugLogger.endSession(trackingId, "failed")
    throw error
  }
}

export async function runBootstrapSQL(): Promise<void> {
  return bootstrapDatabase()
}

function parseSQL(sqlContent: string): string[] {
  const statements: string[] = []
  let currentStatement = ""
  let inDollarQuote = false
  let dollarTag = ""
  let i = 0

  while (i < sqlContent.length) {
    const char = sqlContent[i]

    // Handle dollar-quoted strings
    if (char === "$" && !inDollarQuote) {
      // Look for dollar quote start
      const dollarStart = i
      let j = i + 1

      // Find the tag (if any) between the dollar signs
      while (j < sqlContent.length && sqlContent[j] !== "$") {
        j++
      }

      if (j < sqlContent.length && sqlContent[j] === "$") {
        // Found complete dollar quote
        dollarTag = sqlContent.substring(dollarStart, j + 1)
        inDollarQuote = true
        currentStatement += dollarTag
        i = j + 1
        continue
      }
    } else if (inDollarQuote && char === "$") {
      // Check if this is the closing dollar quote
      const possibleEnd = sqlContent.substring(i, i + dollarTag.length)
      if (possibleEnd === dollarTag) {
        inDollarQuote = false
        currentStatement += dollarTag
        i += dollarTag.length
        dollarTag = ""
        continue
      }
    }

    currentStatement += char

    // If not in dollar quote and we hit a semicolon followed by whitespace/newline
    if (!inDollarQuote && char === ";") {
      // Look ahead to see if this is truly the end of a statement
      let nextNonWhitespace = i + 1
      while (nextNonWhitespace < sqlContent.length && /\s/.test(sqlContent[nextNonWhitespace])) {
        nextNonWhitespace++
      }

      // If next non-whitespace is start of new statement or end of file
      if (
        nextNonWhitespace >= sqlContent.length ||
        sqlContent.substring(nextNonWhitespace).match(/^(CREATE|INSERT|DROP|ALTER|SELECT|UPDATE|DELETE|WITH)/i)
      ) {
        const statement = currentStatement.trim()
        if (statement && !statement.startsWith("--")) {
          statements.push(statement)
        }
        currentStatement = ""
      }
    }

    i++
  }

  // Add any remaining statement
  const finalStatement = currentStatement.trim()
  if (finalStatement && !finalStatement.startsWith("--")) {
    statements.push(finalStatement)
  }

  return statements.filter((stmt) => stmt.length > 0)
}
