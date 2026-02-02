import type { NextRequest } from "next/server"
import { UnauthorizedError, handleApiError, createRequestContext } from "@/lib/api-error-handler"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  const context = createRequestContext(request)

  try {
    // Simulate unauthorized error
    throw new UnauthorizedError("Invalid authentication token")
  } catch (error) {
    return handleApiError(error, context)
  }
}
