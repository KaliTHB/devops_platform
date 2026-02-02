import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/postgres"

export async function POST(request: NextRequest) {
  try {
    // In a real app, get user ID from session/auth
    const userId = 1 // This should come from authentication

    //  Fixed: Use query() function instead of sql template literal
    await query(
      `UPDATE app_notifications 
       SET is_read = true, read_at = NOW()
       WHERE user_id = $1 AND is_read = false`,
      [userId]
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Failed to mark all notifications as read:", error)
    return NextResponse.json({ success: false, error: "Failed to mark all notifications as read" }, { status: 500 })
  }
}