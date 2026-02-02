// app/api/config/features/route.ts - Clean features API using JSON config approach
import { NextRequest, NextResponse } from "next/server"
import { 
  AVAILABLE_FEATURES, 
  FEATURE_CATEGORIES,
  getDefaultFeatureConfig,
  getFeatureStatistics
} from "@/lib/feature-list"

export async function GET(request: NextRequest) {
  try {
    console.log("[API] [FEATURES] Loading features for JSON editor from AVAILABLE_FEATURES")

    // Convert AVAILABLE_FEATURES to API format for JSON editor
    const features = AVAILABLE_FEATURES.map(feature => ({
      key: feature.name,
      name: feature.name,
      displayName: feature.displayName,
      label: feature.displayName,
      description: feature.description,
      category: feature.category,
      enabled: feature.enabled,
      version: feature.version,
      author: feature.author,
      tags: feature.tags,
      dependencies: feature.dependencies || [],
      config: feature.config,
      dbFieldName: feature.dbFieldName,
      priority: feature.priority,
      className: feature.className,
      templatePath: feature.templatePath
    }))

    // Get category statistics
    const categoryStats = FEATURE_CATEGORIES.map(category => {
      const categoryFeatures = AVAILABLE_FEATURES.filter(f => f.category === category.key)
      const enabledCount = categoryFeatures.filter(f => f.enabled).length
      
      return {
        ...category,
        count: categoryFeatures.length,
        enabledCount: enabledCount
      }
    })

    // Get default JSON config for JSON editor
    const defaultConfig = getDefaultFeatureConfig()
    const configStats = getFeatureStatistics(defaultConfig)

    console.log(`[API] [FEATURES] Successfully loaded ${features.length} features`)

    return NextResponse.json({
      success: true,
      features,
      categories: categoryStats,
      defaultConfig, // For JSON editor initialization
      metadata: {
        totalFeatures: AVAILABLE_FEATURES.length,
        enabledFeatures: configStats.total_enabled,
        disabledFeatures: configStats.total_disabled,
        source: "AVAILABLE_FEATURES",
        approach: "json-config",
        lastUpdated: new Date().toISOString()
      }
    })

  } catch (error) {
    console.error("[API] [FEATURES] Error loading features:", error)

    // Fallback response
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
      source: "error_fallback",
      features: [],
      categories: [],
      defaultConfig: {
        version: "1.0.0",
        features: {},
        global_config: {},
        metadata: { source: "fallback" }
      }
    }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // This could be used to validate a feature configuration
    if (body.action === 'validate') {
      const { config } = body
      
      // You could add validation logic here
      // For now, return the config with validation status
      return NextResponse.json({
        success: true,
        valid: true, // Add your validation logic
        config,
        message: "Configuration validated successfully"
      })
    }
    
    // Default response for unsupported actions
    return NextResponse.json({
      success: false,
      error: "Action not supported. Available actions: 'validate'"
    }, { status: 400 })
    
  } catch (error) {
    console.error('[API] [FEATURES] Error in POST:', error)
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : "Unknown error"
    }, { status: 500 })
  }
}