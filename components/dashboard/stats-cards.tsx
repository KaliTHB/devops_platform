"use client"

import { useEffect, useState, useCallback } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { 
  Server, 
  CheckCircle, 
  AlertTriangle, 
  Clock, 
  TrendingUp, 
  Briefcase, 
  RefreshCw 
} from "lucide-react"

interface Stat {
  title: string
  value: string
  change: string
  changeType: "positive" | "negative" | "neutral"
  icon: React.ComponentType<{ className?: string }>
}

interface StatsCardsProps {
  autoRefresh?: boolean
  refreshTrigger?: number
}

export function StatsCards({ 
  autoRefresh = false,
  refreshTrigger = 0 
}: StatsCardsProps) {
  const [stats, setStats] = useState<Stat[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null)

  const fetchStats = useCallback(async () => {
    try {
      console.log("[StatsCards] Fetching dashboard stats...")
      setLoading(true)
      setError(null)

      const response = await fetch("/api/dashboard/stats", {
        // Prevent caching for fresh data
        cache: 'no-cache',
        headers: {
          'Cache-Control': 'no-cache, must-revalidate',
          'Pragma': 'no-cache'
        }
      })
      
      if (!response.ok) {
        throw new Error(`Failed to fetch dashboard stats: ${response.status} ${response.statusText}`)
      }

      const data = await response.json()
      console.log("[StatsCards] Stats data received:", data)
      
      const newStats: Stat[] = [
        {
          title: "Online Agents",
          value: data.onlineAgents?.toString() || "0",
          change: `${data.totalAgents || 0} total agents`,
          changeType: (data.onlineAgents || 0) === (data.totalAgents || 0) ? "positive" : 
                     (data.onlineAgents || 0) > (data.totalAgents || 0) * 0.8 ? "neutral" : "negative",
          icon: Server,
        },
        {
          title: "Active Jobs",
          value: data.activeJobs?.toString() || "0",
          change: (data.activeJobs || 0) === 0 ? "No active jobs" : "Currently running",
          changeType: (data.activeJobs || 0) > 0 ? "positive" : "neutral",
          icon: Briefcase,
        },
        {
          title: "Success Rate",
          value: data.successRate || "0.0%",
          change: data.successRate === "0.0%" ? "No job data" : "Last 7 days",
          changeType: Number.parseFloat(data.successRate || "0") > 95 ? "positive" : 
                     Number.parseFloat(data.successRate || "0") > 80 ? "neutral" : "negative",
          icon: CheckCircle,
        },
        {
          title: "Failed Jobs",
          value: data.failedJobs?.toString() || "0",
          change: "Last 24 hours",
          changeType: (data.failedJobs || 0) === 0 ? "positive" : 
                     (data.failedJobs || 0) < 5 ? "neutral" : "negative",
          icon: AlertTriangle,
        },
        {
          title: "Avg Runtime",
          value: data.avgRuntime || "0m",
          change: data.avgRuntime === "0m" ? "No runtime data" : "Last 7 days",
          changeType: "neutral",
          icon: Clock,
        },
        {
          title: "Performance",
          value: data.performance || "0%",
          change: data.performance === "0%" ? "No performance data" : "Overall health",
          changeType: Number.parseFloat(data.performance || "0") > 90 ? "positive" : 
                     Number.parseFloat(data.performance || "0") > 70 ? "neutral" : "negative",
          icon: TrendingUp,
        },
      ]

      setStats(newStats)
      setLastRefresh(new Date())
      console.log("[StatsCards] Stats successfully updated")
    } catch (error) {
      console.error("[StatsCards] Error fetching stats:", error)
      setError(error instanceof Error ? error.message : "Failed to fetch stats")
      // Set default stats on error
      setStats([
        { title: "Online Agents", value: "0", change: "Unable to load", changeType: "neutral", icon: Server },
        { title: "Active Jobs", value: "0", change: "Unable to load", changeType: "neutral", icon: Briefcase },
        { title: "Success Rate", value: "0%", change: "Unable to load", changeType: "neutral", icon: CheckCircle },
        { title: "Failed Jobs", value: "0", change: "Unable to load", changeType: "neutral", icon: AlertTriangle },
        { title: "Avg Runtime", value: "0m", change: "Unable to load", changeType: "neutral", icon: Clock },
        { title: "Performance", value: "0%", change: "Unable to load", changeType: "neutral", icon: TrendingUp },
      ])
    } finally {
      setLoading(false)
    }
  }, [])

  // Initial fetch on component mount
  useEffect(() => {
    console.log("[StatsCards] Component mounted, fetching initial data...")
    fetchStats()
  }, [fetchStats])

  // Auto-refresh setup (only if enabled)
  useEffect(() => {
    if (!autoRefresh) return

    console.log("[StatsCards] Setting up auto-refresh...")
    const interval = setInterval(() => {
      console.log("[StatsCards] Auto-refreshing stats...")
      fetchStats()
    }, 1 * 60 * 1000) // 1 minute

    return () => {
      console.log("[StatsCards] Clearing auto-refresh interval")
      clearInterval(interval)
    }
  }, [autoRefresh, fetchStats])

  // Manual refresh trigger (when refresh button is clicked)
  useEffect(() => {
    if (refreshTrigger > 0) {
      console.log(`[StatsCards] Manual refresh triggered (${refreshTrigger})`)
      fetchStats()
    }
  }, [refreshTrigger, fetchStats])

  const getChangeColor = (changeType: "positive" | "negative" | "neutral") => {
    switch (changeType) {
      case "positive":
        return "text-green-600"
      case "negative":
        return "text-red-600"
      default:
        return "text-gray-600"
    }
  }

  if (error && stats.length === 0) {
    return (
      <Card className="border-red-200">
        <CardContent className="p-6">
          <div className="text-center">
            <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <p className="text-red-600 mb-4">Failed to load dashboard stats</p>
            <p className="text-sm text-gray-500 mb-4">{error}</p>
            <Button 
              onClick={fetchStats} 
              variant="outline" 
              disabled={loading}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Try Again
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
      {stats.map((stat, index) => {
        const Icon = stat.icon
        return (
          <Card key={index} className={error ? "border-orange-200 bg-orange-50" : ""}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                  <div className="flex items-baseline mt-1">
                    {loading ? (
                      <div className="h-6 bg-gray-200 rounded animate-pulse w-12"></div>
                    ) : (
                      <p className="text-2xl font-semibold text-gray-900">{stat.value}</p>
                    )}
                  </div>
                  <p className={`text-xs mt-1 ${getChangeColor(stat.changeType)}`}>
                    {stat.change}
                  </p>
                </div>
                <div className="ml-2">
                  <Icon className={`h-6 w-6 ${error ? 'text-orange-400' : 'text-gray-400'}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}