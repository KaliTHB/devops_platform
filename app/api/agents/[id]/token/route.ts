import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/postgres'

// GET endpoint to check current token status
export async function GET() {
  try {
    const result = await query(`
      SELECT 
        COUNT(*) as total_agents,
        COUNT(auth_token) as agents_with_auth_token,
        COUNT(download_token) as agents_with_download_token,
        COUNT(token_expires_at) as agents_with_expiry,
        COUNT(CASE WHEN token_expires_at > NOW() THEN 1 END) as agents_with_valid_tokens,
        COUNT(CASE WHEN auth_token IS NULL OR auth_token = '' THEN 1 END) as missing_auth_tokens,
        COUNT(CASE WHEN download_token IS NULL OR download_token = '' THEN 1 END) as missing_download_tokens
      FROM agents
    `)
    
    return NextResponse.json({
      success: true,
      stats: result.rows[0]
    })
  } catch (error) {
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}