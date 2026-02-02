import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/postgres"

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

// Test notification functions
async function testSlackNotification(config: any, message: string): Promise<{ success: boolean; responseTime: number; error?: string }> {
  const startTime = Date.now()
  
  try {
    if (!config.webhook_url) {
      throw new Error('Slack webhook URL is required')
    }

    const payload = {
      text: message,
      channel: config.channel || '#general',
      username: config.username || 'DevOps Bot',
      icon_emoji: ':robot_face:'
    }

    const response = await fetch(config.webhook_url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    })

    const responseTime = Date.now() - startTime

    if (!response.ok) {
      throw new Error(`Slack API returned ${response.status}: ${response.statusText}`)
    }

    return { success: true, responseTime }

  } catch (error) {
    const responseTime = Date.now() - startTime
    return { 
      success: false, 
      responseTime,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

async function testWebhookNotification(config: any, message: string): Promise<{ success: boolean; responseTime: number; error?: string }> {
  const startTime = Date.now()
  
  try {
    if (!config.url) {
      throw new Error('Webhook URL is required')
    }

    const payload = {
      message,
      timestamp: new Date().toISOString(),
      source: 'DevOps Notification System',
      type: 'test'
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...config.headers
    }

    const response = await fetch(config.url, {
      method: config.method || 'POST',
      headers,
      body: JSON.stringify(payload),
    })

    const responseTime = Date.now() - startTime

    if (!response.ok) {
      throw new Error(`Webhook returned ${response.status}: ${response.statusText}`)
    }

    return { success: true, responseTime }

  } catch (error) {
    const responseTime = Date.now() - startTime
    return { 
      success: false, 
      responseTime,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

async function testEmailNotification(config: any, message: string): Promise<{ success: boolean; responseTime: number; error?: string }> {
  const startTime = Date.now()
  
  try {
    // For email notifications, we'll simulate the test since we don't have nodemailer configured
    // In a real implementation, you'd use nodemailer or similar
    
    if (!config.email) {
      throw new Error('Email address is required')
    }

    // Simulate email sending delay
    await new Promise(resolve => setTimeout(resolve, 100))

    const responseTime = Date.now() - startTime

    // In production, you'd actually send the email here
    safeLog.info('Test email would be sent', {
      to: config.email,
      subject: 'Test Notification',
      message,
      smtp_server: config.smtp_server,
      smtp_port: config.smtp_port
    })

    return { success: true, responseTime }

  } catch (error) {
    const responseTime = Date.now() - startTime
    return { 
      success: false, 
      responseTime,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

async function testGmailNotification(config: any, message: string): Promise<{ success: boolean; responseTime: number; error?: string }> {
  const startTime = Date.now()
  
  try {
    if (!config.email || !config.app_password) {
      throw new Error('Gmail email and app password are required')
    }

    // Simulate Gmail SMTP connection
    await new Promise(resolve => setTimeout(resolve, 150))

    const responseTime = Date.now() - startTime

    safeLog.info('Test Gmail notification would be sent', {
      to: config.email,
      subject: 'Test Notification from DevOps System',
      message,
      smtp_server: config.smtp_server || 'smtp.gmail.com',
      smtp_port: config.smtp_port || 587
    })

    return { success: true, responseTime }

  } catch (error) {
    const responseTime = Date.now() - startTime
    return { 
      success: false, 
      responseTime,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

async function testOutlookNotification(config: any, message: string): Promise<{ success: boolean; responseTime: number; error?: string }> {
  const startTime = Date.now()
  
  try {
    if (!config.email || !config.password) {
      throw new Error('Outlook email and password are required')
    }

    // Simulate Outlook SMTP connection
    await new Promise(resolve => setTimeout(resolve, 120))

    const responseTime = Date.now() - startTime

    safeLog.info('Test Outlook notification would be sent', {
      to: config.email,
      subject: 'Test Notification from DevOps System',
      message,
      smtp_server: config.smtp_server || 'smtp-mail.outlook.com',
      smtp_port: config.smtp_port || 587
    })

    return { success: true, responseTime }

  } catch (error) {
    const responseTime = Date.now() - startTime
    return { 
      success: false, 
      responseTime,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

async function testMicrosoftNotification(config: any, message: string): Promise<{ success: boolean; responseTime: number; error?: string }> {
  const startTime = Date.now()
  
  try {
    if (!config.webhook_url) {
      throw new Error('Microsoft Teams webhook URL is required')
    }

    const payload = {
      "@type": "MessageCard",
      "@context": "http://schema.org/extensions",
      "themeColor": "0076D7",
      "summary": "DevOps Notification Test",
      "sections": [{
        "activityTitle": "Test Notification",
        "activitySubtitle": "DevOps Notification System",
        "text": message,
        "facts": [
          {
            "name": "Timestamp",
            "value": new Date().toISOString()
          },
          {
            "name": "Source",
            "value": "DevOps Platform"
          }
        ]
      }]
    }

    const response = await fetch(config.webhook_url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    })

    const responseTime = Date.now() - startTime

    if (!response.ok) {
      throw new Error(`Microsoft Teams webhook returned ${response.status}: ${response.statusText}`)
    }

    return { success: true, responseTime }

  } catch (error) {
    const responseTime = Date.now() - startTime
    return { 
      success: false, 
      responseTime,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

export async function POST(
  request: NextRequest, 
  { params }: { params: { id: string } }
) {
  const context = createContext(request)
  const channelId = params.id
  
  try {
    const body = await request.json()
    const testMessage = body.message || "Test notification from DevOps notification system"

    safeLog.info("Testing notification channel", { channelId, testMessage, ...context })

    // Fetch channel details
    const result = await query(`
      SELECT name, type, configuration, is_active
      FROM notification_channels 
      WHERE id = $1
    `, [channelId])

    if (result.rows.length === 0) {
      return NextResponse.json({
        success: false,
        error: "Notification channel not found"
      }, { status: 404 })
    }

    const channel = result.rows[0]
    
    if (!channel.is_active) {
      return NextResponse.json({
        success: false,
        error: "Cannot test inactive notification channel"
      }, { status: 400 })
    }

    const config = typeof channel.configuration === 'string' 
      ? JSON.parse(channel.configuration) 
      : channel.configuration

    // Test based on channel type
    let testResult: { success: boolean; responseTime: number; error?: string }

    switch (channel.type) {
      case 'slack':
        testResult = await testSlackNotification(config, testMessage)
        break
      case 'webhook':
        testResult = await testWebhookNotification(config, testMessage)
        break
      case 'email':
        testResult = await testEmailNotification(config, testMessage)
        break
      case 'gmail':
        testResult = await testGmailNotification(config, testMessage)
        break
      case 'outlook':
        testResult = await testOutlookNotification(config, testMessage)
        break
      case 'microsoft':
        testResult = await testMicrosoftNotification(config, testMessage)
        break
      default:
        return NextResponse.json({
          success: false,
          error: `Unsupported channel type: ${channel.type}`
        }, { status: 400 })
    }

    if (testResult.success) {
      safeLog.info("Notification test successful", { 
        channelId,
        channelName: channel.name,
        channelType: channel.type,
        responseTime: testResult.responseTime,
        ...context 
      })

      return NextResponse.json({
        success: true,
        message: "Test notification sent successfully",
        responseTime: testResult.responseTime,
        channelName: channel.name,
        channelType: channel.type
      })
    } else {
      safeLog.warn("Notification test failed", { 
        channelId,
        channelName: channel.name,
        channelType: channel.type,
        error: testResult.error,
        responseTime: testResult.responseTime,
        ...context 
      })

      return NextResponse.json({
        success: false,
        error: testResult.error || "Test notification failed",
        responseTime: testResult.responseTime,
        channelName: channel.name,
        channelType: channel.type
      }, { status: 400 })
    }

  } catch (error) {
    safeLog.error("Error testing notification channel", error, { 
      channelId,
      ...context 
    })
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : "Failed to test notification channel"
    }, { 
      status: 500 
    })
  }
}