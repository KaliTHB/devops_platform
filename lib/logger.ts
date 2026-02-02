import crypto from "crypto"

export interface LogContext {
  userId?: string
  requestId?: string
  userAgent?: string
  ip?: string
  method?: string
  url?: string
  timestamp?: string
  [key: string]: any
}

export interface ErrorDetails {
  message: string
  stack?: string
  code?: string
  statusCode?: number
  context?: LogContext
}

// Added comprehensive log levels and structured logging
export type LogLevel = "debug" | "info" | "warn" | "error" | "critical"

export interface LogEntry {
  timestamp: string
  level: LogLevel
  message: string
  context?: LogContext
  error?: ErrorDetails
  metadata?: Record<string, any>
}

class Logger {
  private logLevel: LogLevel = process.env.NODE_ENV === "production" ? "info" : "debug"

  private shouldLog(level: LogLevel): boolean {
    const levels: Record<LogLevel, number> = {
      debug: 0,
      info: 1,
      warn: 2,
      error: 3,
      critical: 4,
    }
    return levels[level] >= levels[this.logLevel]
  }

  private createLogEntry(
    level: LogLevel,
    message: string,
    context?: LogContext,
    error?: Error | ErrorDetails,
    metadata?: Record<string, any>,
  ): LogEntry {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      context,
      metadata,
    }

    if (error) {
      if (error instanceof Error) {
        entry.error = {
          message: error.message,
          stack: error.stack,
          code: (error as any).code,
        }
      } else {
        entry.error = error
      }
    }

    return entry
  }

  private formatMessage(entry: LogEntry): string {
    const contextStr = entry.context ? ` | Context: ${JSON.stringify(entry.context)}` : ""
    const metadataStr = entry.metadata ? ` | Metadata: ${JSON.stringify(entry.metadata)}` : ""
    const errorStr = entry.error
      ? ` | Error: ${entry.error.message}${entry.error.stack ? ` | Stack: ${entry.error.stack}` : ""}`
      : ""

    return `[${entry.timestamp}] ${entry.level.toUpperCase()}: ${entry.message}${contextStr}${metadataStr}${errorStr}`
  }

  private writeLog(entry: LogEntry): void {
    if (!this.shouldLog(entry.level)) return

    const formattedMessage = this.formatMessage(entry)

    // Console output with appropriate method
    switch (entry.level) {
      case "debug":
        console.debug(formattedMessage)
        break
      case "info":
        console.log(formattedMessage)
        break
      case "warn":
        console.warn(formattedMessage)
        break
      case "error":
      case "critical":
        console.error(formattedMessage)
        break
    }

    // In production, you could send to external logging service here
    if (process.env.NODE_ENV === "production" && entry.level === "critical") {
      this.sendToExternalService(entry)
    }
  }

  private async sendToExternalService(entry: LogEntry): Promise<void> {
    // Placeholder for external logging service integration
    // Could integrate with services like Sentry, LogRocket, DataDog, etc.
    try {
      // Example: await fetch('/api/logs', { method: 'POST', body: JSON.stringify(entry) })
    } catch (error) {
      console.error("Failed to send log to external service:", error)
    }
  }

  debug(message: string, context?: LogContext, metadata?: Record<string, any>): void {
    const entry = this.createLogEntry("debug", message, context, undefined, metadata)
    this.writeLog(entry)
  }

  info(message: string, context?: LogContext, metadata?: Record<string, any>): void {
    const entry = this.createLogEntry("info", message, context, undefined, metadata)
    this.writeLog(entry)
  }

  warn(message: string, context?: LogContext, metadata?: Record<string, any>): void {
    const entry = this.createLogEntry("warn", message, context, undefined, metadata)
    this.writeLog(entry)
  }

  error(message: string, error?: Error | ErrorDetails, context?: LogContext, metadata?: Record<string, any>): void {
    const entry = this.createLogEntry("error", message, context, error, metadata)
    this.writeLog(entry)
  }

  critical(message: string, error?: Error | ErrorDetails, context?: LogContext, metadata?: Record<string, any>): void {
    const entry = this.createLogEntry("critical", message, context, error, metadata)
    this.writeLog(entry)
  }

  // Added performance monitoring methods
  startTimer(label: string, context?: LogContext): () => void {
    const startTime = performance.now()
    const startEntry = this.createLogEntry("debug", `Timer started: ${label}`, context, undefined, { startTime })
    this.writeLog(startEntry)

    return () => {
      const endTime = performance.now()
      const duration = endTime - startTime
      const endEntry = this.createLogEntry("info", `Timer completed: ${label}`, context, undefined, {
        startTime,
        endTime,
        duration: `${duration.toFixed(2)}ms`,
      })
      this.writeLog(endEntry)
    }
  }

  // Added audit logging method
  audit(action: string, resource: string, userId?: string, details?: Record<string, any>, context?: LogContext): void {
    const auditEntry = this.createLogEntry("info", `Audit: ${action}`, context, undefined, {
      action,
      resource,
      userId,
      details,
      auditLog: true,
    })
    this.writeLog(auditEntry)
  }
}

export const logger = new Logger()

// Enhanced request context creation with more metadata
export function createRequestContext(request: Request, userId?: string): LogContext {
  return {
    requestId: crypto.randomUUID(),
    userAgent: request.headers.get("user-agent") || "unknown",
    ip: request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "unknown",
    method: request.method,
    url: request.url,
    userId,
    timestamp: new Date().toISOString(),
  }
}

// Added performance monitoring utilities
export function withPerformanceLogging<T extends (...args: any[]) => any>(
  fn: T,
  label: string,
  context?: LogContext,
): T {
  return ((...args: any[]) => {
    const stopTimer = logger.startTimer(label, context)
    try {
      const result = fn(...args)
      if (result instanceof Promise) {
        return result.finally(stopTimer)
      }
      stopTimer()
      return result
    } catch (error) {
      stopTimer()
      throw error
    }
  }) as T
}
