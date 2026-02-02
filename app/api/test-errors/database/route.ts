import type { NextRequest } from "next/server"
import { DatabaseError, handleApiError, createRequestContext } from "@/lib/api-error-handler"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  const context = createRequestContext(request)

  try {
    // Simulate database error
    const originalError = new Error("Connection timeout after 30 seconds")
    throw new DatabaseError("Failed to connect to database", originalError)
  } catch (error) {
    return handleApiError(error, context)
  }
}
