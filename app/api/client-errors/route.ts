import { type NextRequest, NextResponse } from "next/server"
import { createRequestContext, withErrorHandler, ValidationError } from "@/lib/api-error-handler"
import { logger } from "@/lib/logger"

export const POST = withErrorHandler(async (request: NextRequest) => {
  const context = createRequestContext(request)

  const body = await request.json().catch((error) => {
    const errorObj = error instanceof Error ? error : new Error(String(error))
    logger.error("Invalid JSON in client error report", errorObj, context)
    throw new ValidationError("Invalid JSON in request body")
  })

  const { errors } = body

  if (!Array.isArray(errors)) {
    throw new ValidationError("Errors must be an array", "errors")
  }

  // Log each client error
  for (const error of errors) {
    // Create a proper Error object if we have the message
    const errorObj = error.message ? new Error(error.message) : undefined
    
    //  FIXED: Move client error details to metadata parameter
    logger.error(
      "Client-side error reported",
      errorObj,
      {
        ...context,
        clientError: true,
        timestamp: error.timestamp,
      },
      {
        // Client-specific error details go in metadata
        message: error.message,
        stack: error.stack,
        url: error.url,
        lineNumber: error.lineNumber,
        columnNumber: error.columnNumber,
        userAgent: error.userAgent,
        userId: error.userId,
      }
    )
  }

  logger.info("Client errors processed", { ...context, errorCount: errors.length })

  return NextResponse.json({ success: true, processed: errors.length })
})