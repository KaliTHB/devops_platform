"use client"

import { useEffect, useState, useCallback } from "react"
import {
  AlertTriangle,
  Shield,
  Users,
  Lock,
  TrendingUp,
  Globe,
  Activity,
  Eye,
  CheckCircle,
  XCircle,
  Clock,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts"

interface SecurityMetrics {
  failed_logins_24h: number
  successful_logins_24h: number
  active_threats: number
  compliance_score: number
  recent_events: Array<{
    id: string
    action: string
    resource: string
    severity: string
    ip_address: string
    created_at: string
    log_type: string
  }>
  login_trends: Array<{
    time: string
    successful: number
    failed: number
  }>
  threat_trends: Array<{
    date: string
    threats: number
    severity: string
  }>
  event_distribution: Array<{
    type: string
    count: number
    color: string
  }>
  compliance_history: Array<{
    date: string
    score: number
  }>
  hourly_activity: Array<{
    hour: number
    activity: number
  }>
}

interface AgentStatusData {
  id: string
  agent_name: string
  agent_status: string
  heartbeat_status: string
  last_seen: string
  client_name: string
}

interface JobExecution {
  id: number
  job_name: string
  status: string
  started_at: string
  completed_at: string | null
  execution_time: number | null
  agent_name: string
}

interface CriticalEvent {
  source: string
  event_type: string
  severity: string
  ip_address: string
  created_at: string
  resource: string
}

interface SecurityDashboardProps {
  autoRefresh?: boolean
  refreshTrigger?: number
}

export function SecurityDashboard({ 
  autoRefresh = false, 
  refreshTrigger = 0 
}: SecurityDashboardProps) {
  const [metrics, setMetrics] = useState<SecurityMetrics | null>(null)
  const [agentStatus, setAgentStatus] = useState<AgentStatusData[]>([])
  const [recentJobs, setRecentJobs] = useState<JobExecution[]>([])
  const [criticalEvents, setCriticalEvents] = useState<CriticalEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      
      // Fetch security metrics
      const metricsResponse = await fetch("/api/security/metrics")
      if (!metricsResponse.ok) {
        throw new Error("Failed to fetch security metrics")
      }
      const metricsData = await metricsResponse.json()
      setMetrics(metricsData)

      // Fetch agent status data
      const agentResponse = await fetch("/api/agents/status")
      if (!agentResponse.ok) {
        throw new Error("Failed to fetch agent status")
      }
      const agentData = await agentResponse.json()
      setAgentStatus(agentData.agents || [])

      // Fetch recent job executions
      const jobsResponse = await fetch("/api/jobs/recent")
      if (!jobsResponse.ok) {
        throw new Error("Failed to fetch job executions")
      }
      const jobsData = await jobsResponse.json()
      setRecentJobs(jobsData.jobs || [])

      // Fetch critical events
      const eventsResponse = await fetch("/api/security/critical-events")
      if (!eventsResponse.ok) {
        throw new Error("Failed to fetch critical events")
      }
      const eventsData = await eventsResponse.json()
      setCriticalEvents(eventsData.events || [])

    } catch (err) {
      console.error("Error fetching dashboard data:", err)
      setError(err instanceof Error ? err.message : "Unknown error occurred")
    } finally {
      setLoading(false)
    }
  }, [])

  // Initial fetch
  useEffect(() => {
    fetchDashboardData()
  }, [fetchDashboardData])

  // Auto-refresh setup (only if enabled)
  useEffect(() => {
    if (!autoRefresh) return
    
    const interval = setInterval(fetchDashboardData, 30000) // 30 seconds
    return () => clearInterval(interval)
  }, [autoRefresh, fetchDashboardData])

  // Manual refresh trigger
  useEffect(() => {
    if (refreshTrigger > 0) {
      fetchDashboardData()
    }
  }, [refreshTrigger, fetchDashboardData])

  if (loading) {
    return <DashboardSkeleton />
  }

  if (error) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="p-6">
            <div className="text-center text-red-600">
              <AlertTriangle className="h-8 w-8 mx-auto mb-2" />
              <p className="text-lg font-semibold">Error Loading Security Dashboard</p>
              <p className="text-sm mt-1">{error}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  const securityMetrics = [
    {
      label: "Active Threats",
      value: metrics?.active_threats || 0,
      status: (metrics?.active_threats || 0) > 0 ? "critical" : "safe",
      icon: AlertTriangle,
      description: "Critical security events in the last hour"
    },
    {
      label: "Failed Logins (24h)",
      value: metrics?.failed_logins_24h || 0,
      status: (metrics?.failed_logins_24h || 0) > 10 ? "warning" : "safe",
      icon: Lock,
      description: "Failed authentication attempts"
    },
    {
      label: "Successful Logins (24h)",
      value: metrics?.successful_logins_24h || 0,
      status: "info",
      icon: Users,
      description: "Successful user authentications"
    },
    {
      label: "Compliance Score",
      value: `${metrics?.compliance_score || 100}%`,
      status: (metrics?.compliance_score || 100) >= 90 ? "safe" : 
             (metrics?.compliance_score || 100) >= 70 ? "warning" : "critical",
      icon: Shield,
      description: "Overall compliance rating"
    },
  ]

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'critical': return 'text-red-500'
      case 'warning': return 'text-yellow-500'
      case 'safe': return 'text-green-500'
      case 'info': return 'text-blue-500'
      default: return 'text-gray-500'
    }
  }

  const getStatusBg = (status: string) => {
    switch (status) {
      case 'critical': return 'bg-red-100'
      case 'warning': return 'bg-yellow-100'
      case 'safe': return 'bg-green-100'
      case 'info': return 'bg-blue-100'
      default: return 'bg-gray-100'
    }
  }

  return (
    <div className="space-y-6">
      {/* Security Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {securityMetrics.map((metric, index) => {
          const Icon = metric.icon
          return (
            <Card key={index}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{metric.label}</CardTitle>
                <Icon className={`h-4 w-4 ${getStatusColor(metric.status)}`} />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{metric.value}</div>
                <Badge
                  className={`mt-2 ${getStatusBg(metric.status)} ${getStatusColor(metric.status)}`}
                  variant="secondary"
                >
                  {metric.status.toUpperCase()}
                </Badge>
                <p className="text-xs text-gray-500 mt-1">{metric.description}</p>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* System Status Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Agent Status Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {agentStatus.length === 0 ? (
                <p className="text-sm text-gray-500">No agent data available</p>
              ) : (
                <>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Online Agents</span>
                    <Badge variant="secondary" className="bg-green-100 text-green-800">
                      {agentStatus.filter(a => a.agent_status === 'online').length}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Offline Agents</span>
                    <Badge variant="secondary" className="bg-red-100 text-red-800">
                      {agentStatus.filter(a => a.agent_status === 'offline').length}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Total Agents</span>
                    <Badge variant="secondary">
                      {agentStatus.length}
                    </Badge>
                  </div>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Recent Job Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentJobs.length === 0 ? (
                <p className="text-sm text-gray-500">No recent job activity</p>
              ) : (
                <>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Completed Jobs</span>
                    <Badge variant="secondary" className="bg-green-100 text-green-800">
                      {recentJobs.filter(j => j.status === 'completed').length}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Failed Jobs</span>
                    <Badge variant="secondary" className="bg-red-100 text-red-800">
                      {recentJobs.filter(j => j.status === 'failed').length}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Running Jobs</span>
                    <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                      {recentJobs.filter(j => j.status === 'running' || j.status === 'in_progress').length}
                    </Badge>
                  </div>
                </>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Critical Events */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5" />
            Critical Security Events
          </CardTitle>
        </CardHeader>
        <CardContent>
          {criticalEvents.length === 0 ? (
            <div className="text-center py-8">
              <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
              <p className="text-gray-600">No critical security events</p>
              <p className="text-sm text-gray-500">All systems are operating normally</p>
            </div>
          ) : (
            <div className="space-y-3">
              {criticalEvents.slice(0, 5).map((event, index) => (
                <div key={index} className="flex items-start gap-3 p-3 border rounded-lg">
                  <AlertTriangle className="h-4 w-4 text-red-500 flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-sm font-medium">{event.event_type}</p>
                      <Badge variant="destructive" className="text-xs">
                        {event.severity}
                      </Badge>
                    </div>
                    <p className="text-xs text-gray-600 mb-1">
                      Resource: {event.resource}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <span>{event.source}</span>
                      {event.ip_address && <span>• {event.ip_address}</span>}
                      <span>• {new Date(event.created_at).toLocaleTimeString()}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// Loading skeleton component
function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <div className="animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                <div className="h-8 bg-gray-200 rounded w-1/2 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-full"></div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}