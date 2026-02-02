import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/postgres"
import { getSession } from "@/lib/session"

// Force dynamic rendering
export const dynamic = "force-dynamic"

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

export async function GET(request: NextRequest) {
  const context = createContext(request)
  
  try {
    // Check session
    const session = await getSession()
    if (!session?.user) {
      return NextResponse.json({
        error: "Unauthorized"
      }, { status: 401 })
    }

    safeLog.info("Fetching notification channels", context)
    
    const result = await query(`
      SELECT 
        nc.id,
        nc.name,
        nc.type,
        nc.description,
        nc.is_active,
        nc.configuration,
        nc.created_by,
        nc.created_at,
        nc.updated_at,
        u.name as created_by_name,
        u.email as created_by_email
      FROM notification_channels nc
      LEFT JOIN users u ON nc.created_by = u.id
      ORDER BY nc.created_at DESC
    `)

    // Parse JSONB configuration for each channel
    const channels = result.rows.map(row => {
      let configuration = {}
      try {
        configuration = typeof row.configuration === 'string' 
          ? JSON.parse(row.configuration) 
          : row.configuration || {}
      } catch (e) {
        safeLog.warn(`Failed to parse configuration for channel ${row.id}`, e)
        configuration = {}
      }

      return {
        id: row.id,
        name: row.name,
        type: row.type,
        description: row.description,
        is_active: row.is_active,
        configuration,
        created_by: row.created_by,
        created_by_email: row.created_by_email,
        created_by_name: row.created_by_name,
        created_at: row.created_at,
        updated_at: row.updated_at
      }
    })

    safeLog.info("Notification channels retrieved successfully", { 
      count: channels.length,
      ...context 
    })

    return NextResponse.json({
      success: true,
      channels,
      total: channels.length,
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    safeLog.error("Error fetching notification channels", error, context)
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : "Failed to fetch notification channels",
      channels: [],
      total: 0
    }, { 
      status: 500 
    })
  }
}

export async function POST(request: NextRequest) {
  const context = createContext(request)
  
  try {
    // Check session
    const session = await getSession()
    if (!session?.user) {
      return NextResponse.json({
        error: "Unauthorized"
      }, { status: 401 })
    }

    safeLog.info("Creating notification channel", context)

    const body = await request.json().catch((error) => {
      safeLog.error("Invalid JSON in request body", error)
      throw new Error("Invalid JSON in request body")
    })

    const { name, type, description, is_active = true, configuration = {} } = body

    // Validation
    if (!name || typeof name !== "string" || name.trim().length === 0) {
      return NextResponse.json({
        success: false,
        error: "Name is required and must be a non-empty string",
        field: "name"
      }, { status: 400 })
    }

    // Validate channel type
    const validTypes = ['slack', 'webhook', 'email', 'gmail', 'outlook', 'microsoft']
    if (!type || !validTypes.includes(type)) {
      return NextResponse.json({
        success: false,
        error: `Type must be one of: ${validTypes.join(', ')}`,
        field: "type"
      }, { status: 400 })
    }

    // Validate configuration based on type (inline validation instead of separate function)
    const configErrors = validateChannelConfig(type, configuration)
    if (configErrors.length > 0) {
      return NextResponse.json({
        success: false,
        error: configErrors[0],
        field: "configuration"
      }, { status: 400 })
    }

    safeLog.info("Creating channel", { name: name.trim(), type })

    // Insert new channel
    const result = await query(`
      INSERT INTO notification_channels 
      (name, type, description, is_active, configuration, created_by, created_at, updated_at)
      VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
      RETURNING *
    `, [
      name.trim(),
      type,
      description?.trim() || null,
      is_active,
      JSON.stringify(configuration),
      session.user.id
    ])

    if (result.rows.length === 0) {
      throw new Error("Failed to create notification channel in database")
    }

    const newChannel = result.rows[0]
    
    // Parse configuration back for response
    try {
      newChannel.configuration = JSON.parse(newChannel.configuration)
    } catch (e) {
      newChannel.configuration = {}
    }

    safeLog.info("Notification channel created successfully", { 
      channelId: newChannel.id,
      name: newChannel.name,
      type: newChannel.type 
    })

    return NextResponse.json({
      success: true,
      channel: newChannel,
      message: "Notification channel created successfully"
    })

  } catch (error) {
    safeLog.error("Error creating notification channel", error, context)
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : "Failed to create notification channel"
    }, { 
      status: 500 
    })
  }
}

// Inline validation function to replace the missing validateChannelConfiguration
function validateChannelConfig(type: string, config: Record<string, any>): string[] {
  const errors: string[] = []

  switch (type) {
    case 'slack':
      if (!config?.webhook_url) {
        errors.push('Slack channels require a webhook_url in configuration')
      }
      break
    
    case 'webhook':
      if (!config?.url) {
        errors.push('Webhook channels require a url in configuration')
      }
      break
    
    case 'email':
    case 'gmail':
    case 'outlook':
      if (!config?.email) {
        errors.push('Email channels require an email in configuration')
      }
      if (type === 'email' && !config?.smtp_server) {
        errors.push('SMTP email channels require smtp_server in configuration')
      }
      break
    
    case 'microsoft':
      if (!config?.webhook_url && !config?.tenant_id) {
        errors.push('Microsoft Teams channels require either webhook_url or tenant_id in configuration')
      }
      break
  }

  return errors
}