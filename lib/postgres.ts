// lib/postgres.ts - TYPE-SAFE EMERGENCY MEMORY OPTIMIZED VERSION
import { Pool, PoolClient, QueryResult } from "pg"

// TypeScript interfaces for better type safety
interface DatabaseConfig {
  isBuildTime: boolean
  isV0Environment: boolean
  missingEnvVars: string[]
}

interface QueryResponse<T = any> {
  rows: T[]
  rowCount: number
}

interface ConnectionTestResult {
  connected: boolean
  buildTime?: boolean
  isV0Environment?: boolean
  error?: string
  details?: any
  fallback?: boolean
}

interface HealthCheckResult {
  healthy: boolean
  buildTime?: boolean
  error?: string
  details?: any
  memoryUsage?: number
}

interface SetupStatusResult {
  isComplete: boolean
  buildTime?: boolean
  cached?: boolean
  timestamp?: number
  databaseConnected?: boolean
  isV0Environment?: boolean
  error?: string
  configValue?: string | null
  rowCount?: number
  simulated?: boolean
  memoryUsage?: number
}

// Environment validation
const requiredEnvVars: string[] = [
  "POSTGRES_HOST",
  "POSTGRES_USER", 
  "POSTGRES_PASSWORD",
  "POSTGRES_DATABASE"
]


let isCleanupInProgress = false
let memoryMonitorInterval: NodeJS.Timeout | null = null

const missingEnvVars = requiredEnvVars.filter(varName => !process.env[varName])
const isBuildTime = process.env.NODE_ENV === "development" && !process.env.DATABASE_URL
const isV0Environment = !process.env.POSTGRES_HOST || missingEnvVars.length > 0

const config: DatabaseConfig = {
  isBuildTime,
  isV0Environment,
  missingEnvVars
}

console.log("[v0] Database initialization:", {
  isBuildTime: config.isBuildTime,
  isV0Environment: config.isV0Environment,
  missingEnvVars: config.missingEnvVars.length
})

// Setup status cache for performance
interface SetupStatusCache {
  isComplete: boolean
  timestamp: number
}

let setupStatusCache: SetupStatusCache | null = null
const CACHE_DURATION = 60000 // 1 minute cache

// CRITICAL: Emergency memory settings - severely reduced pool size
let pool: Pool | null = null

// Memory monitoring function
function getMemoryUsage(): number {
  const usage = process.memoryUsage()
  const heapUsedMB = usage.heapUsed / 1024 / 1024
  const heapTotalMB = usage.heapTotal / 1024 / 1024
  return (heapUsedMB / heapTotalMB) * 100
}

// Initialize database pool with emergency settings
if (!config.isBuildTime && !config.isV0Environment) {
  try {
    const connectionString = process.env.DATABASE_URL || 
      `postgresql://${process.env.POSTGRES_USER}:${process.env.POSTGRES_PASSWORD}@${process.env.POSTGRES_HOST}/${process.env.POSTGRES_DATABASE}`

    pool = new Pool({
      connectionString,
      
      // EMERGENCY SETTINGS - Absolute minimum for memory conservation
      max: 1,                     // Only 1 connection maximum
      min: 0,                     // No minimum connections
      idleTimeoutMillis: 2000,    // Close idle connections after 2 seconds
      connectionTimeoutMillis: 2000, // Fast timeout
            
      // Memory optimization settings
      application_name: 'devops_emergency',
      keepAlive: false,           // Disable keepalive
      statement_timeout: 15000,   // 15 second query timeout
      query_timeout: 15000,       // Query timeout
      
      ssl: process.env.POSTGRES_SSL === 'require' ? {
        rejectUnauthorized: false
      } : false,
    })

    // Memory monitoring on connections
    pool.on('connect', () => {
      const memUsage = getMemoryUsage()
      console.log(`[v0] DB connected - Memory: ${memUsage.toFixed(1)}%`)
    })

    pool.on('remove', () => {
      console.log("[v0] DB connection removed - forcing GC")
      // Aggressive garbage collection
      if (global.gc) {
        global.gc()
        setTimeout(() => {
          if (global.gc) global.gc()
        }, 100)
      }
    })

    pool.on('error', (err: Error) => {
    console.error("[v0] Database pool error:", err)
    
    // DON'T call emergencyCleanup here - just clean up the pool
    if (pool) {
      pool.end().catch(console.error)
      pool = null
    }
    
    // Stop memory monitoring to prevent cascading failures
    if (memoryMonitorInterval) {
      clearInterval(memoryMonitorInterval)
      memoryMonitorInterval = null
    }
  })

    console.log("[v0] Database connection pool created with emergency memory settings")
  } catch (error) {
    console.error("[v0] Failed to create postgres connection pool:", error)
    pool = null
  }
}

// CRITICAL: Memory-protected query function
export async function query<T = any>(text: string, params?: any[]): Promise<QueryResponse<T>> {
  // Check memory BEFORE any database operation
  const memUsage = getMemoryUsage()
  
  if (memUsage > 97) {
    console.error(`[AUTH] Failed to log security event: System memory critically low - query rejected`)
    throw new Error("System memory critically low - query rejected")
  }
  
  if (memUsage > 95) {
    console.warn(`[v0] High memory usage: ${memUsage.toFixed(1)}% - performing cleanup`)
    if (global.gc) global.gc()
  }

  const queryPreview = typeof text === "string" && text ? text.substring(0, 50) : "Invalid query"
  console.log("[v0] Database query:", queryPreview)

  if (config.isBuildTime) {
    console.warn("[v0] Skipping database query during build time")
    return { rows: [], rowCount: 0 }
  }

  if (config.missingEnvVars.length > 0) {
    throw new Error(`Database not available - missing: ${config.missingEnvVars.join(", ")}`)
  }

  if (!pool) {
    throw new Error("Database connection pool not initialized")
  }

  let client: PoolClient | null = null

  try {
    // Get client with timeout
    const clientPromise = pool.connect()
    const timeoutPromise = new Promise<never>((_, reject) => 
      setTimeout(() => reject(new Error('Database connection timeout')), 3000)
    )
    
    client = await Promise.race([clientPromise, timeoutPromise])
    
    // Set aggressive timeout on client
    await client.query('SET statement_timeout = 15000')
    
    const result = await client.query(text, params)
    
    return {
      rows: result.rows as T[],
      rowCount: result.rowCount || 0,
    }

  } catch (error) {
    console.error("[v0] Database query failed:", error)
    throw error
  } finally {
    // Always release client
    if (client) {
      client.release()
    }
    
    // Force cleanup after query
    if (global.gc) {
      setTimeout(() => {
        if (global.gc) global.gc()
      }, 50)
    }
  }
}

export async function getClient(): Promise<PoolClient | null> {
  // Memory check before getting client
  const memUsage = getMemoryUsage()
  if (memUsage > 95) {
    console.error("[v0] Memory too high for new database client")
    return null
  }

  console.log("[v0] Getting database client")
  
  if (config.isBuildTime || !pool) {
    return null
  }
  
  try {
    const client = await pool.connect()
    
    // Set aggressive timeout on client
    await client.query('SET statement_timeout = 15000')
    
    return client
  } catch (error) {
    console.error("[v0] Failed to get database client:", error)
    return null
  }
}

// Emergency health check with memory protection
export async function healthCheck(): Promise<HealthCheckResult> {
  const memUsage = getMemoryUsage()
  console.log(`[v0] Database health check starting - Memory: ${memUsage.toFixed(1)}%`)

  if (memUsage > 95) {
    return {
      healthy: false,
      error: "System memory critically low",
      memoryUsage: memUsage
    }
  }

  if (config.isBuildTime) {
    return { healthy: false, buildTime: true }
  }

  if (config.missingEnvVars.length > 0) {
    return {
      healthy: false,
      error: `Missing environment variables: ${config.missingEnvVars.join(", ")}`,
    }
  }

  if (!pool) {
    return {
      healthy: false,
      error: "Database connection pool not initialized",
    }
  }

  try {
    // Quick health check with timeout
    const healthPromise = pool.query("SELECT NOW() as current_time")
    const timeoutPromise = new Promise<never>((_, reject) => 
      setTimeout(() => reject(new Error("Health check timeout")), 2000)
    )
    
    const result = await Promise.race([healthPromise, timeoutPromise])

    console.log("[v0] Database health check success")
    return { 
      healthy: true, 
      details: result.rows[0], 
      memoryUsage: memUsage 
    }
  } catch (error) {
    console.error("[v0] Database health check failed:", error)
    return { 
      healthy: false, 
      error: error instanceof Error ? error.message : "Unknown error",
      memoryUsage: memUsage
    }
  }
}

export async function testConnection(): Promise<ConnectionTestResult> {
  const memUsage = getMemoryUsage()
  console.log(`[v0] Testing database connection - Memory: ${memUsage.toFixed(1)}%`)

  if (memUsage > 95) {
    return {
      connected: false,
      error: "System memory critically low",
      isV0Environment: config.isV0Environment
    }
  }

  if (config.isBuildTime) {
    return { 
      connected: false, 
      buildTime: true, 
      isV0Environment: config.isV0Environment 
    }
  }

  if (config.missingEnvVars.length > 0) {
    return {
      connected: false,
      error: `Missing environment variables: ${config.missingEnvVars.join(", ")}`,
      isV0Environment: true,
    }
  }

  if (!pool) {
    return {
      connected: false,
      error: "Database connection pool not initialized",
      isV0Environment: config.isV0Environment,
    }
  }

  try {
    await pool.query("SELECT 1")
    console.log("[v0] Database connection test successful")
    return { 
      connected: true, 
      isV0Environment: false
    }
  } catch (error) {
    console.error("[v0] Database connection test failed:", error)
    return {
      connected: false,
      error: error instanceof Error ? error.message : "Unknown error",
      isV0Environment: config.isV0Environment,
    }
  }
}

export async function checkSetupStatus(): Promise<SetupStatusResult> {
  const memoryUsage = getMemoryUsage()
  console.log(`[v0] [SETUP_CHECK] Starting setup status verification - Memory: ${memoryUsage.toFixed(1)}%`)

  if (memoryUsage > 95) {
    return {
      isComplete: false,
      error: "System memory critically low",
      memoryUsage
    }
  }

  // Handle build time gracefully
  if (config.isBuildTime) {
    console.log("[v0] [SETUP_CHECK] Skipping during build time")
    return { isComplete: false, buildTime: true }
  }

  if (setupStatusCache && Date.now() - setupStatusCache.timestamp < CACHE_DURATION) {
    console.log("[v0] [SETUP_CHECK] Using cached setup status:", setupStatusCache.isComplete)
    return {
      isComplete: setupStatusCache.isComplete,
      cached: true,
      timestamp: setupStatusCache.timestamp,
      memoryUsage
    }
  }

  // Check if we can connect to database
  const testResult = await testConnection()
  if (!testResult.connected) {
    console.log("[v0] [SETUP_CHECK] Database not connected - setup required")
    return {
      isComplete: false,
      databaseConnected: false,
      error: testResult.error,
      isV0Environment: testResult.isV0Environment,
      memoryUsage
    }
  }

  if (config.isV0Environment) {
    console.log("[v0] [SETUP_CHECK] V0 Environment - simulating setup complete")
    const isComplete = true // For V0 testing
    setupStatusCache = { isComplete, timestamp: Date.now() }
    return {
      isComplete,
      databaseConnected: true,
      isV0Environment: true,
      simulated: true,
      memoryUsage
    }
  }

  try {
    const result = await query<{ config_value: string }>(
      "SELECT config_value FROM app_config WHERE config_key = 'isSetupComplete'"
    )
    const isComplete = result.rows.length > 0 && result.rows[0].config_value === "true"

    console.log("[v0] [SETUP_CHECK] Setup status from database:", isComplete)

    setupStatusCache = { isComplete, timestamp: Date.now() }

    return {
      isComplete,
      databaseConnected: true,
      configValue: result.rows[0]?.config_value || null,
      rowCount: result.rows.length,
      memoryUsage
    }
  } catch (error) {
    console.error("[v0] [SETUP_CHECK] Failed to check setup status:", error)
    return {
      isComplete: false,
      databaseConnected: true,
      error: error instanceof Error ? error.message : "Unknown error",
      memoryUsage
    }
  }
}

export async function emergencyCleanup(): Promise<void> {
  if (isCleanupInProgress) {
    console.log("[v0] Emergency cleanup already in progress, skipping")
    return
  }
  
  isCleanupInProgress = true
  console.log("[v0] EMERGENCY CLEANUP: Initiating immediate memory recovery")
  
  try {
    // Stop memory monitoring first to prevent recursive calls
    if (memoryMonitorInterval) {
      clearInterval(memoryMonitorInterval)
      memoryMonitorInterval = null
      console.log("[v0] Stopped memory monitoring to prevent loops")
    }
    
    if (pool) {
      try {
        await pool.end()
        console.log("[v0] Database pool forcefully closed")
      } catch (error) {
        console.error("[v0] Error during emergency pool cleanup:", error)
      } finally {
        pool = null
      }
    }
    
    // Clear all caches
    setupStatusCache = null
    
    // Single garbage collection pass only
    if (global.gc) {
      console.log("[v0] Running single garbage collection pass")
      global.gc()
    }
    
    const finalMemUsage = getMemoryUsage()
    console.log(`[v0] Emergency cleanup complete - Memory now: ${finalMemUsage.toFixed(1)}%`)
  } finally {
    isCleanupInProgress = false
  }
}

// Fixed memory monitoring without infinite loops
function startMemoryMonitoring(): void {
  if (memoryMonitorInterval) return
  
  memoryMonitorInterval = setInterval(async () => {
    // Skip if cleanup is in progress
    if (isCleanupInProgress) return
    
    const memUsage = getMemoryUsage()
    
    // Only log every 10th check to reduce spam
    if (Date.now() % 50000 < 5000) { // Roughly every 50 seconds
      console.log(`[v0] Memory check: ${memUsage.toFixed(1)}%`)
    }
    
    // Only trigger cleanup for truly critical memory (98%+)
    if (memUsage > 98 && !isCleanupInProgress) {
      console.error(`[v0] CRITICAL MEMORY: ${memUsage.toFixed(1)}% - Initiating emergency cleanup`)
      await emergencyCleanup()
      
      // Stop monitoring after emergency cleanup
      if (memoryMonitorInterval) {
        clearInterval(memoryMonitorInterval)
        memoryMonitorInterval = null
      }
    }
  }, 10000) // Check every 10 seconds instead of 5
}

// Start monitoring in non-build environments
if (!config.isBuildTime) {
  startMemoryMonitoring()
}

// Export the pool and sql for backward compatibility
export const sql = pool
export { pool }

// Default export for compatibility
export default pool