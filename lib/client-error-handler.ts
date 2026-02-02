import { logger } from "./logger"

export interface ClientError {
  message: string
  stack?: string
  url?: string
  lineNumber?: number
  columnNumber?: number
  timestamp: string
  userAgent: string
  userId?: string
}

class ClientErrorHandler {
  private errorQueue: ClientError[] = []
  private isOnline = true
  private maxQueueSize = 50
  private initialized = false

  constructor() {
    if (typeof window !== "undefined") {
      this.setupGlobalErrorHandlers()
      this.setupOnlineStatusTracking()
      this.initialized = true
    }
  }

  private setupGlobalErrorHandlers() {
    if (typeof window === "undefined") return

    // Handle JavaScript errors
    window.addEventListener("error", (event) => {
      this.handleError({
        message: event.message,
        stack: event.error?.stack,
        url: event.filename,
        lineNumber: event.lineno,
        columnNumber: event.colno,
        timestamp: new Date().toISOString(),
        userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "Unknown",
      })
    })

    // Handle unhandled promise rejections
    window.addEventListener("unhandledrejection", (event) => {
      this.handleError({
        message: `Unhandled Promise Rejection: ${event.reason}`,
        stack: event.reason?.stack,
        timestamp: new Date().toISOString(),
        userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "Unknown",
      })
    })

    // Handle React errors (if not caught by error boundaries)
    const originalConsoleError = console.error
    console.error = (...args) => {
      // Skip handling if we're already in an error state to prevent recursion
      if (this.isHandlingError) {
        originalConsoleError.apply(console, args)
        return
      }

      if (args[0]?.includes?.("React") || args[0]?.includes?.("Warning")) {
        this.isHandlingError = true
        try {
          // Safely convert arguments to string to avoid circular reference issues
          const message = this.safeArgsToString(args)
          this.handleError({
            message,
            timestamp: new Date().toISOString(),
            userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "Unknown",
          })
        } catch (error) {
          // If error handling itself fails, just log to original console.error
          originalConsoleError.call(console, "Error in client error handler:", error)
        } finally {
          this.isHandlingError = false
        }
      }
      originalConsoleError.apply(console, args)
    }
  }

  private isHandlingError = false

  // Safely convert arguments to string to avoid circular references and stack overflow
  private safeArgsToString(args: any[]): string {
    try {
      return args
        .map((arg) => {
          if (arg === null) return "null"
          if (arg === undefined) return "undefined"
          if (typeof arg === "string") return arg
          if (typeof arg === "number" || typeof arg === "boolean") return String(arg)
          
          // Handle objects safely to avoid circular references
          if (typeof arg === "object") {
            try {
              // Try JSON.stringify first
              return JSON.stringify(arg, null, 0)
            } catch {
              // If that fails (circular reference), use toString or a fallback
              try {
                return arg.toString()
              } catch {
                return "[Object]"
              }
            }
          }
          
          return String(arg)
        })
        .join(" ")
    } catch (error) {
      // Ultimate fallback - return a safe string
      return "Error converting arguments to string"
    }
  }

  private setupOnlineStatusTracking() {
    if (typeof window === "undefined") return

    window.addEventListener("online", () => {
      this.isOnline = true
      this.flushErrorQueue()
    })

    window.addEventListener("offline", () => {
      this.isOnline = false
    })
  }

  private handleError(error: ClientError) {
    if (!this.initialized) return

    // Log locally (but safely to avoid recursion)
    try {
      logger.error("Client-side error occurred", error)
    } catch (logError) {
      // If logging itself causes issues, skip it
    }

    // Add to queue for server reporting
    this.errorQueue.push(error)

    // Limit queue size
    if (this.errorQueue.length > this.maxQueueSize) {
      this.errorQueue.shift()
    }

    // Try to send immediately if online
    if (this.isOnline) {
      this.flushErrorQueue()
    }
  }

  private async flushErrorQueue() {
    if (!this.initialized || this.errorQueue.length === 0) return

    const errorsToSend = [...this.errorQueue]
    this.errorQueue = []

    try {
      await fetch("/api/client-errors", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ errors: errorsToSend }),
      })
    } catch (error) {
      // If sending fails, add errors back to queue
      this.errorQueue.unshift(...errorsToSend)
      try {
        logger.warn("Failed to send client errors to server", { error })
      } catch {
        // If logging fails, just continue silently
      }
    }
  }

  public reportError(error: Error, context?: Record<string, any>) {
    if (!this.initialized) return

    this.handleError({
      message: error.message,
      stack: error.stack,
      timestamp: new Date().toISOString(),
      userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "Unknown",
      ...context,
    })
  }

  public setUserId(userId: string) {
    if (!this.initialized) return

    // Update all queued errors with user ID
    this.errorQueue.forEach((error) => {
      error.userId = userId
    })
  }
}

export const clientErrorHandler = typeof window !== "undefined" ? new ClientErrorHandler() : null

// Hook for React components
export function useErrorHandler() {
  return {
    reportError: clientErrorHandler?.reportError.bind(clientErrorHandler) || (() => {}),
    setUserId: clientErrorHandler?.setUserId.bind(clientErrorHandler) || (() => {}),
  }
}