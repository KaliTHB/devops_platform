"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { RefreshCw, Activity, Database, HardDrive, Zap, AlertTriangle, CheckCircle, Clock } from "lucide-react"

interface SystemHealth {
  status: "healthy" | "degraded" | "unhealthy"
  checks: HealthCheck[]
  timestamp: string
}

interface HealthCheck {
  name: string
  status: "pass" | "fail" | "warn"
  message?: string
  duration?: number
}

export function SystemMonitoring() {
  const [health, setHealth] = useState<SystemHealth | null>(null)
  const [loading, setLoading] = useState(false)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  const fetchHealth = async () => {
    setLoading(true)
    try {
      const response = await fetch("/api/health")
      const data = await response.json()
      setHealth(data)
      setLastUpdated(new Date())
    } catch (error) {
      console.error("Failed to fetch health status:", error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchHealth()
    const interval = setInterval(fetchHealth, 30000) // Update every 30 seconds
    return () => clearInterval(interval)
  }, [])

  const getStatusColor = (status: string) => {
    switch (status) {
      case "healthy":
      case "pass":
        return "bg-green-100 text-green-800"
      case "degraded":
      case "warn":
        return "bg-yellow-100 text-yellow-800"
      case "unhealthy":
      case "fail":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "healthy":
      case "pass":
        return CheckCircle
      case "degraded":
      case "warn":
        return AlertTriangle
      case "unhealthy":
      case "fail":
        return AlertTriangle
      default:
        return Clock
    }
  }

  const getCheckIcon = (name: string) => {
    switch (name) {
      case "database":
        return Database
      case "memory":
        return Activity
      case "disk_space":
        return HardDrive
      case "api_response":
        return Zap
      default:
        return Activity
    }
  }

  if (!health) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-center py-8">
            <RefreshCw className="h-8 w-8 animate-spin text-gray-400" />
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Overall System Status */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              System Health
            </CardTitle>
            <div className="flex items-center gap-2">
              <Badge className={getStatusColor(health.status)}>{health.status.toUpperCase()}</Badge>
              <Button onClick={fetchHealth} disabled={loading} size="sm" variant="outline">
                <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
                Refresh
              </Button>
            </div>
          </div>
          {lastUpdated && <p className="text-sm text-gray-500">Last updated: {lastUpdated.toLocaleTimeString()}</p>}
        </CardHeader>
      </Card>

      {/* Individual Health Checks */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {health.checks.map((check) => {
          const StatusIcon = getStatusIcon(check.status)
          const CheckIcon = getCheckIcon(check.name)

          return (
            <Card key={check.name}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <CheckIcon className="h-5 w-5" />
                    {check.name.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())}
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <StatusIcon
                      className={`h-4 w-4 ${
                        check.status === "pass"
                          ? "text-green-600"
                          : check.status === "warn"
                            ? "text-yellow-600"
                            : "text-red-600"
                      }`}
                    />
                    <Badge className={getStatusColor(check.status)}>{check.status.toUpperCase()}</Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {check.message && <p className="text-sm text-gray-600 mb-2">{check.message}</p>}
                {check.duration && (
                  <div className="flex items-center gap-2 text-xs text-gray-500">
                    <Clock className="h-3 w-3" />
                    Response time: {check.duration.toFixed(2)}ms
                  </div>
                )}

                {/* Visual indicator for response time */}
                {check.duration && (
                  <div className="mt-3">
                    <div className="flex justify-between text-xs text-gray-500 mb-1">
                      <span>Response Time</span>
                      <span>{check.duration.toFixed(2)}ms</span>
                    </div>
                    <Progress value={Math.min((check.duration / 1000) * 100, 100)} className="h-2" />
                  </div>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
