"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { 
  Activity, 
  Database, 
  Server, 
  Wifi, 
  RefreshCw, 
  AlertTriangle,
  CheckCircle,
  Clock,
  Cpu,
  HardDrive,
  MemoryStick
} from "lucide-react"

interface SystemMetrics {
  apiResponseTime: number
  databasePerformance: number
  serverLoad: number
  memoryUsage: number
  diskUsage: number
  cpuUsage: number
  uptime: number
  processCount: number
  activeConnections: number
  status: "healthy" | "warning" | "critical"
  timestamp: string
}

interface SystemHealthMonitorProps {
  autoRefresh?: boolean
  refreshTrigger?: number
}

const statusColors = {
  healthy: "bg-green-100 text-green-800",
  warning: "bg-yellow-100 text-yellow-800",
  critical: "bg-red-100 text-red-800",
}

const statusIcons = {
  healthy: CheckCircle,
  warning: AlertTriangle,
  critical: AlertTriangle,
}

export function SystemHealthMonitor({
  autoRefresh = false,
  refreshTrigger = 0
}: SystemHealthMonitorProps) {
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  const fetchSystemHealth = useCallback(async () => {
    try {
      setError(null)
      const response = await fetch("/api/system/health")
      if (!response.ok) throw new Error("Failed to fetch system health")

      const data = await response.json()
      setMetrics(data.current || data)
      setLastUpdated(new Date())
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch system health")
      // Set fallback metrics for display
      setMetrics({
        apiResponseTime: 0,
        databasePerformance: 0,
        serverLoad: 0,
        memoryUsage: 0,
        diskUsage: 0,
        cpuUsage: 0,
        uptime: 0,
        processCount: 0,
        activeConnections: 0,
        status: "critical",
        timestamp: new Date().toISOString(),
      })
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Initial fetch
  useEffect(() => {
    fetchSystemHealth()
  }, [fetchSystemHealth])

  // Auto-refresh setup (only if enabled)
  useEffect(() => {
    if (!autoRefresh) return

    const interval = setInterval(fetchSystemHealth, 300000) // 5 minutes
    return () => clearInterval(interval)
  }, [autoRefresh, fetchSystemHealth])

  // Manual refresh trigger
  useEffect(() => {
    if (refreshTrigger > 0) {
      setIsLoading(true)
      fetchSystemHealth()
    }
  }, [refreshTrigger, fetchSystemHealth])

  const handleRefresh = () => {
    setIsLoading(true)
    fetchSystemHealth()
  }

  const getMetricStatus = (metricName: string, value: number): "healthy" | "warning" | "critical" => {
    switch (metricName) {
      case "apiResponseTime":
        return value < 200 ? "healthy" : value < 1000 ? "warning" : "critical"
      case "databasePerformance":
        return value < 100 ? "healthy" : value < 500 ? "warning" : "critical"
      case "serverLoad":
      case "memoryUsage":
      case "diskUsage":
      case "cpuUsage":
        return value < 70 ? "healthy" : value < 90 ? "warning" : "critical"
      default:
        return "healthy"
    }
  }

  const formatUptime = (seconds: number) => {
    const days = Math.floor(seconds / 86400)
    const hours = Math.floor((seconds % 86400) / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    
    if (days > 0) return `${days}d ${hours}h`
    if (hours > 0) return `${hours}h ${minutes}m`
    return `${minutes}m`
  }

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  if (isLoading && !metrics) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              System Health Monitor
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                  <div className="h-8 bg-gray-200 rounded w-1/2 mb-2"></div>
                  <div className="h-2 bg-gray-200 rounded w-full"></div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  const StatusIcon = metrics ? statusIcons[metrics.status] : AlertTriangle

  return (
    <div className="space-y-6">
      {/* Overall System Status */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            System Health Monitor
          </CardTitle>
          <div className="flex items-center gap-2">
            {lastUpdated && (
              <span className="text-xs text-gray-500">
                Updated {lastUpdated.toLocaleTimeString()}
              </span>
            )}
            <Button onClick={handleRefresh} variant="outline" size="sm" disabled={isLoading}>
              <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {error ? (
            <div className="text-center py-8">
              <AlertTriangle className="h-12 w-12 text-red-400 mx-auto mb-4" />
              <p className="text-red-600 mb-4">Failed to load system health</p>
              <p className="text-sm text-gray-500 mb-4">{error}</p>
              <Button onClick={handleRefresh} variant="outline" size="sm">
                <RefreshCw className="h-4 w-4 mr-2" />
                Try Again
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-4">
              <StatusIcon 
                className={`h-8 w-8 ${
                  metrics?.status === 'healthy' ? 'text-green-500' : 
                  metrics?.status === 'warning' ? 'text-yellow-500' : 'text-red-500'
                }`} 
              />
              <div>
                <p className="text-lg font-semibold">
                  System Status: 
                  <Badge 
                    variant="secondary" 
                    className={`ml-2 ${metrics ? statusColors[metrics.status] : statusColors.critical}`}
                  >
                    {metrics?.status.toUpperCase() || 'CRITICAL'}
                  </Badge>
                </p>
                <p className="text-sm text-gray-600">
                  Last updated: {metrics?.timestamp ? new Date(metrics.timestamp).toLocaleString() : 'Never'}
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Detailed Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* API Response Time */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Wifi className="h-4 w-4" />
              API Response Time
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-2xl font-bold">
                  {metrics?.apiResponseTime || 0}ms
                </span>
                <Badge 
                  variant="secondary"
                  className={statusColors[getMetricStatus("apiResponseTime", metrics?.apiResponseTime || 0)]}
                >
                  {getMetricStatus("apiResponseTime", metrics?.apiResponseTime || 0).toUpperCase()}
                </Badge>
              </div>
              <div className="text-xs text-gray-500">
                Target: &lt; 200ms
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Database Performance */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Database className="h-4 w-4" />
              Database Performance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-2xl font-bold">
                  {metrics?.databasePerformance || 0}ms
                </span>
                <Badge 
                  variant="secondary"
                  className={statusColors[getMetricStatus("databasePerformance", metrics?.databasePerformance || 0)]}
                >
                  {getMetricStatus("databasePerformance", metrics?.databasePerformance || 0).toUpperCase()}
                </Badge>
              </div>
              <div className="text-xs text-gray-500">
                Query response time
              </div>
            </div>
          </CardContent>
        </Card>

        {/* CPU Usage */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Cpu className="h-4 w-4" />
              CPU Usage
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-2xl font-bold">
                  {metrics?.cpuUsage || 0}%
                </span>
                <Badge 
                  variant="secondary"
                  className={statusColors[getMetricStatus("cpuUsage", metrics?.cpuUsage || 0)]}
                >
                  {getMetricStatus("cpuUsage", metrics?.cpuUsage || 0).toUpperCase()}
                </Badge>
              </div>
              <Progress value={metrics?.cpuUsage || 0} className="h-2" />
            </div>
          </CardContent>
        </Card>

        {/* Memory Usage */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <MemoryStick className="h-4 w-4" />
              Memory Usage
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-2xl font-bold">
                  {metrics?.memoryUsage || 0}%
                </span>
                <Badge 
                  variant="secondary"
                  className={statusColors[getMetricStatus("memoryUsage", metrics?.memoryUsage || 0)]}
                >
                  {getMetricStatus("memoryUsage", metrics?.memoryUsage || 0).toUpperCase()}
                </Badge>
              </div>
              <Progress value={metrics?.memoryUsage || 0} className="h-2" />
            </div>
          </CardContent>
        </Card>

        {/* Disk Usage */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <HardDrive className="h-4 w-4" />
              Disk Usage
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-2xl font-bold">
                  {metrics?.diskUsage || 0}%
                </span>
                <Badge 
                  variant="secondary"
                  className={statusColors[getMetricStatus("diskUsage", metrics?.diskUsage || 0)]}
                >
                  {getMetricStatus("diskUsage", metrics?.diskUsage || 0).toUpperCase()}
                </Badge>
              </div>
              <Progress value={metrics?.diskUsage || 0} className="h-2" />
            </div>
          </CardContent>
        </Card>

        {/* System Uptime */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Clock className="h-4 w-4" />
              System Uptime
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="text-2xl font-bold">
                {formatUptime(metrics?.uptime || 0)}
              </div>
              <div className="text-xs text-gray-500">
                {metrics?.processCount || 0} active processes
              </div>
              <div className="text-xs text-gray-500">
                {metrics?.activeConnections || 0} connections
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}