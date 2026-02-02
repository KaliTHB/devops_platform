// app/api/agents/[id]/regenerate-tokens/route.ts - Enhanced token regeneration with proper validation
import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/postgres'

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const agentId = params.id
    
    console.log('[REGENERATE-TOKENS] Starting token regeneration for agent:', agentId)
    
    // Validate agent exists first
    const agentCheck = await query(
      'SELECT agent_id, agent_name, status FROM agents WHERE agent_id = $1',
      [agentId]
    )
    
    if (agentCheck.rows.length === 0) {
      console.log('[REGENERATE-TOKENS] Agent not found:', agentId)
      return NextResponse.json({
        success: false,
        message: 'Agent not found',
        error: 'AGENT_NOT_FOUND'
      }, { status: 404 })
    }

    const existingAgent = agentCheck.rows[0]
    console.log('[REGENERATE-TOKENS] Found agent:', existingAgent.agent_name)

    // Generate new tokens with proper expiry
    const tokenExpiresAt = new Date()
    tokenExpiresAt.setFullYear(tokenExpiresAt.getFullYear() + 1) // 1 year from now

    console.log('[REGENERATE-TOKENS] Generating new tokens with expiry:', tokenExpiresAt.toISOString())

    // Update agent with new tokens using the database function
    const result = await query(`
      UPDATE agents 
      SET 
        auth_token = generate_agent_token(),
        download_token = generate_agent_token(),
        token_expires_at = $2,
        updated_at = NOW()
      WHERE agent_id = $1
      RETURNING 
        agent_id,
        agent_name,
        hostname,
        ip_address,
        port,
        status,
        auth_token,
        download_token,
        token_expires_at,
        feature_config,
        environment,
        created_at,
        updated_at
    `, [agentId, tokenExpiresAt])

    if (result.rows.length === 0) {
      console.error('[REGENERATE-TOKENS] Failed to update agent tokens')
      return NextResponse.json({
        success: false,
        message: 'Failed to regenerate tokens - no rows updated',
        error: 'UPDATE_FAILED'
      }, { status: 500 })
    }

    const updatedAgent = result.rows[0]
    
    // Validate tokens were actually generated
    if (!updatedAgent.auth_token || !updatedAgent.download_token) {
      console.error('[REGENERATE-TOKENS] Tokens not generated properly:', {
        auth_token_present: !!updatedAgent.auth_token,
        download_token_present: !!updatedAgent.download_token
      })
      return NextResponse.json({
        success: false,
        message: 'Token generation failed - tokens are empty',
        error: 'TOKEN_GENERATION_FAILED'
      }, { status: 500 })
    }

    // Validate token format (should be 64 characters)
    if (updatedAgent.auth_token.length !== 64 || updatedAgent.download_token.length !== 64) {
      console.error('[REGENERATE-TOKENS] Invalid token format:', {
        auth_token_length: updatedAgent.auth_token.length,
        download_token_length: updatedAgent.download_token.length
      })
      return NextResponse.json({
        success: false,
        message: 'Generated tokens have invalid format',
        error: 'INVALID_TOKEN_FORMAT'
      }, { status: 500 })
    }

    console.log('[REGENERATE-TOKENS] Tokens successfully regenerated:', {
      agent_id: updatedAgent.agent_id,
      agent_name: updatedAgent.agent_name,
      auth_token_preview: updatedAgent.auth_token.substring(0, 8) + '...',
      download_token_preview: updatedAgent.download_token.substring(0, 8) + '...',
      token_expires_at: updatedAgent.token_expires_at
    })

    // Build response with enhanced security info
    const response = {
      success: true,
      message: 'Authentication tokens regenerated successfully',
      agent: {
        agent_id: updatedAgent.agent_id,
        agent_name: updatedAgent.agent_name,
        hostname: updatedAgent.hostname,
        ip_address: updatedAgent.ip_address,
        port: updatedAgent.port,
        status: updatedAgent.status,
        auth_token: updatedAgent.auth_token,
        download_token: updatedAgent.download_token,
        token_expires_at: updatedAgent.token_expires_at,
        feature_config: updatedAgent.feature_config,
        environment: updatedAgent.environment,
        created_at: updatedAgent.created_at,
        updated_at: updatedAgent.updated_at
      },
      security: {
        authTokenPresent: !!updatedAgent.auth_token,
        downloadTokenPresent: !!updatedAgent.download_token,
        tokenExpiry: updatedAgent.token_expires_at,
        monitorUrl: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000',
        tokensRegenerated: true,
        tokenValidation: {
          authTokenValid: updatedAgent.auth_token && updatedAgent.auth_token.length === 64,
          downloadTokenValid: updatedAgent.download_token && updatedAgent.download_token.length === 64,
          expiryValid: new Date(updatedAgent.token_expires_at) > new Date()
        }
      },
      configuration: {
        name: updatedAgent.agent_name,
        uuid: updatedAgent.agent_id,
        environment: updatedAgent.environment || ['production'],
        features: [], // Features are determined by feature_config
        buildSystem: 'feature-config-based'
      }
    }

    return NextResponse.json(response)

  } catch (error) {
    console.error('[REGENERATE-TOKENS] Error:', error)
    
    // Enhanced error response
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred'
    const errorResponse = {
      success: false,
      message: `Failed to regenerate tokens: ${errorMessage}`,
      error: 'INTERNAL_ERROR',
      details: error instanceof Error ? {
        name: error.name,
        message: error.message,
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
      } : undefined,
      agent: {} as any,
      security: {} as any,
      configuration: {} as any
    }

    return NextResponse.json(errorResponse, { status: 500 })
  }
}

// GET method to check current token status
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const agentId = params.id
    
    console.log('[TOKEN-STATUS] Checking token status for agent:', agentId)
    
    const result = await query(`
      SELECT 
        agent_id,
        agent_name,
        auth_token IS NOT NULL as has_auth_token,
        download_token IS NOT NULL as has_download_token,
        LENGTH(auth_token) as auth_token_length,
        LENGTH(download_token) as download_token_length,
        token_expires_at,
        token_expires_at > NOW() as token_valid,
        EXTRACT(EPOCH FROM (token_expires_at - NOW())) / 86400 as days_until_expiry
      FROM agents 
      WHERE agent_id = $1
    `, [agentId])

    if (result.rows.length === 0) {
      return NextResponse.json({
        success: false,
        message: 'Agent not found',
        error: 'AGENT_NOT_FOUND'
      }, { status: 404 })
    }

    const tokenStatus = result.rows[0]
    
    return NextResponse.json({
      success: true,
      agent_id: tokenStatus.agent_id,
      agent_name: tokenStatus.agent_name,
      tokenStatus: {
        authTokenPresent: tokenStatus.has_auth_token,
        downloadTokenPresent: tokenStatus.has_download_token,
        authTokenLength: tokenStatus.auth_token_length,
        downloadTokenLength: tokenStatus.download_token_length,
        tokenExpiry: tokenStatus.token_expires_at,
        tokenValid: tokenStatus.token_valid,
        daysUntilExpiry: Math.floor(tokenStatus.days_until_expiry),
        needsRegeneration: !tokenStatus.has_auth_token || !tokenStatus.has_download_token || !tokenStatus.token_valid
      }
    })

  } catch (error) {
    console.error('[TOKEN-STATUS] Error:', error)
    return NextResponse.json({
      success: false,
      message: error instanceof Error ? error.message : 'Unknown error',
      error: 'INTERNAL_ERROR'
    }, { status: 500 })
  }
}