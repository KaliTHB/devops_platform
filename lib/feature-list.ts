// lib/feature-list.ts - Complete file optimized for JSON editor approach
// SINGLE SOURCE OF TRUTH - All features defined here

export interface FeatureDefinition {
  name: string
  displayName: string
  description: string
  className: string
  templatePath: string
  category: string
  enabled: boolean
  version: string
  author: string
  tags: string[]
  dependencies?: string[]
  config: Record<string, any>
  dbFieldName: string
  priority: number
}

// ✅ SINGLE SOURCE OF TRUTH - All features defined here
export const AVAILABLE_FEATURES: FeatureDefinition[] = [
  {
    name: 'scrape_nodelogs',
    displayName: 'Node Log Scraper',
    description: 'Scrapes and monitors application logs from specified directories',
    className: 'NodeLogScraper',
    templatePath: 'agent/features/NodeLogScraper.java.template',
    category: 'logging',
    enabled: true,
    version: '1.0.0',
    author: 'THB DevOps',
    tags: ['logging', 'monitoring', 'files'],
    dbFieldName: 'feature_scrape_logs',
    priority: 1,
    config: {
      logPaths: '/var/log/app,/opt/app/logs',
      scrapeInterval: 300,
      maxFileSize: '100MB',
      logFormat: 'auto',
      includeRotated: true,
      logLevel: 'INFO',
      retentionDays: 30,
      includePatterns: ['*.log', '*.out'],
      excludePatterns: ['*.tmp', '*.lock']
    }
  },
  {
    name: 'scrape_dockerlogs',
    displayName: 'Docker Log Scraper',
    description: 'Scrapes logs from Docker containers',
    className: 'DockerLogScraper',
    templatePath: 'agent/features/DockerLogScraper.java.template',
    category: 'logging',
    enabled: true,
    version: '1.0.0',
    author: 'THB DevOps',
    tags: ['docker', 'containers', 'logging'],
    dependencies: ['docker'],
    dbFieldName: 'feature_scrape_dockerlogs',
    priority: 2,
    config: {
      dockerHost: 'unix:///var/run/docker.sock',
      containerFilters: '*',
      includeLabels: true,
      maxLogLines: 1000,
      followLogs: true,
      logDriver: 'json-file',
      maxSize: '10m',
      maxFiles: '3'
    }
  },
  {
    name: 'scrape_nodemetrics',
    displayName: 'Node Metrics Collector',
    description: 'Collects system metrics like CPU, memory, disk usage',
    className: 'NodeMetricsScraper',
    templatePath: 'agent/features/NodeMetricsScraper.java.template',
    category: 'monitoring',
    enabled: true,
    version: '1.0.0',
    author: 'THB DevOps',
    tags: ['metrics', 'system', 'performance'],
    dbFieldName: 'feature_scrape_metrics',
    priority: 3,
    config: {
      metricsInterval: 60,
      includeCPU: true,
      includeMemory: true,
      includeDisk: true,
      includeNetwork: true,
      alertThreshold: 80,
      collectionInterval: '30s',
      metricsPort: 9090,
      includeSystemMetrics: true,
      includeProcessMetrics: true,
      customMetrics: []
    }
  },
  {
    name: 'scrape_dockermetrics',
    displayName: 'Docker Metrics Collector',
    description: 'Collects metrics from Docker containers',
    className: 'DockerMetricsScraper',
    templatePath: 'agent/features/DockerMetricsScraper.java.template',
    category: 'monitoring',
    enabled: true,
    version: '1.0.0',
    author: 'THB DevOps',
    tags: ['docker', 'containers', 'metrics'],
    dependencies: ['docker'],
    dbFieldName: 'feature_scrape_dockermetrics',
    priority: 4,
    config: {
      dockerHost: 'unix:///var/run/docker.sock',
      metricsPort: 9100,
      collectInterval: 30,
      includeNetworkStats: true,
      includeVolumeStats: true,
      dockerEndpoint: 'unix:///var/run/docker.sock',
      collectContainerStats: true,
      collectImageStats: false,
      statsInterval: '60s'
    }
  },
  {
    name: 'tunnel',
    displayName: 'Reverse tunnel',
    description: 'Reverse tunneling from Private node to Public server',
    className: 'DockerMetricsScraper',
    templatePath: 'agent/features/Tunnel.java.template',
    category: 'security',
    enabled: true,
    version: '1.0.0',
    author: 'THB DevOps',
    tags: ['security', 'tunnel'],
    dependencies: ['docker'],
    dbFieldName: 'feature_tunnel',
    priority: 5,
    config: {
    }
  }
]

// ✅ FEATURE CATEGORIES - Generated from AVAILABLE_FEATURES
export const FEATURE_CATEGORIES = [
  { key: 'logging', label: 'Logging', color: 'bg-blue-500', description: 'Log collection and monitoring features' },
  { key: 'monitoring', label: 'Monitoring', color: 'bg-green-500', description: 'System and application monitoring' },
  { key: 'security', label: 'Security', color: 'bg-red-500', description: 'Security monitoring and compliance' },
  { key: 'database', label: 'Database', color: 'bg-purple-500', description: 'Database monitoring and backup' },
  { key: 'network', label: 'Network', color: 'bg-orange-500', description: 'Network monitoring and diagnostics' },
]

// ===================================================================
// JSON CONFIG FUNCTIONS - Primary functions for JSON editor approach
// ===================================================================

// ✅ GENERATE DEFAULT JSON CONFIG FROM AVAILABLE_FEATURES
export function getDefaultFeatureConfig() {
  const features: Record<string, any> = {}
  
  // Build features object from AVAILABLE_FEATURES - single source of truth
  AVAILABLE_FEATURES.forEach(feature => {
    features[feature.name] = {
      enabled: feature.enabled, // Use default from AVAILABLE_FEATURES
      config: { ...feature.config }, // Deep copy config from AVAILABLE_FEATURES
      description: feature.description,
      displayName: feature.displayName,
      category: feature.category,
      className: feature.className,
      version: feature.version,
      author: feature.author,
      tags: [...feature.tags], // Copy array
      dependencies: feature.dependencies ? [...feature.dependencies] : [],
      templatePath: feature.templatePath,
      dbFieldName: feature.dbFieldName,
      priority: feature.priority
    }
  })

  return {
    version: '1.0.0',
    created_at: new Date().toISOString(),
    features: features,
    global_config: {
      heartbeat_interval: '30s',
      max_concurrent_tasks: 5,
      enable_ssl: true,
      log_level: 'INFO',
      server_timeout: 30000,
      retry_attempts: 3,
      batch_size: 100
    },
    metadata: {
      source: 'AVAILABLE_FEATURES',
      total_available: AVAILABLE_FEATURES.length,
      enabled_by_default: AVAILABLE_FEATURES.filter(f => f.enabled).length,
      categories: Array.from(new Set(AVAILABLE_FEATURES.map(f => f.category))),
      generated_at: new Date().toISOString()
    }
  }
}

// ✅ VALIDATE JSON CONFIG AGAINST AVAILABLE_FEATURES
export function validateFeatureConfig(config: any): boolean {
  try {
    if (!config || typeof config !== 'object') {
      console.warn('Config must be an object')
      return false
    }
    
    if (!config.features || typeof config.features !== 'object') {
      console.warn('Config must have a features object')
      return false
    }
    
    if (!config.version) {
      console.warn('Config must have a version')
      return false
    }
    
    // Validate feature names against AVAILABLE_FEATURES
    const availableFeatureNames = AVAILABLE_FEATURES.map(f => f.name)
    const configFeatureNames = Object.keys(config.features)
    
    const unknownFeatures = configFeatureNames.filter(name => !availableFeatureNames.includes(name))
    if (unknownFeatures.length > 0) {
      console.warn(`Unknown features in config: ${unknownFeatures.join(', ')}`)
      // Still return true but log warning - allows for flexible config
    }
    
    // Validate each feature structure
    for (const [featureName, featureConfig] of Object.entries(config.features)) {
      if (typeof featureConfig !== 'object' || featureConfig === null) {
        console.warn(`Feature ${featureName} must be an object`)
        return false
      }
      
      const feature = featureConfig as any
      if (typeof feature.enabled !== 'boolean') {
        console.warn(`Feature ${featureName} must have a boolean 'enabled' property`)
        return false
      }
    }
    
    return true
  } catch (error) {
    console.error('Feature config validation error:', error)
    return false
  }
}

// ✅ GET ENABLED FEATURES FROM JSON CONFIG
export function getEnabledFeaturesFromConfig(config: any): string[] {
  if (!config?.features) return []
  
  return Object.entries(config.features)
    .filter(([_, feature]: [string, any]) => feature?.enabled === true)
    .map(([name, _]) => name)
}

// ✅ GET FEATURE STATISTICS FROM JSON CONFIG
export function getFeatureStatistics(config: any) {
  const enabledFeatures = getEnabledFeaturesFromConfig(config)
  const categoryStats: Record<string, number> = {}
  
  // Count enabled features by category
  enabledFeatures.forEach(featureName => {
    const feature = AVAILABLE_FEATURES.find(f => f.name === featureName)
    if (feature) {
      categoryStats[feature.category] = (categoryStats[feature.category] || 0) + 1
    }
  })
  
  return {
    total_available: AVAILABLE_FEATURES.length,
    total_enabled: enabledFeatures.length,
    total_disabled: AVAILABLE_FEATURES.length - enabledFeatures.length,
    enabled_features: enabledFeatures,
    category_breakdown: categoryStats,
    categories_available: Array.from(new Set(AVAILABLE_FEATURES.map(f => f.category))),
    percentage_enabled: Math.round((enabledFeatures.length / AVAILABLE_FEATURES.length) * 100)
  }
}

// ✅ GENERATE AGENT PROPERTIES FILE FROM JSON CONFIG
export function generateAgentProperties(featureConfig: any, agentInfo: any): string {
  if (!validateFeatureConfig(featureConfig)) {
    throw new Error('Invalid feature configuration')
  }

  const enabledFeatures = getEnabledFeaturesFromConfig(featureConfig)
  const globalConfig = featureConfig.global_config || {}

  let properties = `# THB DevOps Agent Configuration
# Generated on: ${new Date().toISOString()}
# Features loaded from: JSON Configuration Editor
# Agent: ${agentInfo.agent_name || 'Unknown'}

# =============================================
# BASIC AGENT CONFIGURATION
# =============================================
agent.uuid=${agentInfo.agent_id || ''}
agent.name=${agentInfo.agent_name || ''}
agent.hostname=${agentInfo.hostname || ''}
agent.ip=${agentInfo.ip_address || ''}
agent.port=${agentInfo.port || 22}
client.id=${agentInfo.client_uuid || ''}
server.url=${process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'}
agent.version=1.0.0
environments=${Array.isArray(agentInfo.environment) ? agentInfo.environment.join(',') : 'production'}

# =============================================
# GLOBAL CONFIGURATION
# =============================================
heartbeat.interval=${globalConfig.heartbeat_interval || '30s'}
max.concurrent.tasks=${globalConfig.max_concurrent_tasks || 5}
enable.ssl=${globalConfig.enable_ssl || true}
log.level=${globalConfig.log_level || 'INFO'}
server.timeout=${globalConfig.server_timeout || 30000}
retry.attempts=${globalConfig.retry_attempts || 3}
batch.size=${globalConfig.batch_size || 100}

# =============================================
# API ENDPOINTS
# =============================================
api.heartbeat.url=\${server.url}/api/heartbeat
api.metrics.url=\${server.url}/api/metrics
api.logs.url=\${server.url}/api/logs
api.config.url=\${server.url}/api/agents/\${agent.uuid}/config

# =============================================
# FEATURE CONFIGURATION
# =============================================
features.enabled=${enabledFeatures.join(',')}
features.count=${enabledFeatures.length}
features.total=${AVAILABLE_FEATURES.length}
features.categories=${Array.from(new Set(enabledFeatures.map(name => {
  const feature = AVAILABLE_FEATURES.find(f => f.name === name)
  return feature ? feature.category : 'unknown'
}))).join(',')}

`

  // Add individual feature configurations
  enabledFeatures.forEach(featureName => {
    const configFeature = featureConfig.features[featureName]
    const availableFeature = AVAILABLE_FEATURES.find(f => f.name === featureName)
    
    if (!availableFeature) {
      console.warn(`Feature ${featureName} not found in AVAILABLE_FEATURES`)
      return
    }

    properties += `
# =============================================
# FEATURE: ${availableFeature.displayName}
# =============================================
feature.${featureName}.enabled=true
feature.${featureName}.className=${availableFeature.className}
feature.${featureName}.category=${availableFeature.category}
feature.${featureName}.version=${availableFeature.version}
feature.${featureName}.description=${availableFeature.description}
feature.${featureName}.author=${availableFeature.author || 'Unknown'}
feature.${featureName}.templatePath=${availableFeature.templatePath}
feature.${featureName}.priority=${availableFeature.priority || 1}
feature.${featureName}.tags=${availableFeature.tags.join(',')}
${availableFeature.dependencies ? `feature.${featureName}.dependencies=${availableFeature.dependencies.join(',')}` : ''}

`

    // Add user's custom config from JSON editor
    const userConfig = configFeature.config || {}
    Object.entries(userConfig).forEach(([key, value]) => {
      properties += `feature.${featureName}.${key}=${value}\n`
    })
  })

  // Add metadata
  properties += `
# =============================================
# METADATA
# =============================================
config.source=JSON_EDITOR
config.generated.timestamp=${new Date().toISOString()}
config.features.total=${AVAILABLE_FEATURES.length}
config.features.enabled=${enabledFeatures.length}
config.features.disabled=${AVAILABLE_FEATURES.length - enabledFeatures.length}
config.agent.id=${agentInfo.agent_id || ''}
config.agent.name=${agentInfo.agent_name || ''}
config.client.id=${agentInfo.client_uuid || ''}

`

  return properties
}

// ===================================================================
// DATABASE COMPATIBILITY FUNCTIONS
// ===================================================================

// ✅ CONVERT JSON CONFIG TO DATABASE BOOLEAN FLAGS
export function convertJsonConfigToDbFlags(jsonConfig: any): Record<string, boolean> {
  const dbFlags: Record<string, boolean> = {}
  const enabledFeatures = getEnabledFeaturesFromConfig(jsonConfig)
  
  // Set all features to false first
  AVAILABLE_FEATURES.forEach(feature => {
    dbFlags[feature.dbFieldName] = false
  })
  
  // Enable features that are enabled in JSON config
  enabledFeatures.forEach(featureName => {
    const feature = AVAILABLE_FEATURES.find(f => f.name === featureName)
    if (feature) {
      dbFlags[feature.dbFieldName] = true
    }
  })
  
  return dbFlags
}

// ✅ CONVERT DATABASE BOOLEAN FLAGS TO JSON CONFIG
export function convertDbFlagsToJsonConfig(dbData: any): any {
  const config = getDefaultFeatureConfig()
  
  // Reset all features to disabled first
  Object.keys(config.features).forEach(featureName => {
    config.features[featureName].enabled = false
  })
  
  // Enable features based on database flags
  AVAILABLE_FEATURES.forEach(feature => {
    if (dbData[feature.dbFieldName] === true) {
      if (config.features[feature.name]) {
        config.features[feature.name].enabled = true
      }
    }
  })
  
  // Update metadata with proper type handling
  config.metadata = {
    ...config.metadata,
    source: 'DATABASE_CONVERSION',
    generated_at: new Date().toISOString() // Update existing field instead of adding new one
  }

  return config
}

// ✅ EXTRACT FEATURES FROM DATABASE FLAGS (for legacy compatibility)
export function extractFeaturesFromDbFlags(agentData: any): string[] {
  const enabledFeatures: string[] = []
  
  AVAILABLE_FEATURES.forEach(feature => {
    const isEnabled = agentData[feature.dbFieldName]
    if (isEnabled === true) {
      enabledFeatures.push(feature.name)
    }
  })
  
  return enabledFeatures
}

// ✅ CONVERT FEATURES ARRAY TO DATABASE BOOLEAN FLAGS
export function convertFeaturesToDbFlags(features: string[]): Record<string, boolean> {
  const dbFlags: Record<string, boolean> = {}
  
  AVAILABLE_FEATURES.forEach(feature => {
    dbFlags[feature.dbFieldName] = features.includes(feature.name)
  })
  
  return dbFlags
}

// ===================================================================
// UTILITY FUNCTIONS
// ===================================================================

// ✅ GET FEATURE BY NAME FROM AVAILABLE_FEATURES
export function getFeatureDefinitionByName(featureName: string): FeatureDefinition | undefined {
  return AVAILABLE_FEATURES.find(f => f.name === featureName)
}

// ✅ GET ALL AVAILABLE CATEGORIES
export function getAvailableCategories(): string[] {
  return Array.from(new Set(AVAILABLE_FEATURES.map(f => f.category)))
}

// ✅ GET DEFAULT FEATURE FLAGS FOR DATABASE
export function getDefaultFeatureFlags(): Record<string, boolean> {
  const defaultFlags: Record<string, boolean> = {}
  
  AVAILABLE_FEATURES.forEach(feature => {
    defaultFlags[feature.dbFieldName] = feature.enabled
  })
  
  return defaultFlags
}

// ✅ VALIDATE FEATURE NAMES
export function validateFeatureNames(features: string[]): { valid: string[], invalid: string[] } {
  const validFeatureNames = AVAILABLE_FEATURES.map(f => f.name)
  
  const valid = features.filter(name => validFeatureNames.includes(name))
  const invalid = features.filter(name => !validFeatureNames.includes(name))
  
  return { valid, invalid }
}

// ✅ GET ALL FEATURE NAMES
export function getFeatureNames(): string[] {
  return AVAILABLE_FEATURES.map(f => f.name)
}

// ✅ GET ALL DATABASE FIELD NAMES
export function getFeatureDbFields(): string[] {
  return AVAILABLE_FEATURES.map(f => f.dbFieldName)
}

// Export DEFAULT_FEATURES that's being imported
export const DEFAULT_FEATURES: FeatureDefinition[] = AVAILABLE_FEATURES.map(feature => ({
  ...feature,
  enabled: feature.enabled
}))

// Export getDefaultFeatures function
export function getDefaultFeatures(): FeatureDefinition[] {
  return [...DEFAULT_FEATURES]
}


export function convertFeatureConfigForDatabase(fullFeatureConfig: any): any | null {
  if (!fullFeatureConfig || !validateFeatureConfig(fullFeatureConfig)) {
    return null
  }

  try {
    // Clean features: only keep enabled + config
    const cleanFeatures: Record<string, any> = {}
    
    if (fullFeatureConfig.features) {
      for (const [featureName, featureConfig] of Object.entries(fullFeatureConfig.features)) {
        const feature = featureConfig as any
        
        if (typeof feature === 'object' && feature !== null && typeof feature.enabled === 'boolean') {
          // ONLY store enabled and config - strip ALL metadata
          cleanFeatures[featureName] = {
            enabled: feature.enabled,
            config: feature.config || {}
          }
        }
      }
    }

    // Return clean structure for database
    const databaseConfig = {
      features: cleanFeatures,
      global_config: fullFeatureConfig.global_config || {
        heartbeat_interval: '30s',
        log_level: 'INFO',
        max_concurrent_tasks: 5
      },
      metadata: {
        version: '1.0.0',
        created_at: new Date().toISOString(),
        source: 'JSON_EDITOR'
      }
    }

    console.log('[CONVERTER] Feature config converted for database:', {
      original_features: Object.keys(fullFeatureConfig.features || {}),
      clean_features: Object.keys(cleanFeatures),
      enabled_count: Object.values(cleanFeatures).filter((f: any) => f.enabled).length,
      total_size_reduction: JSON.stringify(fullFeatureConfig).length - JSON.stringify(databaseConfig).length
    })

    return databaseConfig
    
  } catch (error) {
    console.error('[CONVERTER] Error converting feature config:', error)
    return null
  }
}

/**
 * Convert database feature config back to full format (for editing)
 * Merges stored config with AVAILABLE_FEATURES metadata
 */
export function convertDatabaseConfigToFull(databaseConfig: any, AVAILABLE_FEATURES: any[]): any {
  if (!databaseConfig?.features) {
    // Return default config if no database config
    return getDefaultFeatureConfigFromAvailableFeatures(AVAILABLE_FEATURES)
  }

  try {
    const fullFeatures: Record<string, any> = {}
    
    // Start with all available features (disabled by default)
    AVAILABLE_FEATURES.forEach(feature => {
      fullFeatures[feature.name] = {
        enabled: false, // Default to disabled
        config: { ...feature.config }, // Default config
        // Add back all metadata for JSON editor
        description: feature.description,
        displayName: feature.displayName,
        category: feature.category,
        className: feature.className,
        version: feature.version,
        author: feature.author,
        tags: [...feature.tags],
        dependencies: feature.dependencies ? [...feature.dependencies] : [],
        templatePath: feature.templatePath,
        priority: feature.priority,
        dbFieldName: feature.dbFieldName
      }
    })

    // Override with database values where they exist
    if (databaseConfig.features) {
      for (const [featureName, dbFeature] of Object.entries(databaseConfig.features)) {
        const feature = dbFeature as any
        if (fullFeatures[featureName]) {
          // Update enabled status and config from database
          fullFeatures[featureName].enabled = Boolean(feature.enabled)
          fullFeatures[featureName].config = { ...fullFeatures[featureName].config, ...(feature.config || {}) }
        }
      }
    }

    return {
      features: fullFeatures,
      global_config: databaseConfig.global_config || {
        heartbeat_interval: '30s',
        log_level: 'INFO',
        max_concurrent_tasks: 5
      },
      metadata: {
        version: '1.0.0',
        source: 'DATABASE_WITH_METADATA',
        loaded_at: new Date().toISOString(),
        original_source: databaseConfig.metadata?.source || 'unknown'
      }
    }
    
  } catch (error) {
    console.error('[CONVERTER] Error converting database config to full format:', error)
    return getDefaultFeatureConfigFromAvailableFeatures(AVAILABLE_FEATURES)
  }
}

/**
 * Generate default config from AVAILABLE_FEATURES (fallback)
 */
function getDefaultFeatureConfigFromAvailableFeatures(AVAILABLE_FEATURES: any[]): any {
  const features: Record<string, any> = {}
  
  AVAILABLE_FEATURES.forEach(feature => {
    features[feature.name] = {
      enabled: feature.enabled,
      config: { ...feature.config },
      description: feature.description,
      displayName: feature.displayName,
      category: feature.category,
      className: feature.className,
      version: feature.version,
      author: feature.author,
      tags: [...feature.tags],
      dependencies: feature.dependencies ? [...feature.dependencies] : [],
      templatePath: feature.templatePath,
      priority: feature.priority,
      dbFieldName: feature.dbFieldName
    }
  })

  return {
    features,
    global_config: {
      heartbeat_interval: '30s',
      log_level: 'INFO',
      max_concurrent_tasks: 5,
      enable_ssl: true,
      server_timeout: 30000,
      retry_attempts: 3,
      batch_size: 100
    },
    metadata: {
      version: '1.0.0',
      created_at: new Date().toISOString(),
      source: 'DEFAULT_FROM_AVAILABLE_FEATURES'
    }
  }
}