import { type NextRequest, NextResponse } from "next/server"
import { insertTestData } from "@/test/insert-test-data"
import { handleApiError, createRequestContext } from "@/lib/api-error-handler"

export async function POST(request: NextRequest) {
  const context = createRequestContext(request, "POST /api/test-data/insert")

  try {
    const result = await insertTestData()
    return NextResponse.json(result)
  } catch (error) {
    return handleApiError(error, context)
  }
}
