// app/api/agents/[id]/features/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/postgres'
import { AVAILABLE_FEATURES, convertFeaturesToDbFlags, extractFeaturesFromDbFlags } from '@/lib/feature-list'

// GET /api/agents/[id]/features - Get agent features
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const agentId = params.id

    if (!agentId) {
      return NextResponse.json(
        { error: 'Agent ID is required' },
        { status: 400 }
      )
    }

    // Get agent from database
    const agentResult = await query(
      'SELECT * FROM agents WHERE id = $1',
      [agentId]
    )

    if (agentResult.rows.length === 0) {
      return NextResponse.json(
        { error: 'Agent not found' },
        { status: 404 }
      )
    }

    const agent = agentResult.rows[0]

    // Extract enabled features from database boolean flags
    const enabledFeatures = extractFeaturesFromDbFlags(agent)

    // Get feature definitions with current status
    const featuresWithStatus = AVAILABLE_FEATURES.map(feature => ({
      ...feature,
      enabled: enabledFeatures.includes(feature.name)
    }))

    return NextResponse.json({
      success: true,
      agent: {
        id: agent.id,
        name: agent.agent_name,
        client_id: agent.client_id
      },
      features: featuresWithStatus,
      enabledFeatures,
      stats: {
        total: AVAILABLE_FEATURES.length,
        enabled: enabledFeatures.length,
        disabled: AVAILABLE_FEATURES.length - enabledFeatures.length
      }
    })

  } catch (error) {
    console.error('Error getting agent features:', error)
    return NextResponse.json(
      { error: 'Failed to retrieve agent features' },
      { status: 500 }
    )
  }
}

// PUT /api/agents/[id]/features - Update agent features
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const agentId = params.id
    const { features } = await request.json()

    if (!agentId) {
      return NextResponse.json(
        { error: 'Agent ID is required' },
        { status: 400 }
      )
    }

    if (!Array.isArray(features)) {
      return NextResponse.json(
        { error: 'Features must be an array of feature names' },
        { status: 400 }
      )
    }

    // Validate feature names
    const validFeatureNames = AVAILABLE_FEATURES.map(f => f.name)
    const invalidFeatures = features.filter(name => !validFeatureNames.includes(name))
    
    if (invalidFeatures.length > 0) {
      return NextResponse.json(
        { error: `Invalid feature names: ${invalidFeatures.join(', ')}` },
        { status: 400 }
      )
    }

    // Convert feature names to database boolean flags
    const dbFlags = convertFeaturesToDbFlags(features)

    // Build dynamic update query
    const flagColumns = Object.keys(dbFlags)
    const flagValues = Object.values(dbFlags)
    
    const setClause = flagColumns
      .map((col, index) => `${col} = $${index + 2}`)
      .join(', ')

    const updateQuery = `
      UPDATE agents 
      SET ${setClause}, updated_at = NOW()
      WHERE id = $1
      RETURNING *
    `

    const result = await query(updateQuery, [agentId, ...flagValues])

    if (result.rows.length === 0) {
      return NextResponse.json(
        { error: 'Agent not found' },
        { status: 404 }
      )
    }

    const updatedAgent = result.rows[0]
    const updatedFeatures = extractFeaturesFromDbFlags(updatedAgent)

    return NextResponse.json({
      success: true,
      message: 'Agent features updated successfully',
      agent: {
        id: updatedAgent.id,
        name: updatedAgent.agent_name,
        client_id: updatedAgent.client_id,
        updated_at: updatedAgent.updated_at
      },
      features: updatedFeatures,
      stats: {
        total: AVAILABLE_FEATURES.length,
        enabled: updatedFeatures.length,
        disabled: AVAILABLE_FEATURES.length - updatedFeatures.length
      }
    })

  } catch (error) {
    console.error('Error updating agent features:', error)
    return NextResponse.json(
      { error: 'Failed to update agent features' },
      { status: 500 }
    )
  }
}

// PATCH /api/agents/[id]/features - Toggle individual feature
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const agentId = params.id
    const { featureName, enabled } = await request.json()

    if (!agentId) {
      return NextResponse.json(
        { error: 'Agent ID is required' },
        { status: 400 }
      )
    }

    if (!featureName || typeof enabled !== 'boolean') {
      return NextResponse.json(
        { error: 'featureName and enabled (boolean) are required' },
        { status: 400 }
      )
    }

    // Find the feature definition
    const feature = AVAILABLE_FEATURES.find(f => f.name === featureName)
    if (!feature) {
      return NextResponse.json(
        { error: `Feature '${featureName}' not found` },
        { status: 400 }
      )
    }

    // Update the specific feature flag
    const updateQuery = `
      UPDATE agents 
      SET ${feature.dbFieldName} = $2, updated_at = NOW()
      WHERE id = $1
      RETURNING *
    `

    const result = await query(updateQuery, [agentId, enabled])

    if (result.rows.length === 0) {
      return NextResponse.json(
        { error: 'Agent not found' },
        { status: 404 }
      )
    }

    const updatedAgent = result.rows[0]
    const updatedFeatures = extractFeaturesFromDbFlags(updatedAgent)

    return NextResponse.json({
      success: true,
      message: `Feature '${featureName}' ${enabled ? 'enabled' : 'disabled'} successfully`,
      agent: {
        id: updatedAgent.id,
        name: updatedAgent.agent_name,
        client_id: updatedAgent.client_id,
        updated_at: updatedAgent.updated_at
      },
      featureName,
      enabled,
      features: updatedFeatures,
      stats: {
        total: AVAILABLE_FEATURES.length,
        enabled: updatedFeatures.length,
        disabled: AVAILABLE_FEATURES.length - updatedFeatures.length
      }
    })

  } catch (error) {
    console.error('Error toggling agent feature:', error)
    return NextResponse.json(
      { error: 'Failed to toggle agent feature' },
      { status: 500 }
    )
  }
}