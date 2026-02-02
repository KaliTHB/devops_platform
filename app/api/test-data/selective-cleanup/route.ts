import { type NextRequest, NextResponse } from "next/server"
import { selectiveCleanup, type CleanupOptions } from "@/test/selective-cleanup"
import { handleApiError, createRequestContext } from "@/lib/api-error-handler"

export async function POST(request: NextRequest) {
  const context = createRequestContext(request, "POST /api/test-data/selective-cleanup")

  try {
    const body = await request.json()
    const options: CleanupOptions = body.options || { all: true }

    const result = await selectiveCleanup(options)
    return NextResponse.json(result)
  } catch (error) {
    return handleApiError(error, context)
  }
}
