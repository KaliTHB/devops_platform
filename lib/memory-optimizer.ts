// lib/memory-optimizer.ts
export class MemoryOptimizer {
  private static instance: MemoryOptimizer
  private memoryPressureThreshold = 85 // Start cleanup at 85%
  private criticalMemoryThreshold = 90 // Emergency cleanup at 90%

  static getInstance(): MemoryOptimizer {
    if (!MemoryOptimizer.instance) {
      MemoryOptimizer.instance = new MemoryOptimizer()
    }
    return MemoryOptimizer.instance
  }

  getCurrentMemoryUsage(): number {
    const memUsage = process.memoryUsage()
    const heapUsedMB = memUsage.heapUsed / 1024 / 1024
    const heapTotalMB = memUsage.heapTotal / 1024 / 1024
    return (heapUsedMB / heapTotalMB) * 100
  }

  async performEmergencyCleanup(): Promise<void> {
    console.log('[MEMORY] Starting emergency memory cleanup')
    
    // Force garbage collection if available
    if (global.gc) {
      console.log('[MEMORY] Running manual garbage collection')
      global.gc()
    }
    
    // Clear Node.js caches
    if (require.cache) {
      const cacheSize = Object.keys(require.cache).length
      console.log(`[MEMORY] Clearing ${cacheSize} cached modules`)
      
      // Only clear non-core modules to avoid breaking the app
      Object.keys(require.cache).forEach(key => {
        if (!key.includes('node_modules') && !key.includes('/lib/')) {
          delete require.cache[key]
        }
      })
    }

    // Force immediate cleanup
    await new Promise(resolve => setTimeout(resolve, 100))
    
    const newUsage = this.getCurrentMemoryUsage()
    console.log(`[MEMORY] Cleanup complete. Memory usage: ${newUsage.toFixed(1)}%`)
  }

  async checkAndOptimize(): Promise<boolean> {
    const currentUsage = this.getCurrentMemoryUsage()
    
    if (currentUsage > this.criticalMemoryThreshold) {
      console.warn(`[MEMORY] CRITICAL: Memory usage at ${currentUsage.toFixed(1)}%`)
      await this.performEmergencyCleanup()
      return true
    } else if (currentUsage > this.memoryPressureThreshold) {
      console.warn(`[MEMORY] WARNING: Memory usage at ${currentUsage.toFixed(1)}%`)
      // Lighter cleanup
      if (global.gc) global.gc()
      return true
    }
    
    return false
  }
}

// lib/optimized-postgres.ts
import { Pool, PoolClient } from 'pg'

class OptimizedPostgresPool {
  private pool: Pool | null = null
  private readonly maxConnections = 5 // Reduced from 10-20
  private readonly idleTimeout = 10000 // Reduced to 10 seconds
  private connectionCount = 0

  createPool(): Pool {
    if (this.pool) {
      return this.pool
    }

    console.log('[DB] Creating optimized connection pool')
    
    this.pool = new Pool({
      connectionString: process.env.DATABASE_URL || process.env.POSTGRES_URL,
      
      // CRITICAL: Reduced connection limits for memory optimization
      max: this.maxConnections,           // Max 5 connections instead of 10-20
      min: 1,                            // Minimum 1 connection
      idleTimeoutMillis: this.idleTimeout, // Close idle connections quickly
      connectionTimeoutMillis: 5000,      // Timeout faster
      
      // Additional memory optimizations
      application_name: 'devops_platform_optimized',
      keepAlive: false,                   // Disable keepalive to reduce overhead
      
      // SSL settings (if needed)
      ssl: process.env.POSTGRES_SSL === 'true' ? {
        rejectUnauthorized: false
      } : false
    })

    // Monitor connection events
    this.pool.on('connect', (client) => {
      this.connectionCount++
      console.log(`[DB] Connection established. Active: ${this.connectionCount}`)
    })

    this.pool.on('remove', (client) => {
      this.connectionCount--
      console.log(`[DB] Connection removed. Active: ${this.connectionCount}`)
    })

    this.pool.on('error', (err) => {
      console.error('[DB] Pool error:', err)
      // Force pool recreation on error
      this.destroyPool()
    })

    return this.pool
  }

  async destroyPool(): Promise<void> {
    if (this.pool) {
      console.log('[DB] Destroying connection pool')
      await this.pool.end()
      this.pool = null
      this.connectionCount = 0
    }
  }

  async query(text: string, params?: any[]) {
    const pool = this.createPool()
    
    // Check memory before query
    const memoryOptimizer = MemoryOptimizer.getInstance()
    await memoryOptimizer.checkAndOptimize()
    
    try {
      const result = await pool.query(text, params)
      return {
        rows: result.rows,
        rowCount: result.rowCount || 0
      }
    } catch (error) {
      console.error('[DB] Query failed:', error)
      throw error
    }
  }

  async getClient(): Promise<PoolClient | null> {
    try {
      const pool = this.createPool()
      return await pool.connect()
    } catch (error) {
      console.error('[DB] Failed to get client:', error)
      return null
    }
  }

  getConnectionCount(): number {
    return this.connectionCount
  }
}

// Export singleton instance
export const optimizedPool = new OptimizedPostgresPool()
export const query = optimizedPool.query.bind(optimizedPool)
export const getClient = optimizedPool.getClient.bind(optimizedPool)

// Enhanced memory monitoring
export class DatabaseMemoryMonitor {
  private static checkInterval: NodeJS.Timeout | null = null

  static startMonitoring() {
    if (this.checkInterval) return

    console.log('[DB_MONITOR] Starting database memory monitoring')
    
    this.checkInterval = setInterval(async () => {
      const memoryOptimizer = MemoryOptimizer.getInstance()
      const usage = memoryOptimizer.getCurrentMemoryUsage()
      const connections = optimizedPool.getConnectionCount()
      
      console.log(`[DB_MONITOR] Memory: ${usage.toFixed(1)}%, DB Connections: ${connections}`)
      
      // If memory is still high, aggressively clean up database connections
      if (usage > 85) {
        console.warn('[DB_MONITOR] High memory detected, cleaning up DB connections')
        
        // Force close idle connections by recreating the pool
        if (connections > 2) {
          await optimizedPool.destroyPool()
        }
      }
    }, 30000) // Check every 30 seconds
  }

  static stopMonitoring() {
    if (this.checkInterval) {
      clearInterval(this.checkInterval)
      this.checkInterval = null
    }
  }
}