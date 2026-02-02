"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Activity, Database, Server, Wifi, RefreshCw } from "lucide-react"

interface SystemMetrics {
  apiResponseTime: number
  databasePerformance: number
  serverLoad: number
  memoryUsage: number
  uptime: number
  processCount: number
  status: "healthy" | "warning" | "critical"
  timestamp: string
}

const statusColors = {
  healthy: "bg-green-100 text-green-800",
  warning: "bg-yellow-100 text-yellow-800",
  critical: "bg-red-100 text-red-800",
}

export function SystemHealth() {
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchSystemHealth = async () => {
    try {
      setError(null)
      const response = await fetch("/api/system/health")
      if (!response.ok) throw new Error("Failed to fetch system health")

      const data = await response.json()
      setMetrics(data.current)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch system health")
      setMetrics({
        apiResponseTime: 0,
        databasePerformance: 0,
        serverLoad: 0,
        memoryUsage: 0,
        uptime: 0,
        processCount: 0,
        status: "critical",
        timestamp: new Date().toISOString(),
      })
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchSystemHealth()
    // Refresh every 5 minutes
    const interval = setInterval(fetchSystemHealth, 300000)
    return () => clearInterval(interval)
  }, [])

  const getMetricStatus = (metricName: string, value: number): "healthy" | "warning" | "critical" => {
    switch (metricName) {
      case "apiResponseTime":
        return value < 200 ? "healthy" : value < 1000 ? "warning" : "critical"
      case "databasePerformance":
        return value < 100 ? "healthy" : value < 500 ? "warning" : "critical"
      case "serverLoad":
        return value < 50 ? "healthy" : value < 80 ? "warning" : "critical"
      case "memoryUsage":
        return value < 70 ? "healthy" : value < 90 ? "warning" : "critical"
      default:
        return "healthy"
    }
  }

  const formatValue = (metricName: string, value: number): string => {
    switch (metricName) {
      case "apiResponseTime":
      case "databasePerformance":
        return `${value}ms`
      case "serverLoad":
      case "memoryUsage":
        return `${value}%`
      default:
        return value.toString()
    }
  }

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            System Health
          </CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center p-8">
          <RefreshCw className="h-6 w-6 animate-spin mr-2" />
          <span>Loading system health...</span>
        </CardContent>
      </Card>
    )
  }

  const healthMetrics = metrics
    ? [
        {
          name: "API Response Time",
          value: formatValue("apiResponseTime", metrics.apiResponseTime),
          status: getMetricStatus("apiResponseTime", metrics.apiResponseTime),
          progress: Math.min(metrics.apiResponseTime / 10, 100), // Scale for progress bar
          icon: Wifi,
        },
        {
          name: "Database Performance",
          value: formatValue("databasePerformance", metrics.databasePerformance),
          status: getMetricStatus("databasePerformance", metrics.databasePerformance),
          progress: Math.min(metrics.databasePerformance / 10, 100), // Scale for progress bar
          icon: Database,
        },
        {
          name: "Server Load",
          value: formatValue("serverLoad", metrics.serverLoad),
          status: getMetricStatus("serverLoad", metrics.serverLoad),
          progress: metrics.serverLoad,
          icon: Server,
        },
        {
          name: "Memory Usage",
          value: formatValue("memoryUsage", metrics.memoryUsage),
          status: getMetricStatus("memoryUsage", metrics.memoryUsage),
          progress: metrics.memoryUsage,
          icon: Activity,
        },
      ]
    : []

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5" />
          System Health
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && <div className="text-sm text-red-600 bg-red-50 p-2 rounded">{error}</div>}

        {healthMetrics.map((metric) => {
          const Icon = metric.icon
          return (
            <div key={metric.name} className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Icon className="h-4 w-4 text-gray-500" />
                  <span className="text-sm font-medium">{metric.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600">{metric.value}</span>
                  <Badge className={statusColors[metric.status]} variant="secondary">
                    {metric.status}
                  </Badge>
                </div>
              </div>
              <Progress value={metric.progress} className="h-2" />
            </div>
          )
        })}

        <div className="pt-4 border-t text-center">
          <p className="text-sm text-gray-600">
            System Status:{" "}
            <span
              className={`font-medium ${
                metrics?.status === "healthy"
                  ? "text-green-600"
                  : metrics?.status === "warning"
                    ? "text-yellow-600"
                    : "text-red-600"
              }`}
            >
              {metrics?.status === "healthy"
                ? "All Systems Operational"
                : metrics?.status === "warning"
                  ? "Some Issues Detected"
                  : "Critical Issues"}
            </span>
          </p>
          <p className="text-xs text-gray-500 mt-1">
            Last updated: {metrics ? new Date(metrics.timestamp).toLocaleTimeString() : "Never"}
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
