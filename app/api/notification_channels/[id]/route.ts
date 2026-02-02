import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/postgres"
import { toError } from "@/lib/error-utils" // Import the error helper

// Safe logger wrapper to prevent the "r is not a function" error
const safeLog = {
  info: (message: string, data?: any) => {
    console.log(`[INFO] ${message}`, data || '')
  },
  error: (message: string, error?: any, data?: any) => {
    console.error(`[ERROR] ${message}`, error || '', data || '')
  },
  warn: (message: string, data?: any) => {
    console.warn(`[WARN] ${message}`, data || '')
  }
}

// Create request context helper
const createContext = (request: NextRequest) => ({
  method: request.method,
  url: request.url,
  userAgent: request.headers.get('user-agent') || 'unknown',
  timestamp: new Date().toISOString()
})

export async function PUT(
  request: NextRequest, 
  { params }: { params: { id: string } }
) {
  const context = createContext(request)
  const channelId = params.id
  
  try {
    const body = await request.json()
    const { name, type, description, is_active, configuration } = body

    safeLog.info("Updating notification channel", { 
      channelId, 
      name, 
      type, 
      ...context 
    })

    // Validation
    if (!name || !type) {
      return NextResponse.json({
        success: false,
        error: "Name and type are required"
      }, { status: 400 })
    }

    // Check if channel exists
    const existingResult = await query(
      "SELECT id FROM notification_channels WHERE id = $1",
      [channelId]
    )

    if (existingResult.rows.length === 0) {
      return NextResponse.json({
        success: false,
        error: "Notification channel not found"
      }, { status: 404 })
    }

    // Update channel
    const result = await query(`
      UPDATE notification_channels 
      SET name = $1, type = $2, description = $3, is_active = $4, 
          configuration = $5, updated_at = NOW()
      WHERE id = $6
      RETURNING *
    `, [
      name,
      type,
      description || null,
      is_active !== false,
      JSON.stringify(configuration || {}),
      channelId
    ])

    const channel = {
      ...result.rows[0],
      configuration: JSON.parse(result.rows[0].configuration)
    }

    safeLog.info("Notification channel updated successfully", { 
      channelId,
      name: channel.name,
      type: channel.type,
      ...context 
    })

    return NextResponse.json({
      success: true,
      channel,
      message: "Notification channel updated successfully"
    })

  } catch (error) {
    safeLog.error("Error updating notification channel", toError(error), { 
      channelId,
      ...context 
    })
    
    return NextResponse.json({
      success: false,
      error: toError(error).message
    }, { 
      status: 500 
    })
  }
}

export async function DELETE(
  request: NextRequest, 
  { params }: { params: { id: string } }
) {
  const context = createContext(request)
  const channelId = params.id
  
  try {
    safeLog.info("Deleting notification channel", { channelId, ...context })

    // Check if channel exists
    const existingResult = await query(
      "SELECT name FROM notification_channels WHERE id = $1",
      [channelId]
    )

    if (existingResult.rows.length === 0) {
      return NextResponse.json({
        success: false,
        error: "Notification channel not found"
      }, { status: 404 })
    }

    const channelName = existingResult.rows[0].name

    // Delete channel
    await query("DELETE FROM notification_channels WHERE id = $1", [channelId])

    safeLog.info("Notification channel deleted successfully", { 
      channelId,
      channelName,
      ...context 
    })

    return NextResponse.json({
      success: true,
      message: "Notification channel deleted successfully"
    })

  } catch (error) {
    safeLog.error("Error deleting notification channel", toError(error), { 
      channelId,
      ...context 
    })
    
    return NextResponse.json({
      success: false,
      error: toError(error).message
    }, { 
      status: 500 
    })
  }
}

export async function GET(
  request: NextRequest, 
  { params }: { params: { id: string } }
) {
  const context = createContext(request)
  const channelId = params.id
  
  try {
    safeLog.info("Fetching notification channel", { channelId, ...context })

    const result = await query(`
      SELECT 
        nc.*,
        u.username as creator_username,
        u.email as creator_email
      FROM notification_channels nc
      LEFT JOIN users u ON nc.created_by = u.id
      WHERE nc.id = $1
    `, [channelId])

    if (result.rows.length === 0) {
      return NextResponse.json({
        success: false,
        error: "Notification channel not found"
      }, { status: 404 })
    }

    const channel = {
      ...result.rows[0],
      configuration: typeof result.rows[0].configuration === 'string' 
        ? JSON.parse(result.rows[0].configuration) 
        : result.rows[0].configuration,
      creator: result.rows[0].creator_username ? {
        username: result.rows[0].creator_username,
        email: result.rows[0].creator_email
      } : null
    }

    safeLog.info("Notification channel fetched successfully", { 
      channelId,
      channelName: channel.name,
      ...context 
    })

    return NextResponse.json({
      success: true,
      channel,
      message: "Notification channel retrieved successfully"
    })

  } catch (error) {
    safeLog.error("Error fetching notification channel", toError(error), { 
      channelId,
      ...context 
    })
    
    return NextResponse.json({
      success: false,
      error: toError(error).message
    }, { 
      status: 500 
    })
  }
}