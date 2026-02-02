import { NextResponse, type NextRequest } from "next/server"
import { logger, type LogContext, createRequestContext } from "./logger"
import crypto from "crypto"
import { toError } from "./error-utils"

export interface ApiError extends Error {
  statusCode?: number
  code?: string
  context?: LogContext
}

export class ValidationError extends Error {
  statusCode = 400
  code = "VALIDATION_ERROR"

  constructor(
    message: string,
    public field?: string,
  ) {
    super(message)
    this.name = "ValidationError"
  }
}

export class NotFoundError extends Error {
  statusCode = 404
  code = "NOT_FOUND"

  constructor(resource: string) {
    super(`${resource} not found`)
    this.name = "NotFoundError"
  }
}

export class UnauthorizedError extends Error {
  statusCode = 401
  code = "UNAUTHORIZED"

  constructor(message = "Unauthorized access") {
    super(message)
    this.name = "UnauthorizedError"
  }
}

export class DatabaseError extends Error {
  statusCode = 500
  code = "DATABASE_ERROR"

  constructor(
    message: string,
    public originalError?: Error,
  ) {
    super(message)
    this.name = "DatabaseError"
  }
}

export class ForbiddenError extends Error {
  statusCode = 403
  code = "FORBIDDEN"

  constructor(message = "Access forbidden") {
    super(message)
    this.name = "ForbiddenError"
  }
}

export class ConflictError extends Error {
  statusCode = 409
  code = "CONFLICT"

  constructor(message: string) {
    super(message)
    this.name = "ConflictError"
  }
}

export class RateLimitError extends Error {
  statusCode = 429
  code = "RATE_LIMIT_EXCEEDED"

  constructor(message = "Rate limit exceeded") {
    super(message)
    this.name = "RateLimitError"
  }
}

// Re-export createRequestContext from logger for convenience
export { createRequestContext }

export function handleApiError(error: unknown, context?: LogContext): NextResponse {
  const errorId = crypto.randomUUID()
  const enhancedContext = { ...context, errorId }

  if (error instanceof Error) {
    logger.error("API Error occurred", error, enhancedContext, {
      errorType: error.constructor.name,
      stack: error.stack,
    })
  } else {
    logger.error("Unknown API Error", { message: String(error) }, enhancedContext)
  }

  if (error instanceof ValidationError) {
    return NextResponse.json(
      {
        error: error.message,
        code: error.code,
        field: error.field,
        errorId,
        success: false,
      },
      { status: error.statusCode },
    )
  }

  if (error instanceof UnauthorizedError) {
    return NextResponse.json(
      {
        error: error.message,
        code: error.code,
        errorId,
        success: false,
      },
      { status: error.statusCode },
    )
  }

  if (error instanceof NotFoundError) {
    return NextResponse.json(
      {
        error: error.message,
        code: error.code,
        errorId,
        success: false,
      },
      { status: error.statusCode },
    )
  }

  if (error instanceof DatabaseError) {
    return NextResponse.json(
      {
        error: error.message,
        code: error.code,
        errorId,
        success: false,
      },
      { status: error.statusCode },
    )
  }

  if (error instanceof ForbiddenError) {
    return NextResponse.json(
      {
        error: error.message,
        code: error.code,
        errorId,
        success: false,
      },
      { status: error.statusCode },
    )
  }

  if (error instanceof ConflictError) {
    return NextResponse.json(
      {
        error: error.message,
        code: error.code,
        errorId,
        success: false,
      },
      { status: error.statusCode },
    )
  }

  if (error instanceof RateLimitError) {
    return NextResponse.json(
      {
        error: error.message,
        code: error.code,
        errorId,
        success: false,
      },
      { status: error.statusCode },
    )
  }

  // Generic error handling
  const apiError = error as ApiError
  const statusCode = apiError.statusCode || 500
  const message =
    process.env.NODE_ENV === "production" ? "Internal server error" : apiError.message || "Unknown error occurred"

  return NextResponse.json(
    {
      error: message,
      code: apiError.code || "INTERNAL_ERROR",
      errorId,
      success: false,
    },
    { status: statusCode },
  )
}

export function withErrorHandler<T extends any[]>(
  handler: (request: NextRequest, ...args: T) => Promise<NextResponse>,
) {
  return async (request: NextRequest, ...args: T): Promise<NextResponse> => {
    const context = createRequestContext(request)

    // Log incoming request
    logger.info("API Request received", context, {
      method: request.method,
      url: request.url,
      headers: Object.fromEntries(request.headers.entries()),
    })

    const stopTimer = logger.startTimer(`${request.method} ${request.url}`, context)

    try {
      const response = await handler(request, ...args)

      // Log successful response
      logger.info("API Request completed successfully", context, {
        status: response.status,
        statusText: response.statusText,
      })

      stopTimer()
      return response
    } catch (error) {
      stopTimer()
      logger.warn("API Request failed", context, {
        error: error instanceof Error ? error.message : String(error),
      })
      return handleApiError(error, context)
    }
  }
}

export function withDatabaseErrorHandling<T extends (...args: any[]) => Promise<any>>(
  operation: T,
  operationName: string,
): T {
  return (async (...args: any[]) => {
    try {
      logger.debug(`Database operation started: ${operationName}`)
      const result = await operation(...args)
      logger.debug(`Database operation completed: ${operationName}`)
      return result
    } catch (error) {
      logger.error(`Database operation failed: ${operationName}`, toError(error))
      throw new DatabaseError(`Failed to ${operationName}`, toError(error))
    }
  }) as T
}
