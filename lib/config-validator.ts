// lib/config-validator.ts
import { type AgentConfig } from '@/models/agent'

/**
 * Enhanced configuration validator with detailed error reporting
 */
export function validateAndSanitizeConfig(input: Partial<AgentConfig>): {
  config: AgentConfig
  warnings: string[]
  errors: string[]
  isValid: boolean
} {
  const warnings: string[] = []
  const errors: string[] = []
  
  console.log(' Validating agent configuration...')
  console.log('Input config:', JSON.stringify(input, null, 2))
  
  // Create sanitized config with defaults - only using properties from AgentConfig interface
  const config: AgentConfig = {
    agent_id: input.agent_id || generateAgentUuid(),
    agent_name: input.agent_name || generateAgentName(),
    hostname: input.hostname || 'localhost',
    ip_address: input.ip_address || '127.0.0.1',
    client_uuid: input.client_uuid || 'default-client',
    auth_token: input.auth_token || '',
    download_token: input.download_token || '',
    serverUrl: input.serverUrl || 'http://localhost:3000',
    environment: sanitizeEnvironments(input.environment),
    feature_config: input.feature_config || getDefaultFeatureConfig(),
    version: input.version || '1.0.0',
    parameters: input.parameters || {},
    description: input.description || '',
  }
  
  // Track what was auto-generated or defaulted
  if (!input.agent_id) {
    warnings.push(`Agent ID was auto-generated: ${config.agent_id}`)
  }
  
  if (!input.agent_name) {
    warnings.push(`Agent name was auto-generated: ${config.agent_name}`)
  }
  
  if (!input.client_uuid) {
    warnings.push(`Client UUID defaulted to: ${config.client_uuid}`)
  }
  
  if (!input.version) {
    warnings.push(`Version defaulted to: ${config.version}`)
  }
  
  // Validate required fields
  if (!config.agent_id || config.agent_id.trim().length < 8) {
    errors.push('Agent ID must be at least 8 characters long')
  }
  
  if (!config.agent_name || config.agent_name.trim().length === 0) {
    errors.push('Agent name cannot be empty')
  }
  
  if (!config.client_uuid || config.client_uuid.trim().length === 0) {
    errors.push('Client UUID cannot be empty')
  }
  
  if (!config.hostname || config.hostname.trim().length === 0) {
    errors.push('Hostname cannot be empty')
  }
  
  if (!config.ip_address || config.ip_address.trim().length === 0) {
    errors.push('IP address cannot be empty')
  }
  
  // Validate server URL if provided
  if (config.serverUrl) {
    try {
      new URL(config.serverUrl)
    } catch {
      errors.push(`Invalid server URL format: ${config.serverUrl}`)
    }
  } else {
    warnings.push('Server URL not provided - will be resolved dynamically')
  }
  
  // Validate version format
  if (config.version && !/^\d+\.\d+\.\d+/.test(config.version)) {
    warnings.push(`Version "${config.version}" doesn't follow semantic versioning (e.g., 1.0.0)`)
  }
  
  // Validate environments
  if (!config.environment || config.environment.length === 0) {
    errors.push('At least one environment is required')
  }
  
  // Validate feature config
  if (!config.feature_config) {
    errors.push('Feature configuration is required')
  }
  
  const isValid = errors.length === 0
  
  console.log('📋 Validation Results:')
  console.log(`   Valid: ${isValid}`)
  console.log(`   Warnings: ${warnings.length}`)
  console.log(`   Errors: ${errors.length}`)
  
  if (warnings.length > 0) {
    console.log('  Warnings:')
    warnings.forEach(warning => console.log(`   - ${warning}`))
  }
  
  if (errors.length > 0) {
    console.log(' Errors:')
    errors.forEach(error => console.log(`   - ${error}`))
  }
  
  if (isValid) {
    console.log('✅ Final configuration:')
    console.log(JSON.stringify(config, null, 2))
  }
  
  return {
    config,
    warnings,
    errors,
    isValid
  }
}

/**
 * Generate a unique agent UUID
 */
function generateAgentUuid(): string {
  const timestamp = Date.now()
  const random = Math.random().toString(36).substring(2, 15)
  return `agent-${timestamp}-${random}`
}

/**
 * Generate a default agent name
 */
function generateAgentName(): string {
  const timestamp = new Date().toISOString().split('T')[0]
  return `THB-Agent-${timestamp}`
}

/**
 * Sanitize environments array
 */
function sanitizeEnvironments(environments: string[] | undefined): string[] {
  if (!Array.isArray(environments) || environments.length === 0) {
    return ['production']
  }
  
  // Filter out empty strings and normalize
  const sanitized = environments
    .filter(env => env && typeof env === 'string' && env.trim().length > 0)
    .map(env => env.trim().toLowerCase())
  
  return sanitized.length > 0 ? sanitized : ['production']
}

/**
 * Get default feature configuration
 */
function getDefaultFeatureConfig() {
  return {
    version: '1.0.0',
    features: {
      scrape_logs: { enabled: false },
      scrape_nodelogs: { enabled: true, interval: 300 },
      scrape_metrics: { enabled: false },
      scrape_nodemetrics: { enabled: true, interval: 120 },
      scrape_dockerlogs: { enabled: false },
      scrape_dockermetrics: { enabled: false }
    },
    metadata: {
      created_at: new Date().toISOString(),
      source: 'config-validator'
    }
  }
}

/**
 * Create a complete example configuration
 */
export function createExampleConfig(overrides: Partial<AgentConfig> = {}): AgentConfig {
  return {
    agent_id: generateAgentUuid(),
    agent_name: generateAgentName(),
    hostname: 'localhost',
    ip_address: '127.0.0.1',
    client_uuid: 'example-client',
    auth_token: 'example-auth-token',
    download_token: 'example-download-token',
    serverUrl: 'https://testing-alerts.azurewebsites.net',
    environment: ['development', 'testing'],
    feature_config: getDefaultFeatureConfig(),
    version: '1.0.0',
    ...overrides
  }
}

/**
 * Quick configuration builder for common scenarios
 */
export class ConfigBuilder {
  private config: Partial<AgentConfig> = {}
  
  static create(): ConfigBuilder {
    return new ConfigBuilder()
  }
  
  withAgentId(id: string): ConfigBuilder {
    this.config.agent_id = id
    return this
  }
  
  withAgentName(name: string): ConfigBuilder {
    this.config.agent_name = name
    return this
  }
  
  withHostname(hostname: string): ConfigBuilder {
    this.config.hostname = hostname
    return this
  }
  
  withIpAddress(ip: string): ConfigBuilder {
    this.config.ip_address = ip
    return this
  }
  
  withClientUuid(uuid: string): ConfigBuilder {
    this.config.client_uuid = uuid
    return this
  }
  
  withServerUrl(url: string): ConfigBuilder {
    this.config.serverUrl = url
    return this
  }
  
  withEnvironment(...environments: string[]): ConfigBuilder {
    this.config.environment = environments
    return this
  }
  
  withAuthToken(token: string): ConfigBuilder {
    this.config.auth_token = token
    return this
  }
  
  withVersion(version: string): ConfigBuilder {
    this.config.version = version
    return this
  }
  
  development(): ConfigBuilder {
    this.config.environment = ['development']
    this.config.serverUrl = this.config.serverUrl || 'http://localhost:3000'
    return this
  }
  
  production(): ConfigBuilder {
    this.config.environment = ['production']
    return this
  }
  
  build(): AgentConfig {
    const validation = validateAndSanitizeConfig(this.config)
    
    if (!validation.isValid) {
      throw new Error(`Invalid configuration: ${validation.errors.join(', ')}`)
    }
    
    return validation.config
  }
}

/**
 * Debug helper to inspect current configuration
 */
export function debugConfig(config: Partial<AgentConfig>): void {
  console.log('🐛 DEBUG: Configuration Analysis')
  console.log('================================')
  
  console.log('Raw input:')
  console.log(JSON.stringify(config, null, 2))
  
  console.log('\nType analysis:')
  Object.entries(config).forEach(([key, value]) => {
    console.log(`  ${key}: ${typeof value} = ${Array.isArray(value) ? `[${value.join(', ')}]` : value}`)
  })
}