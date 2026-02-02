import { type NextRequest, NextResponse } from "next/server"
import { verifyCleanup } from "@/test/selective-cleanup"
import { handleApiError, createRequestContext } from "@/lib/api-error-handler"

export async function GET(request: NextRequest) {
  const context = createRequestContext(request, "GET /api/test-data/verify-cleanup")

  try {
    const result = await verifyCleanup()
    return NextResponse.json(result)
  } catch (error) {
    return handleApiError(error, context)
  }
}
