"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Button } from "@/components/ui/button"
import { Cpu, HardDrive, MemoryStick, Network, RefreshCw, Activity, TrendingUp } from "lucide-react"
import { useState, useEffect } from "react"

interface AgentMetricsProps {
  agentId: string
}

interface MetricsData {
  current: {
    cpu: { current: number; avg: number; max: number; min: number }
    memory: { current: number; avg: number; max: number; min: number }
    disk: { current: number; avg: number; max: number; min: number }
    network: { in: number; out: number; total_in: number; total_out: number }
  }
  uptime_percentage: number
  data_points: number
  latest_update: string | null
}

interface ApiResponse {
  success: boolean
  agent: {
    id: string
    name: string
    client: string
  }
  timeframe: string
  metrics: MetricsData
}

export function AgentMetrics({ agentId }: AgentMetricsProps) {
  const [metrics, setMetrics] = useState<MetricsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [timeframe, setTimeframe] = useState<string>('24h')

  const fetchMetrics = async (selectedTimeframe: string = timeframe) => {
    try {
      setLoading(true)
      setError(null)
      
      console.log(` Fetching metrics for agent ${agentId}, timeframe: ${selectedTimeframe}`)
      
      const response = await fetch(`/api/agents/${agentId}/metrics?timeframe=${selectedTimeframe}&limit=100`)
      
      if (!response.ok) {
        throw new Error(`Failed to fetch metrics: ${response.status} ${response.statusText}`)
      }
      
      const data: ApiResponse = await response.json()
      
      if (!data.success) {
        throw new Error('API returned unsuccessful response')
      }
      
      console.log(' Metrics fetched successfully:', {
        dataPoints: data.metrics.data_points,
        cpu: data.metrics.current.cpu.current,
        memory: data.metrics.current.memory.current,
        uptime: data.metrics.uptime_percentage
      })
      
      setMetrics(data.metrics)
      setLastUpdated(new Date())
      
    } catch (err) {
      console.error(' Error fetching metrics:', err)
      setError(err instanceof Error ? err.message : 'Failed to load metrics')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchMetrics()
    
    // Auto-refresh every 60 seconds
    const interval = setInterval(() => {
      fetchMetrics()
    }, 60000)
    
    return () => clearInterval(interval)
  }, [agentId])

  const handleTimeframeChange = (newTimeframe: string) => {
    setTimeframe(newTimeframe)
    fetchMetrics(newTimeframe)
  }

  const formatNetworkValue = (bytes: number): string => {
    if (bytes === 0) return "0 B"
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const getProgressColor = (value: number): string => {
    if (value >= 90) return "bg-red-500"
    if (value >= 70) return "bg-yellow-500"
    return "bg-green-500"
  }

  if (loading && !metrics) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="h-4 w-24 bg-gray-200 rounded animate-pulse" />
              <div className="h-4 w-4 bg-gray-200 rounded animate-pulse" />
            </CardHeader>
            <CardContent>
              <div className="h-8 w-16 bg-gray-200 rounded animate-pulse mb-2" />
              <div className="h-2 w-full bg-gray-200 rounded animate-pulse mb-2" />
              <div className="h-3 w-32 bg-gray-200 rounded animate-pulse" />
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-red-600">Metrics Error</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-red-600 mb-4">{error}</p>
          <Button 
            onClick={() => fetchMetrics()} 
            disabled={loading}
            size="sm"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Retry
          </Button>
        </CardContent>
      </Card>
    )
  }

  if (!metrics) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-center text-gray-500">No metrics data available</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header with timeframe selector and refresh */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium">System Metrics</h3>
        <div className="flex items-center gap-2">
          <div className="flex rounded-md overflow-hidden border">
            {['1h', '6h', '24h', '7d'].map((tf) => (
              <Button
                key={tf}
                variant={timeframe === tf ? "default" : "ghost"}
                size="sm"
                onClick={() => handleTimeframeChange(tf)}
                className="rounded-none"
              >
                {tf}
              </Button>
            ))}
          </div>
          <Button
            onClick={() => fetchMetrics()}
            disabled={loading}
            size="sm"
            variant="outline"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      {/* Status Info */}
      {lastUpdated && (
        <div className="flex items-center gap-4 text-xs text-gray-500 bg-gray-50 px-3 py-2 rounded">
          <span className="flex items-center gap-1">
            <Activity className="h-3 w-3" />
            Uptime: {metrics.uptime_percentage.toFixed(1)}%
          </span>
          <span className="flex items-center gap-1">
            <TrendingUp className="h-3 w-3" />
            {metrics.data_points} data points
          </span>
          <span>Last updated: {lastUpdated.toLocaleTimeString()}</span>
        </div>
      )}

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* CPU Usage */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">CPU Usage</CardTitle>
            <Cpu className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{Math.round(metrics.current.cpu.current)}%</div>
            <Progress 
              value={metrics.current.cpu.current} 
              className="mt-2"
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
              <span>Avg: {Math.round(metrics.current.cpu.avg)}%</span>
              <span>Peak: {Math.round(metrics.current.cpu.max)}%</span>
            </div>
          </CardContent>
        </Card>

        {/* Memory Usage */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Memory Usage</CardTitle>
            <MemoryStick className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{Math.round(metrics.current.memory.current)}%</div>
            <Progress 
              value={metrics.current.memory.current} 
              className="mt-2"
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
              <span>Avg: {Math.round(metrics.current.memory.avg)}%</span>
              <span>Peak: {Math.round(metrics.current.memory.max)}%</span>
            </div>
          </CardContent>
        </Card>

        {/* Disk Usage */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Disk Usage</CardTitle>
            <HardDrive className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{Math.round(metrics.current.disk.current)}%</div>
            <Progress 
              value={metrics.current.disk.current} 
              className="mt-2"
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
              <span>Avg: {Math.round(metrics.current.disk.avg)}%</span>
              <span>Peak: {Math.round(metrics.current.disk.max)}%</span>
            </div>
          </CardContent>
        </Card>

        {/* Network Usage */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Network I/O</CardTitle>
            <Network className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-green-600">↓ In</span>
                <span className="font-medium">{formatNetworkValue(metrics.current.network.in)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-blue-600">↑ Out</span>
                <span className="font-medium">{formatNetworkValue(metrics.current.network.out)}</span>
              </div>
              <div className="flex justify-between text-xs text-muted-foreground pt-1 border-t">
                <span>Total In: {formatNetworkValue(metrics.current.network.total_in)}</span>
              </div>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Total Out: {formatNetworkValue(metrics.current.network.total_out)}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}