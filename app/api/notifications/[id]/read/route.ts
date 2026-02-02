import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/postgres"

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const notificationId = Number.parseInt(params.id)

    if (isNaN(notificationId)) {
      return NextResponse.json({ success: false, error: "Invalid notification ID" }, { status: 400 })
    }

    //  Fixed: Use query() function instead of sql template literal
    await query(
      `UPDATE app_notifications 
       SET is_read = true, read_at = NOW()
       WHERE id = $1`,
      [notificationId]
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Failed to mark notification as read:", error)
    return NextResponse.json({ success: false, error: "Failed to mark notification as read" }, { status: 500 })
  }
}