// app/api/agents/create-agent/route.ts - Agent Creation with Token Generation
import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/postgres'
import { enhancedJarBuilder } from '@/lib/enhanced-jar-builder'
import { generateAgentTokens } from '@/lib/token-utils'
import { getServerBaseUrl } from '@/lib/base-url'
import { sanitizeInput } from '@/lib/utils'

import {
  getDefaultFeatureConfig,
  getFeatureStatistics,
  getEnabledFeaturesFromConfig,
  validateFeatureConfig,
} from '@/lib/feature-list'
import { AgentCreateRequest, JarGenerationResponse, FeatureConfig   } from '@/models'

export async function POST(request: NextRequest): Promise<NextResponse<JarGenerationResponse>> {
  const startTime = Date.now()
  
  try {
    console.log(`🚀 [CREATE_AGENT] Starting agent creation with token generation...`)
    
    const body: AgentCreateRequest = await request.json()
    
    // Validate and sanitize input data
    const safeName = sanitizeInput(body.name || 'Unnamed Agent')
    const safeHostname = sanitizeInput(body.hostname || 'localhost')
    const safeIpAddress = sanitizeInput(body.ip_address || '127.0.0.1')
    const safeClientId = sanitizeInput(body.client_uuid)
    const safeDescription = sanitizeInput(body.description || '')
    const safeEnvironment = Array.isArray(body.environment) ? body.environment : ['production']

    if (!safeClientId) {
      return NextResponse.json({
        success: false,
        message: 'Client UUID is required',
        agent: {} as any,
        tokens: {} as any,
        features: {} as any,
        build: {} as any,
        jar: {} as any,
        installation: {} as any,
        performance: {} as any,
        next_steps: []
      }, { status: 400 })
    }

    console.log(` [CREATE_AGENT] Agent details:`, {
      name: safeName,
      hostname: safeHostname,
      ipAddress: safeIpAddress,
      clientId: safeClientId,
      environment: safeEnvironment
    })

    // Handle feature configuration
    let finalFeatureConfig: FeatureConfig
    
    if (body.feature_config && validateFeatureConfig(body.feature_config)) {
      finalFeatureConfig = body.feature_config
      console.log(`✅ [FEATURE_CONFIG] Using provided feature configuration`)
    } else {
      finalFeatureConfig = getDefaultFeatureConfig()
      console.log(`📋 [FEATURE_CONFIG] Using default feature configuration`)
    }

    // Log feature configuration analysis
    const featureStats = getFeatureStatistics(finalFeatureConfig)
    const enabledFeatures = getEnabledFeaturesFromConfig(finalFeatureConfig)
    
    console.log(`📊 [FEATURE_CONFIG] Feature analysis:`, {
      totalFeatures: featureStats.total_available,
      enabledFeatures: featureStats.total_enabled,
      enabledFeaturesList: enabledFeatures,
      categories: featureStats.categories_available,
      configSource: finalFeatureConfig.metadata?.source || 'feature-list-ts'
    })

    // Generate authentication tokens (ONLY DONE DURING AGENT CREATION)
    const tokens = generateAgentTokens()
    
    console.log(` [CREATE_AGENT] Generated authentication tokens:`, {
      authTokenLength: tokens.auth_token.length,
      downloadTokenLength: tokens.download_token.length,
      expiresAt: tokens.token_expires_at.toISOString(),
      validForDays: 365
    })

    // Get server URL for configuration
    const serverUrl = process.env.NEXT_PUBLIC_API_URL || getServerBaseUrl(request) || 'http://localhost:3000'

    // Create agent in database with tokens and feature_config
    console.log(`💾 [CREATE_AGENT] Creating agent in database...`)
    
    const insertResult = await query(`
      INSERT INTO agents (
        agent_name, 
        hostname, 
        ip_address, 
        client_uuid, 
        description,
        environment,
        status, 
        parameters, 
        auth_token,
        download_token,
        token_expires_at,
        feature_config,
        created_at, 
        updated_at
      ) 
      VALUES (
        $1, $2, $3, $4, $5, $6, 'OFFLINE', $7, $8, $9, $10, $11, NOW(), NOW()
      )
      RETURNING agent_id, agent_name, hostname, parameters, feature_config, created_at
    `, [
      safeName,
      safeHostname,
      safeIpAddress,
      safeClientId,
      safeDescription,
      safeEnvironment,
      JSON.stringify({
        name: safeName,
        hostname: safeHostname,
        clientId: safeClientId,
        environment: safeEnvironment,
        createdAt: new Date().toISOString(),
        buildSystem: "feature-config-based",
        featureStats: featureStats,
        enabledFeatures: enabledFeatures
      }),
      tokens.auth_token,        // Generated during creation
      tokens.download_token,    // Generated during creation
      tokens.token_expires_at,  // Set to 1 year from now
      finalFeatureConfig        // Store the complete feature_config JSON
    ])

    const newAgent = insertResult.rows[0]
    console.log(`✅ [CREATE_AGENT] Agent created in database:`, {
      agentId: newAgent.agent_id,
      agentName: newAgent.agent_name,
      hostname: newAgent.hostname,
      hasFeatureConfig: !!newAgent.feature_config,
      hasTokens: true // Always true since we just created them
    })

    // Prepare agent configuration for JAR builder
    const agentConfig = {
      agent_id: newAgent.agent_id,
      agent_name: newAgent.agent_name,
      hostname: newAgent.hostname,
      ip_address: safeIpAddress,
      client_uuid: safeClientId,
      description: safeDescription,
      auth_token: tokens.auth_token,
      download_token: tokens.download_token,
      serverUrl: serverUrl ,
      feature_config: finalFeatureConfig,
      environment: safeEnvironment,
      version: "1.0.0",
      parameters: newAgent.parameters
    }

    console.log(`🏗️ [CREATE_AGENT] Agent configuration prepared:`, {
      agentId: agentConfig.agent_id,
      serverUrl: agentConfig.serverUrl,
      hasFeatureConfig: !!agentConfig.feature_config,
      environment: agentConfig.environment,
      hasAuthToken: !!agentConfig.auth_token,
      configVersion: agentConfig.feature_config?.version,
      featuresEnabled: enabledFeatures.length
    })

    // Build JAR with enhanced builder
    console.log(`🔨 [CREATE_AGENT] Building JAR file...`)
    
    let buildResult
    let jarBuffer: Buffer

    try {
      buildResult = await enhancedJarBuilder.buildJarWithValidation(agentConfig)
      
      if (!buildResult.success || !buildResult.jarBuffer) {
        throw new Error(buildResult.error || 'JAR build failed')
      }
      
      jarBuffer = buildResult.jarBuffer
      
      console.log(`✅ [CREATE_AGENT] JAR built successfully:`, {
        size: jarBuffer.length,
        buildTime: buildResult.buildTime,
        featuresProcessed: buildResult.stats?.featuresProcessed?.length || 0,
        classFiles: buildResult.stats?.classFiles || 0,
        source: buildResult.stats?.source
      })
      
    } catch (buildError) {
      console.error(` [CREATE_AGENT] JAR build failed:`, buildError)
      
      // Clean up database record if JAR build fails
      try {
        await query('DELETE FROM agents WHERE agent_id = $1', [newAgent.agent_id])
        console.log(`🧹 [CREATE_AGENT] Cleaned up agent record due to JAR build failure`)
      } catch (cleanupError) {
        console.error(` [CREATE_AGENT] Failed to cleanup agent record:`, cleanupError)
      }
      
      throw buildError
    }

    // Generate response data
    const elapsedTime = Date.now() - startTime
    const timestamp = new Date().toISOString().slice(0, 10).replace(/-/g, '')
    const filename = `${newAgent.agent_name}-agent-${timestamp}.jar`

    console.log(`🎉 [CREATE_AGENT] Agent creation completed successfully in ${elapsedTime}ms`)

    // Return comprehensive response
    const response: JarGenerationResponse = {
      success: true,
      message: `Agent '${newAgent.agent_name}' created successfully with authentication tokens`,
      
      // Agent information
      agent: {
        agent_id: newAgent.agent_id,
        agent_name: newAgent.agent_name,
        hostname: newAgent.hostname,
        ip_address: safeIpAddress,
        status: 'offline',
        client_uuid: safeClientId,
        description: safeDescription,
        environment: safeEnvironment,
        feature_config: finalFeatureConfig,
        created_at: newAgent.created_at
      },
      
      // Token information (previews only)
      tokens: {
        auth_token_preview: tokens.auth_token.substring(0, 8) + '...',
        download_token_preview: tokens.download_token.substring(0, 8) + '...',
        expires_at: tokens.token_expires_at.toISOString(),
        valid_for_days: 365,
        note: "Tokens are stored securely and will be used for JAR generation"
      },
      
      // Feature information
      features: {
        total_available: featureStats.total_available,
        total_enabled: featureStats.total_enabled,
        enabled_features: enabledFeatures,
        categories: featureStats.categories_available,
        config_version: finalFeatureConfig.version
      },
      
      // Build information
      build: {
        system: "feature-config-based",
        jar_size_bytes: jarBuffer.length,
        jar_size_mb: (jarBuffer.length / 1024 / 1024).toFixed(2),
        build_time_ms: buildResult?.buildTime || 0,
        java_files_generated: buildResult?.stats?.javaFilesGenerated || 0,
        class_files_compiled: buildResult?.stats?.classFiles || 0,
        jar_entries_created: buildResult?.stats?.jarEntries || 0,
        validation_passed: buildResult?.success || false,
        build_source: buildResult?.stats?.source || 'feature-config-based'
      },
      
      // JAR file information
      jar: {
        filename: filename,
        download_available: true,
        size_bytes: jarBuffer.length,
        content_type: 'application/java-archive'
      },
      
      // Installation instructions
      installation: {
        step1: {
          step: 1,
          title: "Download JAR File",
          command: `curl -X POST -L -o "${filename}" "${serverUrl}/api/agents/${newAgent.agent_id}/download-jar"`,
          description: "Download the agent JAR file using the template-based endpoint"
        },
        step2: {
          step: 2,
          title: "Copy to Target Server",  
          command: `scp "${filename}" user@target-server:/opt/`,
          description: "Upload JAR to your target server"
        },
        step3: {
          step: 3,
          title: "Run Agent",
          command: `java -jar "/opt/${filename}"`,
          description: "Start the agent service with configured features"
        },
        step4: {
          step: 4,
          title: "Verify Connection",
          command: `curl "${serverUrl}/api/agents/${newAgent.agent_id}/status"`,
          description: "Check agent connectivity and feature status"
        }
      },
      
      // Performance metrics
      performance: {
        total_creation_time_ms: elapsedTime,
        database_insert_time_ms: elapsedTime - (buildResult?.buildTime || 0),
        jar_build_time_ms: buildResult?.buildTime || 0,
        tokens_generated: true,
        features_analyzed: true,
        jar_compiled: buildResult?.success || false
      },
      
      // Next steps
      next_steps: [
        "Download the JAR file using the download-jar endpoint",
        "Deploy the JAR to your target server",
        "Start the agent service", 
        "Monitor agent status in the dashboard",
        "Use 'Regenerate Tokens' if tokens need to be renewed"
      ]
    }

    return NextResponse.json(response)

  } catch (error) {
    const elapsedTime = Date.now() - startTime
    console.error(` [CREATE_AGENT] Agent creation failed after ${elapsedTime}ms:`, error)
    
    return NextResponse.json({
      success: false,
      message: error instanceof Error ? error.message : 'Unknown error',
      agent: {} as any,
      tokens: {} as any,
      features: {} as any,
      build: {} as any,
      jar: {} as any,
      installation: {} as any,
      performance: {
        total_creation_time_ms: elapsedTime,
        database_insert_time_ms: 0,
        jar_build_time_ms: 0,
        tokens_generated: false,
        features_analyzed: false,
        jar_compiled: false
      },
      next_steps: ["Fix the error and try again"]
    }, { status: 500 })
  }
}