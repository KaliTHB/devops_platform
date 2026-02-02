"use client"

import { useEffect, useState, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { 
  Activity, 
  ChevronLeft, 
  ChevronRight, 
  RefreshCw, 
  Filter,
  CheckCircle,
  XCircle,
  AlertTriangle,
  User,
  Server,
  Clock
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface ActivityLog {
  id: string
  action: string
  resource: string
  details: string
  severity: "info" | "warning" | "error" | "success"
  source: string
  ip_address?: string
  created_at: string
  type: "job_execution" | "user_activity" | "agent_activity" | "system_activity"
}

interface ActivityFeedProps {
  maxItems?: number
  autoRefresh?: boolean
  refreshInterval?: number
  showFilters?: boolean
  showSecurityInfo?: boolean
  refreshTrigger?: number
}

const severityConfig = {
  success: { icon: CheckCircle, color: "bg-green-100 text-green-800", dot: "bg-green-500" },
  info: { icon: Activity, color: "bg-blue-100 text-blue-800", dot: "bg-blue-500" },
  warning: { icon: AlertTriangle, color: "bg-yellow-100 text-yellow-800", dot: "bg-yellow-500" },
  error: { icon: XCircle, color: "bg-red-100 text-red-800", dot: "bg-red-500" },
}

const typeConfig = {
  job_execution: { icon: Activity, label: "Job" },
  user_activity: { icon: User, label: "User" },
  agent_activity: { icon: Server, label: "Agent" },
  system_activity: { icon: Clock, label: "System" },
}

export function ActivityFeed({ 
  maxItems = 10, 
  autoRefresh = false, // Changed default to false
  refreshInterval = 30000, 
  showFilters = true,
  showSecurityInfo = false,
  refreshTrigger = 0
}: ActivityFeedProps) {
  const [activities, setActivities] = useState<ActivityLog[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [timeFilter, setTimeFilter] = useState<string>("all")
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  
  const itemsPerPage = 6

  const fetchActivities = useCallback(async () => {
    try {
      setError(null)
      const params = new URLSearchParams({
        limit: maxItems.toString(),
        time_filter: timeFilter,
        ...(showSecurityInfo && { include_security: 'true' })
      })

      const response = await fetch(`/api/activity?${params}`)
      if (!response.ok) {
        throw new Error("Failed to fetch activities")
      }

      const data = await response.json()
      
      // Map and process activities
      const processedActivities = (data.logs || []).map((log: any) => ({
        id: log.id || Math.random().toString(),
        action: log.action || "Unknown action",
        resource: log.resource || "Unknown resource",
        details: log.details || log.description || "No details available",
        severity: log.severity || "info",
        source: log.source || "System",
        ip_address: log.ip_address,
        created_at: log.created_at || new Date().toISOString(),
        type: mapActivityType(log.log_type || log.action || "system")
      }))

      setActivities(processedActivities)
      setLastUpdated(new Date())
    } catch (err) {
      console.error("Error fetching activities:", err)
      setError(err instanceof Error ? err.message : "Failed to fetch activities")
      setActivities([])
    } finally {
      setLoading(false)
    }
  }, [timeFilter, maxItems, showSecurityInfo])

  const mapActivityType = (type: string): ActivityLog["type"] => {
    if (type.includes("job")) return "job_execution"
    if (type.includes("user")) return "user_activity"  
    if (type.includes("agent")) return "agent_activity"
    return "system_activity"
  }

  // Initial fetch
  useEffect(() => {
    fetchActivities()
  }, [fetchActivities])

  // Auto-refresh functionality (only if enabled)
  useEffect(() => {
    if (!autoRefresh) return
    
    const interval = setInterval(fetchActivities, refreshInterval)
    return () => clearInterval(interval)
  }, [autoRefresh, refreshInterval, fetchActivities])

  // Manual refresh trigger
  useEffect(() => {
    if (refreshTrigger > 0) {
      setLoading(true)
      fetchActivities()
    }
  }, [refreshTrigger, fetchActivities])

  const totalPages = Math.ceil(activities.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const paginatedActivities = activities.slice(startIndex, endIndex)

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
  }

  const handleRefresh = () => {
    setLoading(true)
    fetchActivities()
  }

  const formatTimeAgo = (dateStr: string) => {
    const date = new Date(dateStr)
    const now = new Date()
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / 60000)
    
    if (diffInMinutes < 1) return 'just now'
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`
    return `${Math.floor(diffInMinutes / 1440)}d ago`
  }

  if (loading && activities.length === 0) {
    return (
      <Card className="h-[450px] flex flex-col">
        <CardHeader className="flex-shrink-0">
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Activity Feed
          </CardTitle>
        </CardHeader>
        <CardContent className="flex-1">
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-start gap-3 p-2 animate-pulse">
                <div className="w-2 h-2 bg-gray-200 rounded-full mt-2 flex-shrink-0"></div>
                <div className="flex-1">
                  <div className="h-4 bg-gray-200 rounded w-3/4 mb-1"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                </div>
                <div className="h-6 bg-gray-200 rounded w-16 flex-shrink-0"></div>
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
            <Activity className="h-5 w-5" />
            Activity Feed ({activities.length})
          </CardTitle>
          
          <div className="flex items-center gap-2">
            {showFilters && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Filter className="h-4 w-4 mr-2" />
                    {timeFilter === "all" ? "All" : timeFilter}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onClick={() => setTimeFilter("all")}>
                    All Time
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setTimeFilter("1h")}>
                    Last Hour
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setTimeFilter("24h")}>
                    Last 24 Hours
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setTimeFilter("7d")}>
                    Last 7 Days
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            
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
      </CardHeader>

      <CardContent className="flex-1 overflow-hidden flex flex-col">
        {error ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <XCircle className="h-8 w-8 text-red-400 mx-auto mb-2" />
              <p className="text-red-600 mb-2">Failed to load activities</p>
              <p className="text-sm text-gray-500 mb-4">{error}</p>
              <Button onClick={handleRefresh} variant="outline" size="sm">
                <RefreshCw className="h-4 w-4 mr-2" />
                Try Again
              </Button>
            </div>
          </div>
        ) : activities.length === 0 ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <Activity className="h-8 w-8 text-gray-400 mx-auto mb-2" />
              <p className="text-gray-500">No recent activities</p>
              <p className="text-xs text-gray-400 mt-1">Activities will appear here as they occur</p>
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto space-y-2">
            {paginatedActivities.map((activity) => {
              const severityInfo = severityConfig[activity.severity]
              const typeInfo = typeConfig[activity.type]
              const SeverityIcon = severityInfo.icon
              const TypeIcon = typeInfo.icon

              return (
                <div key={activity.id} className="flex items-start gap-3 p-2 hover:bg-gray-50 rounded-md transition-colors">
                  <div className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${severityInfo.dot}`} />
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <TypeIcon className="h-3 w-3 text-gray-400 flex-shrink-0" />
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {activity.action}
                      </p>
                      <Badge 
                        variant="secondary" 
                        className={`${severityInfo.color} text-xs flex-shrink-0`}
                      >
                        {activity.severity}
                      </Badge>
                    </div>
                    
                    <p className="text-xs text-gray-600 truncate mb-1">
                      {activity.resource}: {activity.details}
                    </p>
                    
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <span>{activity.source}</span>
                      {showSecurityInfo && activity.ip_address && (
                        <span>• {activity.ip_address}</span>
                      )}
                      <span>• {formatTimeAgo(activity.created_at)}</span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Pagination */}
        {activities.length > 0 && (
          <div className="flex-shrink-0 border-t pt-3 mt-3">
            {totalPages > 1 && (
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-500">
                  Page {currentPage} of {totalPages}
                </span>
                <div className="flex gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="h-7 w-7 p-0"
                  >
                    <ChevronLeft className="h-3 w-3" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="h-7 w-7 p-0"
                  >
                    <ChevronRight className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>

      {/* Footer */}
      {lastUpdated && !showFilters && (
        <div className="px-4 py-2 border-t bg-gray-50 text-xs text-gray-500 flex items-center justify-between">
          <span>Last updated: {lastUpdated.toLocaleTimeString()}</span>
        </div>
      )}
    </Card>
  )
}