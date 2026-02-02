import { NextRequest, NextResponse } from "next/server"
import { getDefaultFeatures, FeatureDefinition } from "@/lib/feature-list"

// Convert FeatureDefinition[] to the expected API format
function convertFeaturesToAPIFormat(features: FeatureDefinition[]) {
  const apiFeatures: Record<string, any> = {}
  
  features.forEach((feature, index) => {
    apiFeatures[feature.name] = {
      enabled: feature.enabled,
      description: feature.description,
      displayName: feature.displayName,
      priority: index + 1,
      category: feature.category,
      className: feature.className,
      templatePath: feature.templatePath,
      version: feature.version,
      author: feature.author,
      tags: feature.tags,
      dependencies: feature.dependencies || [],
      config: feature.config
    }
  })
  
  return apiFeatures
}

export async function GET(request: NextRequest) {
  try {
    console.log('[API] [DEFAULT_FEATURES] Loading default feature configuration from feature-list.ts...')

    const defaultFeatures = getDefaultFeatures()
    const features = convertFeaturesToAPIFormat(defaultFeatures)
    const categories = Array.from(new Set(defaultFeatures.map(f => f.category)))
    const enabledCount = defaultFeatures.filter(f => f.enabled).length
    const totalCount = defaultFeatures.length
    
    console.log(`[API] [DEFAULT_FEATURES] Successfully loaded ${totalCount} features (${enabledCount} enabled)`)

    return NextResponse.json({
      success: true,
      features,
      metadata: {
        totalFeatures: totalCount,
        enabledFeatures: enabledCount,
        disabledFeatures: totalCount - enabledCount,
        categories,
        source: "feature-list.ts"
      },
      loadedAt: new Date().toISOString()
    })

  } catch (error) {
    console.error('[API] [DEFAULT_FEATURES] Error loading default features:', error)
    
    const fallbackFeatures = {
      scrape_nodelogs: {
        enabled: true,
        description: "Scrapes and monitors application logs from specified directories",
        priority: 1,
        category: "logging"
      },
      scrape_nodemetrics: {
        enabled: true,
        description: "Collects system metrics like CPU, memory, disk usage",
        priority: 2,
        category: "monitoring"
      }
    }
    
    return NextResponse.json({
      success: true,
      features: fallbackFeatures,
      metadata: {
        source: "error_fallback",
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    })
  }
}