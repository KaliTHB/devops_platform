import { NextRequest, NextResponse } from 'next/server'
import { getDefaultFeatures } from '@/lib/feature-list'
import { createFeatureManager, FeatureManager } from '@/lib/feature-manager'
import { requireAuth } from '@/lib/auth-actions'

// GET /api/features - Get default features list
export async function GET(request: NextRequest) {
  try {
    await requireAuth()

    const searchParams = request.nextUrl.searchParams
    const category = searchParams.get('category')
    const enabled = searchParams.get('enabled')

    let features = getDefaultFeatures()

    // Filter by category if specified
    if (category) {
      features = features.filter(feature => feature.category === category)
    }

    // Filter by enabled status if specified
    if (enabled !== null) {
      const isEnabled = enabled === 'true'
      features = features.filter(feature => feature.enabled === isEnabled)
    }

    return NextResponse.json({
      success: true,
      features,
      total: features.length,
      categories: Array.from(new Set(features.map(f => f.category))),
      stats: {
        total: features.length,
        enabled: features.filter(f => f.enabled).length,
        disabled: features.filter(f => !f.enabled).length,
        byCategory: features.reduce((acc, f) => {
          acc[f.category] = (acc[f.category] || 0) + 1
          return acc
        }, {} as Record<string, number>)
      }
    })

  } catch (error) {
    console.error('Error fetching features:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch features' },
      { status: 500 }
    )
  }
}

// POST /api/features/validate - Validate feature configuration
export async function POST(request: NextRequest) {
  try {
    await requireAuth()

    const body = await request.json()
    const { featureConfig } = body

    if (!featureConfig) {
      return NextResponse.json(
        { success: false, error: 'Feature configuration is required' },
        { status: 400 }
      )
    }

    // Parse and validate the configuration
    let parsedConfig
    try {
      parsedConfig = typeof featureConfig === 'string' 
        ? JSON.parse(featureConfig)
        : featureConfig
    } catch (parseError) {
      return NextResponse.json(
        { success: false, error: 'Invalid JSON format' },
        { status: 400 }
      )
    }

    // Validate config structure before importing
    if (!parsedConfig || !parsedConfig.features) {
      return NextResponse.json(
        { success: false, error: 'Invalid feature configuration structure' },
        { status: 400 }
      )
    }

    // Create feature manager and import config
    const featureManager = createFeatureManager()
    featureManager.importConfig(parsedConfig)  // No return value check needed

    // Validate the imported features
    const allFeatures = featureManager.getAllFeatures()
    const enabledFeatures = featureManager.getEnabledFeatures()

    const warnings: string[] = []
    const errors: string[] = []

    // Check for unknown features
    if (parsedConfig.features) {
      const validFeatureNames = allFeatures.map(f => f.name)
      
      Object.keys(parsedConfig.features).forEach(featureName => {
        if (!validFeatureNames.includes(featureName)) {
          warnings.push(`Unknown feature: ${featureName}`)
        }
      })
    }

    const isValid = errors.length === 0

    return NextResponse.json({
      success: true,
      valid: isValid,
      warnings,
      errors,
      parsedConfig: isValid ? parsedConfig : null,
      enabledFeatures: enabledFeatures.map(f => f.name),
      stats: {
        total: allFeatures.length,
        enabled: enabledFeatures.length,
        disabled: allFeatures.length - enabledFeatures.length
      }
    })

  } catch (error) {
    console.error('Error validating features:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to validate feature configuration' },
      { status: 500 }
    )
  }
}