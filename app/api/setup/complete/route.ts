import { NextResponse } from "next/server"
import { setupGuard } from "@/lib/setup-guard"
import { debugLogger } from "@/lib/debug-logger"

export async function POST() {
  try {
    await setupGuard.markSetupCompleted()

    debugLogger.info("SETUP_COMPLETE", "Setup marked as complete via API")

    return NextResponse.json({
      success: true,
      message: "Setup marked as complete successfully",
    })
  } catch (error) {
    debugLogger.error("SETUP_COMPLETE", "Failed to mark setup as complete", error instanceof Error ? error : undefined)

    return NextResponse.json(
      {
        success: false,
        message: "Failed to mark setup as complete",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
