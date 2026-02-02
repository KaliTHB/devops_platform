import { type NextRequest, NextResponse } from "next/server"
import { debugLogger } from "@/lib/debug-logger"

export async function GET(request: NextRequest) {
  try {
    const sessions = debugLogger.getAllSessions()

    return NextResponse.json({
      success: true,
      sessions,
      total: sessions.length,
    })
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error"
    return NextResponse.json({
      success: false,
      error: errorMessage,
    })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    debugLogger.clearSessions()

    return NextResponse.json({
      success: true,
      message: "Debug sessions cleared",
    })
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error"
    return NextResponse.json({
      success: false,
      error: errorMessage,
    })
  }
}
