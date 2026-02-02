import type { NextRequest } from "next/server"
import { ValidationError, handleApiError, createRequestContext } from "@/lib/api-error-handler"

export const dynamic = "force-dynamic"

export async function POST(request: NextRequest) {
  const context = createRequestContext(request)

  try {
    // Simulate validation error
    throw new ValidationError("Email is required", "email")
  } catch (error) {
    return handleApiError(error, context)
  }
}
