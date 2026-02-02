// app/api/agents/[id]/route.ts - Complete individual agent API routes
import { NextRequest, NextResponse } from 'next/server'
import { query, getClient } from '@/lib/postgres'
import { 
  validateFeatureConfig, 
  getEnabledFeaturesFromConfig,
  getFeatureStatistics
} from '@/lib/feature-list'
import { PoolClient } from 'pg'
import { auditLogger, RESOURCE_TYPES, SEVERITY_LEVELS } from "@/lib/audit-logger"

// GET individual agent
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const agentId = params.id

    console.log('📋 Fetching individual agent with dynamic features:', agentId)

    const result = await query(`
      SELECT 
        agent_id,
        agent_name,
        hostname,
        ip_address,
        port,
        client_uuid,
        environment,
        description,
        status,
        feature_config,
        version,
        os,
        cpu,
        memory,
        disk,
        last_seen,
        created_at,
        updated_at
      FROM agents 
      WHERE agent_id = $1
    `, [agentId])

    if (result.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Agent not found' },
        { status: 404 }
      )
    }

    const agent = result.rows[0]
    
    // Process feature configuration using AVAILABLE_FEATURES
    const featureConfig = agent.feature_config || {}
    const stats = getFeatureStatistics(featureConfig)

    const agentWithSummary = {
      ...agent,
      features_summary: {
        enabled_count: stats.total_enabled,
        total_count: stats.total_available,
        enabled_features: stats.enabled_features,
        category_breakdown: stats.category_breakdown,
        config_valid: validateFeatureConfig(featureConfig),
        source: 'AVAILABLE_FEATURES'
      }
    }

    console.log('✅ Fetched agent with dynamic feature summary:', {
      agent_id: agent.agent_id,
      enabled_features: stats.total_enabled,
      total_available: stats.total_available
    })

    return NextResponse.json({
      success: true,
      agent: agentWithSummary
    })

  } catch (error) {
    console.error(' Error fetching agent:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch agent' },
      { status: 500 }
    )
  }
}

// PUT update agent
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  let client: PoolClient | null = null

  try {
    const agentId = params.id
    const body = await request.json()

    console.log('🔄 Updating agent with dynamic feature config:', {
      agent_id: agentId,
      agent_name: body.agent_name,
      description_length: body.description?.length || 0,
      enabled_features: getEnabledFeaturesFromConfig(body.feature_config).length
    })

    // Validate required fields
    if (!body.agent_name?.trim()) {
      return NextResponse.json(
        { success: false, error: 'Agent name is required' },
        { status: 400 }
      )
    }

    // Validate feature configuration using dynamic validator
    if (body.feature_config && !validateFeatureConfig(body.feature_config)) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Invalid feature configuration - check JSON structure and ensure feature names match AVAILABLE_FEATURES' 
        },
        { status: 400 }
      )
    }

    client = await getClient()

    if (!client) {
      throw new Error('Failed to acquire database client')
    }

    await client.query('BEGIN')

    // Check if agent exists and get current config
    const existingAgent = await client.query(
      'SELECT agent_id, agent_name, feature_config FROM agents WHERE agent_id = $1',
      [agentId]
    )

    if (existingAgent.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Agent not found' },
        { status: 404 }
      )
    }

    const oldAgent = existingAgent.rows[0]

    // Check if agent name is being changed to a duplicate
    if (body.agent_name !== oldAgent.agent_name) {
      const duplicateCheck = await client.query(
        'SELECT agent_id FROM agents WHERE agent_name = $1 AND agent_id != $2',
        [body.agent_name, agentId]
      )

      if (duplicateCheck.rows.length > 0) {
        return NextResponse.json(
          { success: false, error: 'Agent name already exists' },
          { status: 409 }
        )
      }
    }

    // Update agent
    const updateResult = await client.query(`
      UPDATE agents 
      SET 
        agent_name = $1,
        description = $2,
        feature_config = $3,
        updated_at = NOW()
      WHERE agent_id = $4
      RETURNING *
    `, [
      body.agent_name,
      body.description || null,
      JSON.stringify(body.feature_config),
      agentId
    ])

    const updatedAgent = updateResult.rows[0]

    // Calculate what changed for audit log using AVAILABLE_FEATURES
    const changes = []
    if (body.agent_name !== oldAgent.agent_name) {
      changes.push({ 
        field: 'agent_name', 
        old: oldAgent.agent_name, 
        new: body.agent_name 
      })
    }
    
    const oldConfig = oldAgent.feature_config || {}
    const newConfig = body.feature_config || {}
    
    // Check if feature configuration changed
    if (JSON.stringify(oldConfig) !== JSON.stringify(newConfig)) {
      const oldStats = getFeatureStatistics(oldConfig)
      const newStats = getFeatureStatistics(newConfig)
      
      changes.push({
        field: 'feature_config',
        old_enabled_features: oldStats.enabled_features,
        new_enabled_features: newStats.enabled_features,
        old_enabled_count: oldStats.total_enabled,
        new_enabled_count: newStats.total_enabled,
        config_changed: true,
        source: 'AVAILABLE_FEATURES'
      })
    }



    // Log the update with detailed feature change info
    await client.query(`
      INSERT INTO audit_logs (
        action, 
        resource, 
        agent_id, 
        details, 
        created_at
      ) VALUES ($1, $2, $3, $4, NOW())
    `, [
      'UPDATE',
      'agent',
      agentId,
      JSON.stringify({
        agent_name: updatedAgent.agent_name,
        changes: changes,
        updated_by: 'system', // You might want to add user context here
        update_timestamp: new Date().toISOString(),
        features_source: 'AVAILABLE_FEATURES'
      })
    ])

    await client.query('COMMIT')

    // Calculate comprehensive feature summary for response
    const stats = getFeatureStatistics(body.feature_config)
    
    const agentWithSummary = {
      ...updatedAgent,
      features_summary: {
        enabled_count: stats.total_enabled,
        total_count: stats.total_available,
        enabled_features: stats.enabled_features,
        category_breakdown: stats.category_breakdown,
        config_valid: true,
        source: 'AVAILABLE_FEATURES'
      }
    }
    // FIXED: Use the correct resource type that matches database constraint
    await auditLogger.log({
      action: 'UPDATE_AGENT',
      resource: RESOURCE_TYPES.AGENT_MANAGEMENT, // This now resolves to 'Agent Management'
      agentId: agentId,
      details: {
        agent_name: updatedAgent.agent_name,
        changes_count: changes.length,
        enabled_features: stats.total_enabled,
        total_available: stats.total_available,
        changes: changes,
        updated_by: 'system', // You might want to add user context here
        update_timestamp: new Date().toISOString(),
        features_source: 'AVAILABLE_FEATURES'
      },
      severity: SEVERITY_LEVELS.INFO,
      request
    })

    console.log('✅ Agent updated successfully with dynamic features:', {
      agent_id: updatedAgent.agent_id,
      agent_name: updatedAgent.agent_name,
      changes_count: changes.length,
      enabled_features: stats.total_enabled,
      total_available: stats.total_available
    })

    return NextResponse.json({
      success: true,
      agent: agentWithSummary,
      changes: changes,
      stats: stats,
      message: 'Agent updated successfully with dynamic feature configuration'
    })

  } catch (error) {
    if (client) {
      await client.query('ROLLBACK')
    }
    
    console.error(' Error updating agent:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to update agent',
        details: 'Check that your feature configuration matches AVAILABLE_FEATURES'
      },
      { status: 500 }
    )
  } finally {
    if (client) {
      client.release()
    }
  }
}

// DELETE agent
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  let client: PoolClient | null = null

  try {
    const agentId = params.id

    console.log('🗑️ Deleting agent:', agentId)

    client = await getClient()

    if (!client) {
      throw new Error('Failed to acquire database client')
    }
    
    await client.query('BEGIN')

    // Check if agent exists and get its config for logging
    const existingAgent = await client.query(
      'SELECT agent_id, agent_name, hostname, feature_config FROM agents WHERE agent_id = $1',
      [agentId]
    )

    if (existingAgent.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Agent not found' },
        { status: 404 }
      )
    }

    const agent = existingAgent.rows[0]

    // Check if agent has active jobs
    const activeJobs = await client.query(
      `SELECT COUNT(*) as count FROM jobs 
       WHERE agent_id = $1 AND status IN ('PENDING', 'RUNNING')`,
      [agentId]
    )

    if (parseInt(activeJobs.rows[0].count) > 0) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Cannot delete agent with active jobs. Please complete or cancel all jobs first.' 
        },
        { status: 409 }
      )
    }

    // Get feature stats for logging
    const stats = getFeatureStatistics(agent.feature_config || {})

    // Log the deletion before actually deleting
    await client.query(`
      INSERT INTO audit_logs (
        action, 
        resource, 
        agent_id, 
        details, 
        created_at
      ) VALUES ($1, $2, $3, $4, NOW())
    `, [
      'DELETE',
      'agent',
      agentId,
      JSON.stringify({
        agent_name: agent.agent_name,
        hostname: agent.hostname,
        feature_stats: stats,
        deleted_by: 'system', // You might want to add user context here
        deletion_timestamp: new Date().toISOString(),
        reason: 'User requested deletion',
        features_source: 'AVAILABLE_FEATURES'
      })
    ])

    // Delete the agent (this will cascade to related records based on FK constraints)
    await client.query('DELETE FROM agents WHERE agent_id = $1', [agentId])

    await client.query('COMMIT')

    console.log('✅ Agent deleted successfully:', {
      agent_id: agentId,
      agent_name: agent.agent_name,
      hostname: agent.hostname,
      had_features: stats.total_enabled
    })

    return NextResponse.json({
      success: true,
      message: `Agent ${agent.agent_name} deleted successfully`,
      deleted_stats: stats
    })

  } catch (error) {
    if (client) {
      await client.query('ROLLBACK')
    }
    
    console.error(' Error deleting agent:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to delete agent' 
      },
      { status: 500 }
    )
  } finally {
    if (client) {
      client.release()
    }
  }
}