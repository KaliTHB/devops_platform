"use client"

import { useEffect, useState, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Server,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Circle
} from "lucide-react"
import Link from "next/link"

interface Agent {
  id: string
  agent_name: string
  hostname?: string
  ip_address?: string
  status: string
  last_seen?: string
  client_name?: string
  heartbeat_interval?: number
}

interface AgentStatusGridProps {
  maxItems?: number
  autoRefresh?: boolean
  refreshInterval?: number
  refreshTrigger?: number
}

const statusColors = {
  online: { bg: "bg-green-100", text: "text-green-800", dot: "bg-green-500" },
  offline: { bg: "bg-gray-100", text: "text-gray-800", dot: "bg-gray-500" },
  error: { bg: "bg-red-100", text: "text-red-800", dot: "bg-red-500" },
  maintenance: { bg: "bg-yellow-100", text: "text-yellow-800", dot: "bg-yellow-500" },
}

export function AgentStatusGrid({ 
  maxItems = 12, 
  autoRefresh = false,
  refreshInterval = 30000,
  refreshTrigger = 0 
}: AgentStatusGridProps) {
  const [agents, setAgents] = useState<Agent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  const fetchAgents = useCallback(async () => {
    try {
      console.log("[AgentStatusGrid] Fetching agents...")
      setError(null)
      const response = await fetch(`/api/dashboard/agents?limit=${maxItems}`, {
        cache: 'no-cache',
        headers: {
          'Cache-Control': 'no-cache, must-revalidate',
          'Pragma': 'no-cache'
        }
      })
      
      if (!response.ok) {
        throw new Error(`Failed to fetch agents: ${response.status} ${response.statusText}`)
      }
      
      const data = await response.json()
      console.log("[AgentStatusGrid] Agents data received:", data)
      setAgents(data.agents || [])
      setLastUpdated(new Date())
    } catch (err) {
      console.error('[AgentStatusGrid] Error fetching agents:', err)
      setError(err instanceof Error ? err.message : 'Failed to fetch agents')
      setAgents([])
    } finally {
      setLoading(false)
    }
  }, [maxItems])

  // Initial fetch on component mount
  useEffect(() => {
    console.log("[AgentStatusGrid] Component mounted, fetching initial data...")
    fetchAgents()
  }, [fetchAgents])

  // Auto-refresh functionality (only if enabled)
  useEffect(() => {
    if (!autoRefresh) return
    
    console.log("[AgentStatusGrid] Setting up auto-refresh...")
    const interval = setInterval(() => {
      console.log("[AgentStatusGrid] Auto-refreshing agents...")
      fetchAgents()
    }, refreshInterval)
    return () => {
      console.log("[AgentStatusGrid] Clearing auto-refresh interval")
      clearInterval(interval)
    }
  }, [fetchAgents, autoRefresh, refreshInterval])

  // Manual refresh trigger
  useEffect(() => {
    if (refreshTrigger > 0) {
      console.log(`[AgentStatusGrid] Manual refresh triggered (${refreshTrigger})`)
      setLoading(true)
      fetchAgents()
    }
  }, [refreshTrigger, fetchAgents])

  const handleRefresh = () => {
    setLoading(true)
    fetchAgents()
  }

  const formatTimeAgo = (dateStr?: string) => {
    if (!dateStr) return 'Never'
    
    const date = new Date(dateStr)
    const now = new Date()
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / 60000)
    
    if (diffInMinutes < 1) return 'just now'
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`
    return `${Math.floor(diffInMinutes / 1440)}d ago`
  }

  const getStatusDisplay = (status: string) => {
    return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase()
  }

  const getStatusKey = (status: string): keyof typeof statusColors => {
    const statusLower = status.toLowerCase()
    if (statusLower === 'online') return 'online'
    if (statusLower === 'error') return 'error'
    if (statusLower === 'maintenance') return 'maintenance'
    return 'offline'
  }

  // Calculate agent stats
  const agentStats = {
    total: agents.length,
    online: agents.filter(a => a.status?.toLowerCase() === 'online').length,
    offline: agents.filter(a => a.status?.toLowerCase() === 'offline').length,
    error: agents.filter(a => a.status?.toLowerCase() === 'error').length,
    maintenance: agents.filter(a => a.status?.toLowerCase() === 'maintenance').length,
    recent: agents.filter(a => {
      if (!a.last_seen) return false
      const diffInMinutes = (Date.now() - new Date(a.last_seen).getTime()) / 60000
      return diffInMinutes <= 60 // Last hour
    }).length,
  }

  // Loading state
  if (loading && agents.length === 0) {
    return (
      <Card className="h-[450px] flex flex-col">
        <CardHeader className="flex-shrink-0">
          <CardTitle className="flex items-center gap-2">
            <Server className="h-5 w-5" />
            Agent Status
          </CardTitle>
        </CardHeader>
        <CardContent className="flex-1">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 h-full">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="p-3 border rounded-lg animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2 mb-2"></div>
                <div className="h-6 bg-gray-200 rounded w-16"></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="h-[450px] flex flex-col">
      <CardHeader className="flex-shrink-0">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Server className="h-5 w-5" />
            Agent Status ({agents.length})
          </CardTitle>
          <div className="flex items-center gap-2">
            {lastUpdated && (
              <span className="text-xs text-gray-500">
                {lastUpdated.toLocaleTimeString()}
              </span>
            )}
            <Button onClick={handleRefresh} variant="outline" size="sm" disabled={loading}>
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>
        
        {/* Quick Stats */}
        {agentStats.total > 0 && (
          <div className="flex items-center gap-4 text-xs text-gray-600 mt-2">
            <span className="flex items-center gap-1">
              <CheckCircle className="h-3 w-3 text-green-600" />
              {agentStats.online} online
            </span>
            {agentStats.offline > 0 && (
              <span className="flex items-center gap-1">
                <Circle className="h-3 w-3 text-gray-600" />
                {agentStats.offline} offline
              </span>
            )}
            {agentStats.error > 0 && (
              <span className="flex items-center gap-1">
                <XCircle className="h-3 w-3 text-red-600" />
                {agentStats.error} errors
              </span>
            )}
            {agentStats.maintenance > 0 && (
              <span className="flex items-center gap-1">
                <AlertTriangle className="h-3 w-3 text-yellow-600" />
                {agentStats.maintenance} maintenance
              </span>
            )}
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {agentStats.recent} recent
            </span>
          </div>
        )}
      </CardHeader>

      <CardContent className="flex-1 overflow-hidden">
        {error ? (
          <div className="flex flex-col items-center gap-4 py-8">
            <Server className="h-12 w-12 text-red-400" />
            <div className="text-center">
              <p className="font-medium text-red-600 mb-1">Error Loading Agents</p>
              <p className="text-sm text-gray-500 mb-4">{error}</p>
              <Button onClick={handleRefresh} variant="outline" size="sm">
                <RefreshCw className="h-4 w-4 mr-2" />
                Try Again
              </Button>
            </div>
          </div>
        ) : agents.length === 0 ? (
          <div className="flex flex-col items-center gap-4 py-8">
            <Server className="h-12 w-12 text-gray-400" />
            <div className="text-center">
              <p className="font-medium text-gray-900 mb-1">No Agents Found</p>
              <p className="text-sm text-gray-500 mb-4">
                No agents found. Agents will appear here once they are registered and begin reporting status.
              </p>
              <Button onClick={handleRefresh} variant="outline" size="sm">
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 overflow-y-auto">
            {agents.map((agent) => {
              const statusKey = getStatusKey(agent.status)
              const colors = statusColors[statusKey]
              
              return (
                <Link 
                  key={agent.id} 
                  href={`/agents/${agent.id}`}
                  className="block"
                >
                  <div className="p-3 border rounded-lg hover:bg-gray-50 transition-colors bg-white">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-medium text-gray-900 truncate">
                          {agent.agent_name}
                        </h4>
                        <p className="text-xs text-gray-500 truncate">
                          {agent.hostname || agent.ip_address || 'Unknown host'}
                        </p>
                      </div>
                      <div className={`w-2 h-2 rounded-full flex-shrink-0 mt-1 ${colors.dot}`} />
                    </div>
                    
                    <div className="space-y-1">
                      <Badge 
                        variant="secondary" 
                        className={`${colors.bg} ${colors.text} text-xs`}
                      >
                        {getStatusDisplay(agent.status)}
                      </Badge>
                      
                      {agent.client_name && (
                        <p className="text-xs text-gray-500 truncate">
                          {agent.client_name}
                        </p>
                      )}
                      
                      <div className="flex items-center gap-1 text-xs text-gray-500">
                        <Clock className="h-3 w-3" />
                        <span>Last updated: {formatTimeAgo(agent.last_seen)}</span>
                      </div>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}