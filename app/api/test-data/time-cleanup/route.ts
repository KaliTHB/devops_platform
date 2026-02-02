import { type NextRequest, NextResponse } from "next/server"
import { cleanupByTimeRange } from "@/test/selective-cleanup"
import { handleApiError, createRequestContext } from "@/lib/api-error-handler"

export async function POST(request: NextRequest) {
  const context = createRequestContext(request, "POST /api/test-data/time-cleanup")

  try {
    const body = await request.json()
    const hoursAgo = body.hoursAgo || 24

    const result = await cleanupByTimeRange(hoursAgo)
    return NextResponse.json(result)
  } catch (error) {
    return handleApiError(error, context)
  }
}
