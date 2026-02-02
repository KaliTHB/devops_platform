/**
 * Feature Manager - Handles feature configuration and automation
 * Works with the features list to provide dynamic feature management
 */

import { FeatureDefinition, getFeatureDefinitionByName, AVAILABLE_FEATURES } from '@/lib/feature-list'

export interface FeatureConfig {
  features: FeatureDefinition[]
  lastModified: string
  version: string
}

/**
 * Feature Manager Class
 */
export class FeatureManager {
  private features: FeatureDefinition[]

  constructor(initialFeatures?: FeatureDefinition[]) {
    this.features = initialFeatures || [...AVAILABLE_FEATURES]
  }

  /**
   * Get all features
   */
  getAllFeatures(): FeatureDefinition[] {
    return [...this.features]
  }

  /**
   * Get enabled features only
   */
  getEnabledFeatures(): FeatureDefinition[] {
    return this.features.filter(feature => feature.enabled)
  }

  /**
   * Get features by category
   */
  getFeaturesByCategory(category: string): FeatureDefinition[] {
    return this.features.filter(feature => feature.category === category)
  }

  /**
   * Get feature by name
   */
  getFeature(name: string): FeatureDefinition | undefined {
    return this.features.find(feature => feature.name === name)
  }

  /**
   * Enable/disable a feature
   */
  toggleFeature(name: string, enabled: boolean): boolean {
    const feature = this.getFeature(name)
    if (!feature) return false

    feature.enabled = enabled
    return true
  }

  /**
   * Update feature configuration
   */
  updateFeatureConfig(name: string, config: Record<string, any>): boolean {
    const feature = this.getFeature(name)
    if (!feature) return false

    feature.config = { ...feature.config, ...config }
    return true
  }

  /**
   * Add a new feature
   */
  addFeature(feature: FeatureDefinition): boolean {
    // Check if feature already exists
    if (this.getFeature(feature.name)) {
      return false
    }

    this.features.push(feature)
    return true
  }

  /**
   * Remove a feature
   */
  removeFeature(name: string): boolean {
    const index = this.features.findIndex(feature => feature.name === name)
    if (index === -1) return false

    this.features.splice(index, 1)
    return true
  }

  /**
   * Reset to default features
   */
  resetToDefaults(): void {
    this.features = [...AVAILABLE_FEATURES]
  }

  /**
   * Export configuration for database storage
   */
  exportConfig(): FeatureConfig {
    return {
      features: [...this.features],
      lastModified: new Date().toISOString(),
      version: '1.0.0'
    }
  }

  /**
   * Import configuration from database
   */
  importConfig(config: FeatureConfig): void {
    if (!config || !config.features) return
    this.features = [...config.features]
  }

  /**
   * Create a feature programmatically
   */
  createFeature(params: {
    name: string
    displayName?: string
    description: string
    category: 'monitoring' | 'logging' | 'security' | 'performance' | 'custom'
    config?: Record<string, any>
    tags?: string[]
  }): FeatureDefinition {
    const name = params.name.toLowerCase().replace(/[^a-z0-9_]/g, '_')
    const displayName = params.displayName || params.name
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ')
    
    const className = name
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join('')

    return {
      name,
      displayName,
      description: params.description,
      className,
      templatePath: `agent/features/${className}.java.template`,
      category: params.category,
      enabled: false,
      version: '1.0.0',
      author: 'Custom',
      tags: params.tags || [params.category],
      dbFieldName: `feature_${name}`,
      priority: this.features.length + 1,
      config: params.config || {}
    }
  }

  /**
   * Bulk enable/disable features by pattern
   */
  bulkToggle(pattern: string, enabled: boolean): number {
    const regex = new RegExp(pattern)
    let count = 0

    this.features.forEach(feature => {
      if (regex.test(feature.name)) {
        feature.enabled = enabled
        count++
      }
    })

    return count
  }

  /**
   * Search features
   */
  searchFeatures(query: string): FeatureDefinition[] {
    const searchTerm = query.toLowerCase()
    return this.features.filter(feature =>
      feature.name.toLowerCase().includes(searchTerm) ||
      feature.displayName.toLowerCase().includes(searchTerm) ||
      feature.description.toLowerCase().includes(searchTerm) ||
      feature.tags.some(tag => tag.toLowerCase().includes(searchTerm)) ||
      feature.category.toLowerCase().includes(searchTerm)
    )
  }
}

// Export singleton instance with default features
export const featureManager = new FeatureManager()

// Helper functions for easy access
export function getDefaultFeaturesConfig(): FeatureConfig {
  return new FeatureManager().exportConfig()
}

export function parseFeatureConfig(configString: string): FeatureConfig | null {
  try {
    return JSON.parse(configString)
  } catch (error) {
    console.error('Error parsing feature config:', error)
    return null
  }
}

export function createFeatureManager(config?: FeatureConfig): FeatureManager {
  const manager = new FeatureManager()
  if (config) {
    manager.importConfig(config)
  }
  return manager
}

export default FeatureManager