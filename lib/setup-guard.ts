import { query } from "./postgres"
import { debugLogger } from "./debug-logger"

export interface SetupStatus {
  isSetupCompleted: boolean
  setupCompletedAt?: Date
  setupVersion?: string
  requiredTables: string[]
  existingTables: string[]
  missingTables: string[]
  hasMainAgent: boolean
  hasAdminUser: boolean
  configurationComplete: boolean
}

export class SetupGuard {
  private static instance: SetupGuard
  private setupStatus: SetupStatus | null = null
  private lastCheck: Date | null = null
  private checkInterval = 5 * 60 * 1000 // 5 minutes cache

  private constructor() {}

  static getInstance(): SetupGuard {
    if (!SetupGuard.instance) {
      SetupGuard.instance = new SetupGuard()
    }
    return SetupGuard.instance
  }

  async checkSetupStatus(forceRefresh = false): Promise<SetupStatus> {
    const now = new Date()

    // Return cached status if recent and not forcing refresh
    if (
      !forceRefresh &&
      this.setupStatus &&
      this.lastCheck &&
      now.getTime() - this.lastCheck.getTime() < this.checkInterval
    ) {
      debugLogger.debug("SETUP_GUARD", "Returning cached setup status", {
        cachedAt: this.lastCheck.toISOString(),
        isSetupCompleted: this.setupStatus.isSetupCompleted,
      })
      return this.setupStatus
    }

    debugLogger.info("SETUP_GUARD", "Checking setup status", { forceRefresh })

    const defaultFailureStatus: SetupStatus = {
      isSetupCompleted: false,
      requiredTables: ["users", "clients", "agents", "jobs", "schedules", "app_config", "scrape_metrics"],
      existingTables: [],
      missingTables: ["users", "clients", "agents", "jobs", "schedules", "app_config", "scrape_metrics"],
      hasMainAgent: false,
      hasAdminUser: false,
      configurationComplete: false,
    }

    try {
      const status: SetupStatus = {
        isSetupCompleted: false,
        requiredTables: ["users", "clients", "agents", "jobs", "schedules", "app_config", "scrape_metrics"],
        existingTables: [],
        missingTables: [],
        hasMainAgent: false,
        hasAdminUser: false,
        configurationComplete: false,
      }

      // Check if setup completion flag exists
      try {
        const setupCompletedResult = await query(
          "SELECT config_value, updated_at FROM app_config WHERE config_key = 'setup_completed'",
          [],
        )

        if (setupCompletedResult.rows.length > 0 && setupCompletedResult.rows[0].config_value === "true") {
          status.setupCompletedAt = new Date(setupCompletedResult.rows[0].updated_at)
          debugLogger.debug("SETUP_GUARD", "Setup completion flag found", {
            completedAt: status.setupCompletedAt.toISOString(),
          })
        }
      } catch (error) {
        debugLogger.warn(
  "SETUP_GUARD",
  "Could not check setup completion flag",
  {
    reason: "app_config table may not exist yet",
    error: error instanceof Error ? error.message : String(error)
  }
)
      }

      // Check existing tables
      try {
        const tablesResult = await query(
          `
          SELECT table_name 
          FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name IN (${status.requiredTables.map((_, i) => `$${i + 1}`).join(", ")})
          ORDER BY table_name
        `,
          status.requiredTables,
        )

        status.existingTables = tablesResult.rows.map((row) => row.table_name)
        status.missingTables = status.requiredTables.filter((table) => !status.existingTables.includes(table))

        debugLogger.debug("SETUP_GUARD", "Table check completed", {
          requiredCount: status.requiredTables.length,
          existingCount: status.existingTables.length,
          missingCount: status.missingTables.length,
          existingTables: status.existingTables,
          missingTables: status.missingTables,
        })
      } catch (error) {
        debugLogger.error("SETUP_GUARD", "Failed to check database tables", error instanceof Error ? error : undefined)
        status.missingTables = [...status.requiredTables]
      }

      if (status.existingTables.length > 0) {
        // Check for main agent (only if agents table exists)
        if (status.existingTables.includes("agents")) {
          try {
            const mainAgentResult = await query(
              "SELECT COUNT(*) as count FROM agents WHERE agent_name = 'main-server'",
              [],
            )
            status.hasMainAgent = Number.parseInt(mainAgentResult.rows[0].count) > 0
            debugLogger.debug("SETUP_GUARD", "Main agent check completed", {
              hasMainAgent: status.hasMainAgent,
            })
          } catch (error) {
            debugLogger.warn("SETUP_GUARD", "Could not check main agent", error instanceof Error ? error : undefined)
          }
        }

        // Check for admin user (only if users table exists)
        if (status.existingTables.includes("users")) {
          try {
            const adminUserResult = await query("SELECT COUNT(*) as count FROM users WHERE role = 'ADMIN'", [])
            status.hasAdminUser = Number.parseInt(adminUserResult.rows[0].count) > 0
            debugLogger.debug("SETUP_GUARD", "Admin user check completed", {
              hasAdminUser: status.hasAdminUser,
            })
          } catch (error) {
            debugLogger.warn("SETUP_GUARD", "Could not check admin user", error instanceof Error ? error : undefined)
          }
        }

        // Check configuration completeness (only if app_config table exists)
        if (status.existingTables.includes("app_config")) {
          try {
            const configResult = await query(
              "SELECT COUNT(*) as count FROM app_config WHERE config_key IN ('app_name', 'timezone', 'main_agent_installed')",
              [],
            )
            status.configurationComplete = Number.parseInt(configResult.rows[0].count) >= 3
            debugLogger.debug("SETUP_GUARD", "Configuration check completed", {
              configurationComplete: status.configurationComplete,
              configCount: Number.parseInt(configResult.rows[0].count),
            })
          } catch (error) {
            debugLogger.warn("SETUP_GUARD", "Could not check configuration", error instanceof Error ? error : undefined)
          }
        }
      }

      // Determine overall setup completion
      status.isSetupCompleted =
        status.missingTables.length === 0 &&
        status.hasMainAgent &&
        status.hasAdminUser &&
        status.configurationComplete &&
        status.setupCompletedAt !== undefined

      debugLogger.info("SETUP_GUARD", "Setup status determined", {
        isSetupCompleted: status.isSetupCompleted,
        missingTablesCount: status.missingTables.length,
        hasMainAgent: status.hasMainAgent,
        hasAdminUser: status.hasAdminUser,
        configurationComplete: status.configurationComplete,
        hasCompletionFlag: status.setupCompletedAt !== undefined,
      })

      // Cache the result
      this.setupStatus = status
      this.lastCheck = now

      return status
    } catch (error) {
      debugLogger.error("SETUP_GUARD", "Setup status check failed", error instanceof Error ? error : undefined)

      this.setupStatus = defaultFailureStatus
      this.lastCheck = now

      return defaultFailureStatus
    }
  }

  async requireSetupCompletion(): Promise<void> {
    const status = await this.checkSetupStatus()

    if (!status.isSetupCompleted) {
      const error = new Error("Setup not completed. Please complete the initial setup process.")
      debugLogger.error("SETUP_GUARD", "Setup completion required but not met", error, {
        missingTables: status.missingTables,
        hasMainAgent: status.hasMainAgent,
        hasAdminUser: status.hasAdminUser,
        configurationComplete: status.configurationComplete,
      })
      throw error
    }

    debugLogger.debug("SETUP_GUARD", "Setup completion requirement satisfied")
  }

  async markSetupCompleted(version = "1.0.0"): Promise<void> {
    debugLogger.info("SETUP_GUARD", "Marking setup as completed", { version })

    try {
      await query(
        `
        INSERT INTO app_config (config_key, config_value, description, is_encrypted, created_at, updated_at)
        VALUES ('setup_completed', 'true', 'Indicates that initial setup has been completed', false, NOW(), NOW())
        ON CONFLICT (config_key) DO UPDATE SET 
          config_value = 'true',
          updated_at = NOW()
      `,
        [],
      )

      await query(
        `
        INSERT INTO app_config (config_key, config_value, description, is_encrypted, created_at, updated_at)
        VALUES ('setup_version', $1, 'Version of setup that was completed', false, NOW(), NOW())
        ON CONFLICT (config_key) DO UPDATE SET 
          config_value = $1,
          updated_at = NOW()
      `,
        [version],
      )

      // Clear cache to force refresh
      this.setupStatus = null
      this.lastCheck = null

      debugLogger.info("SETUP_GUARD", "Setup marked as completed successfully", { version })
    } catch (error) {
      debugLogger.error(
        "SETUP_GUARD",
        "Failed to mark setup as completed",
        error instanceof Error ? error : undefined,
        { version },
      )
      throw error
    }
  }

  clearCache(): void {
    debugLogger.debug("SETUP_GUARD", "Clearing setup status cache")
    this.setupStatus = null
    this.lastCheck = null
  }

  getCachedStatus(): SetupStatus | null {
    return this.setupStatus
  }
}

// Global setup guard instance
export const setupGuard = SetupGuard.getInstance()
