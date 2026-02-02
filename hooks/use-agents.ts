import { useState, useEffect, useCallback, useRef } from 'react'

// Performance configuration
const PERFORMANCE_CONFIG = {
  DATA_LOADING: {
    CACHE_TIME: 5 * 60 * 1000, // 5 minutes
    STALE_TIME: 2 * 60 * 1000, // 2 minutes  
    MAX_CACHE_SIZE: 50,
    DEBOUNCE_DELAY: 300
  }
}

export interface Agent {
  id: string
  agent_id: string
  agent_name: string
  name: string
  description?: string
  hostname: string
  ip_address?: string
  status: string
  version?: string
  os?: string
  cpu?: string
  memory?: string
  disk?: string
  environment?: string
  client_uuid?: string
  parameters?: any
  last_seen?: string
  created_at: string
  updated_at: string
  client?: {
    uuid: string
    name: string
  }
}

export interface AgentsPagination {
  page: number
  limit: number
  total: number
  pages: number
  hasNext: boolean
  hasPrev: boolean
}

export interface AgentsMeta {
  totalAgents: number
  onlineAgents: number
  offlineAgents: number
  warningAgents?: number
  errorAgents?: number
  maintenanceAgents?: number
}

export interface AgentsResponse {
  success: boolean
  agents: Agent[]
  count: number
  pagination: AgentsPagination
  meta: AgentsMeta
}

export interface UseAgentsOptions {
  page?: number
  limit?: number
  search?: string
  status?: string
  clientId?: string
  includeHeartbeat?: boolean
  autoRefresh?: boolean
  refreshInterval?: number
}

export interface UseAgentsReturn {
  data: AgentsResponse | null
  agents: Agent[]
  loading: boolean
  error: string | null
  refetch: () => Promise<void>
  isRefetching: boolean
}

// In-memory cache with TTL
interface CacheEntry {
  data: AgentsResponse
  timestamp: number
}

const cache = new Map<string, CacheEntry>()

// Cache utilities
const createCacheKey = (options: UseAgentsOptions): string => {
  const { page = 1, limit = 10, search = '', status = '', clientId = '', includeHeartbeat = false } = options
  return `agents:${page}:${limit}:${search}:${status}:${clientId}:${includeHeartbeat}`
}

const getCachedData = (key: string): AgentsResponse | null => {
  const entry = cache.get(key)
  if (!entry) return null
  
  const isStale = Date.now() - entry.timestamp > PERFORMANCE_CONFIG.DATA_LOADING.STALE_TIME
  if (isStale) {
    cache.delete(key)
    return null
  }
  
  return entry.data
}

const setCachedData = (key: string, data: AgentsResponse): void => {
  // Prevent cache from growing too large
  if (cache.size >= PERFORMANCE_CONFIG.DATA_LOADING.MAX_CACHE_SIZE) {
    const oldestKey = cache.keys().next().value
    if (oldestKey) cache.delete(oldestKey)
  }
  
  cache.set(key, {
    data,
    timestamp: Date.now()
  })
}

export function useAgents(options: UseAgentsOptions = {}): UseAgentsReturn {
  const {
    page = 1,
    limit = 10,
    search = '',
    status = '',
    clientId = '',
    includeHeartbeat = false,
    autoRefresh = false,
    refreshInterval = 30000 // 30 seconds
  } = options

  const [data, setData] = useState<AgentsResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isRefetching, setIsRefetching] = useState(false)
  
  const abortControllerRef = useRef<AbortController | null>(null)
  const refreshIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const cacheRef = useRef(cache)

  const fetchAgents = useCallback(async (skipCache = false) => {
    const cacheKey = createCacheKey({ page, limit, search, status, clientId, includeHeartbeat })
    
    // Check cache first (unless skipCache is true)
    if (!skipCache) {
      const cachedData = getCachedData(cacheKey)
      if (cachedData) {
        setData(cachedData)
        setLoading(false)
        setError(null)
        return
      }
    }

    // Cancel previous request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }

    abortControllerRef.current = new AbortController()
    
    try {
      if (!skipCache) {
        setLoading(true)
      } else {
        setIsRefetching(true)
      }
      setError(null)

      // Build query parameters
      const params = new URLSearchParams()
      if (page) params.append('page', page.toString())
      if (limit) params.append('limit', limit.toString())
      if (search?.trim()) params.append('search', search.trim())
      if (status?.trim()) params.append('status', status.trim())
      if (clientId?.trim()) params.append('client_id', clientId.trim())
      if (includeHeartbeat) params.append('include_heartbeat', 'true')

      const url = `/api/agents?${params.toString()}`
      
      const response = await fetch(url, {
        signal: abortControllerRef.current.signal,
        headers: {
          'Cache-Control': 'no-cache',
        }
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }))
        throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`)
      }

      const result: AgentsResponse = await response.json()
      
      // Ensure the response has the expected structure
      const processedResult: AgentsResponse = {
        success: result.success ?? true,
        agents: result.agents || [],
        count: result.count ?? result.agents?.length ?? 0,
        pagination: result.pagination || {
          page: page,
          limit: limit,
          total: result.agents?.length || 0,
          pages: Math.ceil((result.agents?.length || 0) / limit),
          hasNext: false,
          hasPrev: false
        },
        meta: result.meta || {
          totalAgents: 0,
          onlineAgents: 0,
          offlineAgents: 0,
          warningAgents: 0,
          errorAgents: 0,
          maintenanceAgents: 0
        }
      }

      setData(processedResult)
      setCachedData(cacheKey, processedResult)
      
    } catch (err: any) {
      if (err.name === 'AbortError') {
        return // Request was aborted, don't update state
      }
      
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch agents'
      setError(errorMessage)
      console.error('Failed to fetch agents:', err)
    } finally {
      setLoading(false)
      setIsRefetching(false)
    }
  }, [page, limit, search, status, clientId, includeHeartbeat])

  // Refetch function for manual refresh
  const refetch = useCallback(async () => {
    await fetchAgents(true)
  }, [fetchAgents])

  // Set up auto-refresh
  useEffect(() => {
    if (autoRefresh) {
      refreshIntervalRef.current = setInterval(() => {
        fetchAgents(true)
      }, refreshInterval)

      return () => {
        if (refreshIntervalRef.current) {
          clearInterval(refreshIntervalRef.current)
        }
      }
    }
  }, [autoRefresh, refreshInterval, fetchAgents])

  // Fetch data when dependencies change
  useEffect(() => {
    fetchAgents()
  }, [fetchAgents])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current)
      }
      // Clean up old cache entries
      const now = Date.now()
      for (const [key, value] of cacheRef.current.entries()) {
        if (now - value.timestamp > PERFORMANCE_CONFIG.DATA_LOADING.CACHE_TIME) {
          cacheRef.current.delete(key)
        }
      }
    }
  }, [])

  return {
    data,
    agents: data?.agents || [],
    loading,
    error,
    refetch,
    isRefetching
  }
}

// Specialized hooks for specific use cases
export function useAgentsList(options: Omit<UseAgentsOptions, 'includeHeartbeat'> = {}) {
  return useAgents({ ...options, includeHeartbeat: false })
}

export function useAgentsWithHeartbeat(options: Omit<UseAgentsOptions, 'includeHeartbeat'> = {}) {
  return useAgents({ ...options, includeHeartbeat: true })
}

export function useAgentsStats() {
  const { data, loading, error, refetch } = useAgents({ 
    page: 1, 
    limit: 1, 
    includeHeartbeat: false 
  })

  return {
    stats: data?.meta || { 
      totalAgents: 0, 
      onlineAgents: 0, 
      offlineAgents: 0,
      warningAgents: 0,
      errorAgents: 0,
      maintenanceAgents: 0
    },
    loading,
    error,
    refetch
  }
}