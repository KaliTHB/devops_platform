// Performance Configuration for Data Loading
export const PERFORMANCE_CONFIG = {
  // Pagination settings
  PAGINATION: {
    DEFAULT_PAGE_SIZE: 10,
    MAX_PAGE_SIZE: 50,
    LARGE_DATASET_THRESHOLD: 100,
  },

  // Data loading settings
  DATA_LOADING: {
    DEBOUNCE_DELAY: 300, // ms
    STALE_TIME: 30000,   // 30 seconds
    CACHE_TIME: 300000,  // 5 minutes
  },

  // Response size limits
  RESPONSE_LIMITS: {
    MAX_RESPONSE_SIZE: 128000, // 128KB (Next.js warning threshold)
    MAX_AGENTS_PER_REQUEST: 50,
    MAX_HEARTBEAT_RECORDS: 100,
  },

  // UI optimization
  UI: {
    VIRTUAL_SCROLLING_THRESHOLD: 100,
    ENVIRONMENT_DISPLAY_LIMIT: 3,
    FEATURES_DISPLAY_LIMIT: 2,
  }
}

// Utility functions for performance optimization
export const performanceUtils = {
  // Calculate optimal page size based on data size
  calculateOptimalPageSize: (estimatedItemSize: number): number => {
    const targetSize = PERFORMANCE_CONFIG.RESPONSE_LIMITS.MAX_RESPONSE_SIZE * 0.8 // Use 80% of limit
    const optimalSize = Math.floor(targetSize / estimatedItemSize)
    return Math.min(optimalSize, PERFORMANCE_CONFIG.PAGINATION.MAX_PAGE_SIZE)
  },

  // Optimize agent data for list display
  optimizeAgentForList: (agent: any) => ({
    id: agent.id,
    agent_id: agent.agent_id,
    agent_name: agent.agent_name,
    hostname: agent.hostname,
    ip_address: agent.ip_address,
    port: agent.port,
    status: agent.status,
    heartbeat_status: agent.heartbeat_status,
    client_name: agent.client_name,
    environments: Array.isArray(agent.environments) 
      ? agent.environments.slice(0, PERFORMANCE_CONFIG.UI.ENVIRONMENT_DISPLAY_LIMIT)
      : [],
    features_count: [
      agent.feature_scrape_logs,
      agent.feature_scrape_dockerlogs,
      agent.feature_scrape_metrics,
      agent.feature_scrape_dockermetrics
    ].filter(Boolean).length,
    last_seen: agent.last_seen,
    created_at: agent.created_at
  }),

  // Check if response size is within limits
  checkResponseSize: (data: any): { isWithinLimit: boolean; size: number } => {
    const jsonString = JSON.stringify(data)
    const size = new Blob([jsonString]).size
    return {
      isWithinLimit: size <= PERFORMANCE_CONFIG.RESPONSE_LIMITS.MAX_RESPONSE_SIZE,
      size
    }
  },

  // Format data size for display
  formatDataSize: (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }
}

// Development-only performance monitoring
export const performanceMonitor = {
  logResponseSize: (endpoint: string, data: any) => {
    if (process.env.NODE_ENV === 'development') {
      const { size, isWithinLimit } = performanceUtils.checkResponseSize(data)
      console.log(`📊 API Response Size - ${endpoint}:`, {
        size: performanceUtils.formatDataSize(size),
        withinLimit: isWithinLimit,
        threshold: performanceUtils.formatDataSize(PERFORMANCE_CONFIG.RESPONSE_LIMITS.MAX_RESPONSE_SIZE)
      })
      
      if (!isWithinLimit) {
        console.warn(`  Response size exceeds threshold for ${endpoint}`)
      }
    }
  },

  measureRenderTime: (componentName: string) => {
    if (process.env.NODE_ENV === 'development') {
      const startTime = performance.now()
      return () => {
        const endTime = performance.now()
        console.log(`🎨 Render Time - ${componentName}: ${(endTime - startTime).toFixed(2)}ms`)
      }
    }
    return () => {} // No-op in production
  }
}