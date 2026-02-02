import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/postgres"

export async function GET(request: NextRequest) {
  try {
    // In a real app, get user ID from session/auth
    // For now, using a placeholder user ID
    const userId = 1 // This should come from authentication

    //  Fixed: Use query() function instead of sql template literal
    const notifications = await query(
      `SELECT 
        id,
        title,
        message,
        type,
        is_read,
        action_url,
        request_id,
        metadata,
        created_at,
        read_at
      FROM app_notifications 
      WHERE user_id = $1
        AND (expires_at IS NULL OR expires_at > NOW())
      ORDER BY created_at DESC
      LIMIT 50`,
      [userId]
    )

    const unreadCountResult = await query(
      `SELECT COUNT(*) as count
      FROM app_notifications 
      WHERE user_id = $1
        AND is_read = false
        AND (expires_at IS NULL OR expires_at > NOW())`,
      [userId]
    )

    return NextResponse.json({
      success: true,
      notifications: notifications.rows,
      unreadCount: Number.parseInt(unreadCountResult.rows[0]?.count || "0"),
    })
  } catch (error) {
    console.error("Failed to fetch notifications:", error)
    return NextResponse.json({ success: false, error: "Failed to fetch notifications" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { title, message, type = "info", userId, requestId, actionUrl, metadata = {} } = body

    if (!title || !message || !userId) {
      return NextResponse.json({ success: false, error: "Missing required fields" }, { status: 400 })
    }

    //  Fixed: Use query() function instead of sql template literal
    const result = await query(
      `INSERT INTO app_notifications (
        user_id, 
        request_id, 
        title, 
        message, 
        type, 
        action_url, 
        metadata
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *`,
      [userId, requestId || null, title, message, type, actionUrl || null, JSON.stringify(metadata)]
    )

    return NextResponse.json({
      success: true,
      notification: result.rows[0],
    })
  } catch (error) {
    console.error("Failed to create notification:", error)
    return NextResponse.json({ success: false, error: "Failed to create notification" }, { status: 500 })
  }
}