import { type NextRequest, NextResponse } from "next/server"
import { cleanupTestData } from "@/test/cleanup-test-data"
import { handleApiError, createRequestContext } from "@/lib/api-error-handler"

export async function POST(request: NextRequest) {
  const context = createRequestContext(request, "POST /api/test-data/cleanup")

  try {
    const result = await cleanupTestData()
    return NextResponse.json(result)
  } catch (error) {
    return handleApiError(error, context)
  }
}
