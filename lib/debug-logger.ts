export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
  CRITICAL = 4,
}

export interface LogEntry {
  id: string
  timestamp: Date
  level: LogLevel
  category: string
  message: string
  context?: Record<string, any>
  error?: Error
  stackTrace?: string
  sessionId?: string
  userId?: string
  requestId?: string
}

export interface DebugSession {
  id: string
  title: string
  startTime: Date
  endTime?: Date
  logs: LogEntry[]
  status: "active" | "completed" | "failed"
  metadata?: Record<string, any>
}

class DebugLogger {
  private logs: LogEntry[] = []
  private sessions: Map<string, DebugSession> = new Map()
  private logLevel: LogLevel = LogLevel.INFO
  private maxLogs = 10000
  private callbacks: Set<(entry: LogEntry) => void> = new Set()

  constructor() {
    // Set log level from environment
    const envLogLevel = process.env.DEBUG_LOG_LEVEL?.toLowerCase()
    switch (envLogLevel) {
      case "debug":
        this.logLevel = LogLevel.DEBUG
        break
      case "info":
        this.logLevel = LogLevel.INFO
        break
      case "warn":
        this.logLevel = LogLevel.WARN
        break
      case "error":
        this.logLevel = LogLevel.ERROR
        break
      case "critical":
        this.logLevel = LogLevel.CRITICAL
        break
    }
  }

  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2)
  }

  private shouldLog(level: LogLevel): boolean {
    return level >= this.logLevel
  }

  private createLogEntry(
    level: LogLevel,
    category: string,
    message: string,
    context?: Record<string, any>,
    error?: Error,
    sessionId?: string,
    userId?: string,
    requestId?: string,
  ): LogEntry {
    const entry: LogEntry = {
      id: this.generateId(),
      timestamp: new Date(),
      level,
      category,
      message,
      context,
      error,
      stackTrace: error?.stack,
      sessionId,
      userId,
      requestId,
    }

    return entry
  }

  private addLog(entry: LogEntry): void {
    if (!this.shouldLog(entry.level)) return

    this.logs.push(entry)

    // Add to session if specified
    if (entry.sessionId) {
      const session = this.sessions.get(entry.sessionId)
      if (session) {
        session.logs.push(entry)
      }
    }

    // Trim logs if exceeding max
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(-this.maxLogs)
    }

    // Console output with formatting
    this.outputToConsole(entry)

    // Notify callbacks
    this.callbacks.forEach((callback) => {
      try {
        callback(entry)
      } catch (error) {
        console.error("Debug logger callback error:", error)
      }
    })
  }

  private outputToConsole(entry: LogEntry): void {
    const timestamp = entry.timestamp.toISOString()
    const levelStr = LogLevel[entry.level].padEnd(8)
    const category = entry.category.padEnd(15)

    let output = `[${timestamp}] ${levelStr} ${category} ${entry.message}`

    if (entry.context && Object.keys(entry.context).length > 0) {
      output += `\n  Context: ${JSON.stringify(entry.context, null, 2)}`
    }

    if (entry.error) {
      output += `\n  Error: ${entry.error.message}`
      if (entry.stackTrace) {
        output += `\n  Stack: ${entry.stackTrace}`
      }
    }

    switch (entry.level) {
      case LogLevel.DEBUG:
        console.debug(output)
        break
      case LogLevel.INFO:
        console.info(output)
        break
      case LogLevel.WARN:
        console.warn(output)
        break
      case LogLevel.ERROR:
      case LogLevel.CRITICAL:
        console.error(output)
        break
    }
  }

  // Public logging methods
  debug(
    category: string,
    message: string,
    context?: Record<string, any>,
    sessionId?: string,
    userId?: string,
    requestId?: string,
  ): void {
    const entry = this.createLogEntry(
      LogLevel.DEBUG,
      category,
      message,
      context,
      undefined,
      sessionId,
      userId,
      requestId,
    )
    this.addLog(entry)
  }

  info(
    category: string,
    message: string,
    context?: Record<string, any>,
    sessionId?: string,
    userId?: string,
    requestId?: string,
  ): void {
    const entry = this.createLogEntry(
      LogLevel.INFO,
      category,
      message,
      context,
      undefined,
      sessionId,
      userId,
      requestId,
    )
    this.addLog(entry)
  }

  warn(
    category: string,
    message: string,
    context?: Record<string, any>,
    sessionId?: string,
    userId?: string,
    requestId?: string,
  ): void {
    const entry = this.createLogEntry(
      LogLevel.WARN,
      category,
      message,
      context,
      undefined,
      sessionId,
      userId,
      requestId,
    )
    this.addLog(entry)
  }

  error(
    category: string,
    message: string,
    error?: Error,
    context?: Record<string, any>,
    sessionId?: string,
    userId?: string,
    requestId?: string,
  ): void {
    const entry = this.createLogEntry(LogLevel.ERROR, category, message, context, error, sessionId, userId, requestId)
    this.addLog(entry)
  }

  critical(
    category: string,
    message: string,
    error?: Error,
    context?: Record<string, any>,
    sessionId?: string,
    userId?: string,
    requestId?: string,
  ): void {
    const entry = this.createLogEntry(
      LogLevel.CRITICAL,
      category,
      message,
      context,
      error,
      sessionId,
      userId,
      requestId,
    )
    this.addLog(entry)
  }

  // Session management
  startSession(id: string, title: string, metadata?: Record<string, any>): DebugSession {
    const session: DebugSession = {
      id,
      title,
      startTime: new Date(),
      logs: [],
      status: "active",
      metadata,
    }

    this.sessions.set(id, session)
    this.info("SESSION", `Started debug session: ${title}`, { sessionId: id, metadata }, id)

    return session
  }

  endSession(id: string, status: "completed" | "failed" = "completed"): DebugSession | undefined {
    const session = this.sessions.get(id)
    if (!session) return undefined

    session.endTime = new Date()
    session.status = status

    const duration = session.endTime.getTime() - session.startTime.getTime()
    this.info(
      "SESSION",
      `Ended debug session: ${session.title}`,
      {
        sessionId: id,
        status,
        duration: `${duration}ms`,
        logCount: session.logs.length,
      },
      id,
    )

    return session
  }

  getSession(id: string): DebugSession | undefined {
    return this.sessions.get(id)
  }

  getAllSessions(): DebugSession[] {
    return Array.from(this.sessions.values())
  }

  // Query methods
  getLogs(filter?: {
    level?: LogLevel
    category?: string
    sessionId?: string
    userId?: string
    since?: Date
    limit?: number
  }): LogEntry[] {
    let filteredLogs = [...this.logs]

    if (filter) {
      if (filter.level !== undefined) {
        filteredLogs = filteredLogs.filter((log) => log.level >= filter.level!)
      }
      if (filter.category) {
        filteredLogs = filteredLogs.filter((log) => log.category === filter.category)
      }
      if (filter.sessionId) {
        filteredLogs = filteredLogs.filter((log) => log.sessionId === filter.sessionId)
      }
      if (filter.userId) {
        filteredLogs = filteredLogs.filter((log) => log.userId === filter.userId)
      }
      if (filter.since) {
        filteredLogs = filteredLogs.filter((log) => log.timestamp >= filter.since!)
      }
      if (filter.limit) {
        filteredLogs = filteredLogs.slice(-filter.limit)
      }
    }

    return filteredLogs
  }

  // Callback management
  onLog(callback: (entry: LogEntry) => void): () => void {
    this.callbacks.add(callback)
    return () => this.callbacks.delete(callback)
  }

  // Utility methods
  clearLogs(): void {
    this.logs = []
    this.info("SYSTEM", "Debug logs cleared")
  }

  clearSessions(): void {
    this.sessions.clear()
    this.info("SYSTEM", "Debug sessions cleared")
  }

  getStats(): {
    totalLogs: number
    activeSessions: number
    logsByLevel: Record<string, number>
    logsByCategory: Record<string, number>
  } {
    const logsByLevel: Record<string, number> = {}
    const logsByCategory: Record<string, number> = {}

    this.logs.forEach((log) => {
      const levelName = LogLevel[log.level]
      logsByLevel[levelName] = (logsByLevel[levelName] || 0) + 1
      logsByCategory[log.category] = (logsByCategory[log.category] || 0) + 1
    })

    const activeSessions = Array.from(this.sessions.values()).filter((s) => s.status === "active").length

    return {
      totalLogs: this.logs.length,
      activeSessions,
      logsByLevel,
      logsByCategory,
    }
  }

  // Performance monitoring
  time(label: string, category = "PERFORMANCE", sessionId?: string): () => void {
    const startTime = Date.now()
    this.debug(category, `Timer started: ${label}`, { label, startTime }, sessionId)

    return () => {
      const endTime = Date.now()
      const duration = endTime - startTime
      this.info(category, `Timer ended: ${label}`, { label, startTime, endTime, duration: `${duration}ms` }, sessionId)
    }
  }

  // Memory usage tracking
  logMemoryUsage(category = "MEMORY", sessionId?: string): void {
    if (typeof process !== "undefined" && process.memoryUsage) {
      const usage = process.memoryUsage()
      this.info(
        category,
        "Memory usage snapshot",
        {
          rss: `${Math.round(usage.rss / 1024 / 1024)}MB`,
          heapTotal: `${Math.round(usage.heapTotal / 1024 / 1024)}MB`,
          heapUsed: `${Math.round(usage.heapUsed / 1024 / 1024)}MB`,
          external: `${Math.round(usage.external / 1024 / 1024)}MB`,
        },
        sessionId,
      )
    }
  }
}

// Global debug logger instance
export const debugLogger = new DebugLogger()

// Convenience functions
export const debug = debugLogger.debug.bind(debugLogger)
export const info = debugLogger.info.bind(debugLogger)
export const warn = debugLogger.warn.bind(debugLogger)
export const error = debugLogger.error.bind(debugLogger)
export const critical = debugLogger.critical.bind(debugLogger)

export const logger = {
  debug: (message: string, error?: Error, context?: Record<string, any>) => {
    debugLogger.debug(context?.endpoint || "API", message, context)
  },
  info: (message: string, error?: Error, context?: Record<string, any>) => {
    debugLogger.info(context?.endpoint || "API", message, context)
  },
  warn: (message: string, error?: Error, context?: Record<string, any>) => {
    debugLogger.warn(context?.endpoint || "API", message, context)
  },
  error: (message: string, error?: Error, context?: Record<string, any>) => {
    debugLogger.error(context?.endpoint || "API", message, error, context)
  }
}
