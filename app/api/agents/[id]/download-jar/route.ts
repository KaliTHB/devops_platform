// app/api/agents/[id]/download-jar/route.ts - Template-based JAR creation and download
import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/postgres'
import { getEnabledFeaturesFromConfig, validateFeatureConfig } from '@/lib/feature-list'
import { enhancedJarBuilder } from '@/lib/enhanced-jar-builder'
import { getServerBaseUrl } from '@/lib/base-url'
import { AgentConfig } from '@/models'

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const agentId = params.id
    
    console.log('[DOWNLOAD-JAR] Processing template-based JAR creation for agent:', agentId)
    
    // Get agent from database with feature_config and existing tokens
    const agentResult = await query(
      `SELECT 
        agent_id,
        agent_name,
        hostname,
        ip_address,
        port,
        client_uuid,
        auth_token,
        download_token,
        token_expires_at,
        feature_config,
        environment,
        parameters,
        description,
        created_at,
        status
       FROM agents 
       WHERE agent_id = $1`,
      [agentId]
    )

    if (agentResult.rows.length === 0) {
      return NextResponse.json({ error: 'Agent not found' }, { status: 404 })
    }

    const agent = agentResult.rows[0]
    
    console.log('[DOWNLOAD-JAR] Agent found:', {
      agent_id: agent.agent_id,
      agent_name: agent.agent_name,
      has_feature_config: !!agent.feature_config,
      has_auth_token: !!agent.auth_token,
      has_download_token: !!agent.download_token,
      token_expires_at: agent.token_expires_at
    })
    
    // Validate feature_config
    if (!agent.feature_config || !validateFeatureConfig(agent.feature_config)) {
      return NextResponse.json(
        { 
          error: 'Invalid or missing feature configuration. Please update agent configuration.',
          code: 'INVALID_FEATURE_CONFIG'
        }, 
        { status: 400 }
      )
    }
    
    // Check if tokens exist (must be created during agent creation or regenerate_token)
    if (!agent.auth_token || !agent.download_token) {
      return NextResponse.json(
        { 
          error: 'Authentication tokens missing. Please use the "Regenerate Tokens" feature to create new tokens.',
          code: 'MISSING_TOKENS'
        }, 
        { status: 400 }
      )
    }
    
    // Check token expiration
    if (agent.token_expires_at) {
      const tokenExpiry = new Date(agent.token_expires_at)
      const now = new Date()
      
      if (tokenExpiry < now) {
        return NextResponse.json(
          { 
            error: 'Authentication tokens have expired. Please use the "Regenerate Tokens" feature to renew tokens.',
            code: 'EXPIRED_TOKENS'
          }, 
          { status: 400 }
        )
      }
    }
    
    // Get server URL for configuration
    const serverUrl = process.env.NEXT_PUBLIC_API_URL || getServerBaseUrl(request) || 'http://localhost:3000'
    
    // Prepare agent configuration for JAR builder
    const agentConfig: AgentConfig = {
      agent_id: agent.agent_id,
      agent_name: agent.agent_name,
      hostname: agent.hostname,
      ip_address: agent.ip_address,
      client_uuid: agent.client_uuid,
      description: agent.description,
      auth_token: agent.auth_token,
      download_token: agent.download_token,
      serverUrl: serverUrl || getServerBaseUrl(request) || 'http://localhost:3000',
      feature_config: agent.feature_config,
      environment: agent.environment || ['production'],
      version: "1.0.0",
      parameters: agent.parameters
    }

    // Get enabled features for logging
    const enabledFeatures = getEnabledFeaturesFromConfig(agent.feature_config)
    
    console.log('[DOWNLOAD-JAR] Building JAR with feature_config:', {
      agentId: agentConfig.agent_id,
      serverUrl: agentConfig.serverUrl,
      featuresEnabled: enabledFeatures.length,
      enabledFeatures: enabledFeatures
    })

    // Build JAR using enhanced jar builder with feature_config
    const buildResult = await enhancedJarBuilder.buildJarWithValidation(agentConfig)
    
    if (!buildResult.success || !buildResult.jarBuffer) {
      console.error('[DOWNLOAD-JAR] JAR build failed:', buildResult.error)
      return NextResponse.json(
        { 
          error: buildResult.error || 'JAR build failed',
          code: 'JAR_BUILD_FAILED'
        }, 
        { status: 500 }
      )
    }
    
    console.log('[DOWNLOAD-JAR] JAR built successfully:', {
      size: buildResult.jarBuffer.length,
      buildTime: buildResult.buildTime,
      classFiles: buildResult.stats?.classFiles || 0,
      featuresProcessed: buildResult.stats?.featuresProcessed?.length || 0
    })

    // Generate filename
    const timestamp = new Date().toISOString().slice(0, 10).replace(/-/g, '')
    const filename = `${agent.agent_name}-agent-${timestamp}.jar`

    // Update agent's last jar generation timestamp
    await query(
      'UPDATE agents SET updated_at = NOW() WHERE agent_id = $1',
      [agent.agent_id]
    )

    // Return JAR file as download - Fixed Buffer type issue
    const headers = new Headers({
      'Content-Type': 'application/java-archive',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Length': buildResult.jarBuffer.length.toString(),
      'X-Agent-ID': agent.agent_id,
      'X-Features-Enabled': enabledFeatures.join(','),
      'X-Build-Time': buildResult.buildTime?.toString() || '0'
    })

    // Convert Buffer to Uint8Array for NextResponse compatibility
    const jarData = new Uint8Array(buildResult.jarBuffer)
    
    return new NextResponse(jarData, {
      status: 200,
      headers
    })

  } catch (error) {
    console.error('[DOWNLOAD-JAR] Error:', error)
    return NextResponse.json(
      { 
        error: error instanceof Error ? error.message : 'Internal server error',
        code: 'INTERNAL_ERROR'
      }, 
      { status: 500 }
    )
  }
}