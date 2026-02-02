// models/agent.ts
export interface FeatureConfig {
  version?: string
  features?: {
    scrape_logs?: { enabled: boolean; interval?: number }
    scrape_nodelogs?: { enabled: boolean; interval?: number }
    scrape_metrics?: { enabled: boolean; interval?: number }
    scrape_nodemetrics?: { enabled: boolean; interval?: number }
    scrape_dockerlogs?: { enabled: boolean; interval?: number }
    scrape_dockermetrics?: { enabled: boolean; interval?: number }
    monitor_database?: { enabled: boolean; interval?: number }
    monitor_services?: { enabled: boolean; interval?: number }
  }
  metadata?: {
    created_at?: string
    source?: string
    build_system?: string
  }
}

export interface Agent {
  agent_id: string
  agent_name: string
  hostname: string
  ip_address: string
  port?: number
  status: "online" | "offline" | "maintenance" | "error"
  os?: string
  cpu?: string
  memory?: string
  disk?: string
  version?: string
  last_seen?: string
  uptime?: string
  description?: string
  tags?: string[]
  environment?: string[] | string
  client_uuid?: string
  client_name?: string
  client?: {
    id: string
    name: string
  }
  // Feature configuration
  feature_config?: FeatureConfig
  // Legacy feature flags (for backward compatibility)
  feature_scrape_nodelogs?: boolean
  feature_scrape_nodemetrics?: boolean
  feature_scrape_dockerlogs?: boolean
  feature_scrape_dockermetrics?: boolean
  feature_monitor_database?: boolean
  // Security fields
  auth_token?: string
  download_token?: string
  token_expires_at?: string
  // System info
  cpu_usage?: number
  memory_usage?: number
  disk_usage?: number
  network_usage?: number
  // Metadata
  parameters?: any
  created_at?: string
  updated_at?: string
}

export interface AgentConfig {
  agent_id: string
  agent_name: string
  hostname: string
  ip_address: string
  client_uuid: string
  auth_token: string
  download_token: string
  serverUrl: string
  feature_config: FeatureConfig
  environment: string[]
  version: string
  parameters?: any
  description?: string
}

export interface AgentCreateRequest {
  name: string
  hostname: string
  ip_address: string
  port?: number
  client_uuid: string
  description?: string
  environment?: string[]
  feature_config?: FeatureConfig
}

export interface AgentUpdateRequest {
  agent_name?: string
  hostname?: string
  ip_address?: string
  port?: number
  description?: string
  environment?: string[]
  feature_config?: FeatureConfig
  status?: Agent['status']
}

export interface AgentHeartbeat {
  agent_id: string
  timestamp: number
  status: Agent['status']
  system_info?: {
    cpu_usage?: number
    memory_usage?: number
    disk_usage?: number
    network_usage?: number
    uptime?: string
  }
  features?: string[]
  errors?: string[]
}

export interface AgentListResponse {
  success: boolean
  agents: Agent[]
  pagination?: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface AgentResponse {
  success: boolean
  agent: Agent
  message?: string
}

export interface AgentStatusCount {
  online: number
  offline: number
  maintenance: number
  error: number
  total: number
}