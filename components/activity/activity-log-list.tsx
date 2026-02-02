"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Pagination } from "@/components/ui/pagination"
import {
  Briefcase,
  User,
  Server,
  Settings,
  CheckCircle,
  XCircle,
  Clock,
  Play,
  FileText,
  Activity,
  AlertTriangle,
  Calendar,
  MapPin,
  Globe,
} from "lucide-react"

interface ActivityLog {
  id: string
  type: "job_execution" | "job_creation" | "user_activity" | "agent_activity" | "system_activity"
  action: string
  description?: string
  user_email?: string
  agent_name?: string
  job_name?: string
  status: "success" | "error" | "running" | "info"
  created_at: string
  duration?: string
  metadata?: any
  ip_address?: string
  location_full?: string
  location_country?: string
  location_state?: string
  user_agent?: string
}

interface ActivityLogListProps {
  showSecurityInfo?: boolean
}

const activityIcons = {
  job_execution: Briefcase,
  job_creation: FileText,
  user_activity: User,
  agent_activity: Server,
  system_activity: Settings,
}

const statusIcons = {
  success: CheckCircle,
  error: XCircle,
  running: Play,
  info: Activity,
}

const statusColors = {
  success: "bg-green-100 text-green-800",
  error: "bg-red-100 text-red-800",
  running: "bg-blue-100 text-blue-800",
  info: "bg-gray-100 text-gray-800",
}

export function ActivityLogList({ showSecurityInfo = false }: ActivityLogListProps) {
  const [activities, setActivities] = useState<ActivityLog[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [timeFilter, setTimeFilter] = useState<string>("all")
  const itemsPerPage = 8

  const fetchActivities = async () => {
    try {
      setLoading(true)
      setError(null)

      const params = new URLSearchParams()
      if (timeFilter !== "all") {
        params.append("timeFilter", timeFilter)
      }

      const response = await fetch(`/api/activity?${params}`)
      if (!response.ok) {
        throw new Error(`Failed to fetch activities: ${response.statusText}`)
      }

      const data = await response.json()
      setActivities(data.activities || [])
    } catch (error) {
      console.error("Failed to fetch activities:", error)
      setError(error instanceof Error ? error.message : "Failed to fetch activities")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchActivities()
  }, [timeFilter])

  const totalPages = Math.ceil(activities.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const paginatedActivities = activities.slice(startIndex, endIndex)

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
  }

  const activityStats = {
    total: activities.length,
    success: activities.filter((a) => a.status === "success").length,
    error: activities.filter((a) => a.status === "error").length,
    running: activities.filter((a) => a.status === "running").length,
    todayCount: activities.filter((a) => {
      const today = new Date().toDateString()
      return new Date(a.created_at).toDateString() === today
    }).length,
    recentTypes: activities.slice(0, 10).reduce(
      (acc, activity) => {
        acc[activity.type] = (acc[activity.type] || 0) + 1
        return acc
      },
      {} as Record<string, number>,
    ),
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <div className="flex items-center gap-2 text-gray-600">
            <Activity className="h-5 w-5 animate-pulse" />
            Loading activity logs...
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <div className="text-red-600 mb-4">{error}</div>
          <Button onClick={fetchActivities} variant="outline">
            Try Again
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-gray-600">Total Activities</p>
                <p className="text-xl font-bold text-gray-900">{activityStats.total}</p>
              </div>
              <Activity className="h-6 w-6 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-gray-600">Success Rate</p>
                <p className="text-xl font-bold text-green-600">
                  {activityStats.total > 0 ? Math.round((activityStats.success / activityStats.total) * 100) : 0}%
                </p>
              </div>
              <CheckCircle className="h-6 w-6 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-gray-600">Errors</p>
                <p className="text-xl font-bold text-red-600">{activityStats.error}</p>
              </div>
              <AlertTriangle className="h-6 w-6 text-red-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-gray-600">Today</p>
                <p className="text-xl font-bold text-blue-600">{activityStats.todayCount}</p>
              </div>
              <Calendar className="h-6 w-6 text-blue-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Activity className="h-4 w-4" />
                  Activity Log ({activities.length} entries)
                </CardTitle>
                <select
                  value={timeFilter}
                  onChange={(e) => setTimeFilter(e.target.value)}
                  className="px-2 py-1 border border-gray-300 rounded-md text-xs"
                >
                  <option value="all">All Time</option>
                  <option value="1h">Last Hour</option>
                  <option value="24h">Last 24 Hours</option>
                  <option value="7d">Last 7 Days</option>
                  <option value="30d">Last 30 Days</option>
                </select>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-1">
                {activities.length === 0 ? (
                  <div className="text-center py-8">
                    <Activity className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                    <p className="text-gray-500 text-sm">No activity logs found</p>
                  </div>
                ) : (
                  <>
                    <div className="max-h-[400px] overflow-y-auto space-y-1">
                      {paginatedActivities.map((activity) => {
                        const TypeIcon = activityIcons[activity.type] || Activity
                        const StatusIcon = statusIcons[activity.status] || Activity

                        return (
                          <div
                            key={activity.id}
                            className="flex items-start gap-2 p-2 border rounded-md hover:bg-gray-50 transition-colors"
                          >
                            <div className="flex-shrink-0 mt-0.5">
                              <TypeIcon className="h-3 w-3 text-gray-500" />
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-0.5">
                                <h3 className="font-medium text-gray-900 text-xs">{activity.action}</h3>
                                <Badge
                                  className={`${statusColors[activity.status]} text-xs px-1 py-0`}
                                  variant="secondary"
                                >
                                  <StatusIcon className="h-2 w-2 mr-0.5" />
                                  {activity.status}
                                </Badge>
                                {activity.duration && (
                                  <Badge variant="outline" className="text-xs px-1 py-0">
                                    <Clock className="h-2 w-2 mr-0.5" />
                                    {activity.duration}
                                  </Badge>
                                )}
                              </div>

                              <p className="text-xs text-gray-600 mb-0.5 line-clamp-1">
                                {activity.description || "No description available"}
                              </p>

                              <div className="flex items-center justify-between">
                                <div className="flex flex-wrap gap-2 text-xs text-gray-500">
                                  {activity.user_email && (
                                    <span className="flex items-center gap-0.5">
                                      <User className="h-2 w-2" />
                                      {activity.user_email}
                                    </span>
                                  )}
                                  {activity.agent_name && (
                                    <span className="flex items-center gap-0.5">
                                      <Server className="h-2 w-2" />
                                      {activity.agent_name}
                                    </span>
                                  )}
                                  {activity.job_name && (
                                    <span className="flex items-center gap-0.5">
                                      <Briefcase className="h-2 w-2" />
                                      {activity.job_name}
                                    </span>
                                  )}
                                  {showSecurityInfo && activity.ip_address && activity.ip_address !== "unknown" && (
                                    <span className="flex items-center gap-0.5" title={`IP: ${activity.ip_address}`}>
                                      <Globe className="h-2 w-2" />
                                      {activity.ip_address}
                                    </span>
                                  )}
                                  {showSecurityInfo &&
                                    activity.location_full &&
                                    activity.location_full !== "Unknown, Unknown" && (
                                      <span
                                        className="flex items-center gap-0.5"
                                        title={`Location: ${activity.location_full}`}
                                      >
                                        <MapPin className="h-2 w-2" />
                                        {activity.location_full}
                                      </span>
                                    )}
                                </div>
                                <div className="text-xs text-gray-400">
                                  {new Date(activity.created_at).toLocaleString()}
                                </div>
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>

                    {activities.length > 10 && (
                      <div className="pt-2">
                        <Pagination
                          currentPage={currentPage}
                          totalPages={totalPages}
                          onPageChange={handlePageChange}
                          itemsPerPage={itemsPerPage}
                          totalItems={activities.length}
                        />
                      </div>
                    )}
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Activity Breakdown</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 pt-0">
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-1">
                  <CheckCircle className="h-3 w-3 text-green-500" />
                  Success
                </span>
                <span className="font-medium">{activityStats.success}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-1">
                  <XCircle className="h-3 w-3 text-red-500" />
                  Error
                </span>
                <span className="font-medium">{activityStats.error}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-1">
                  <Play className="h-3 w-3 text-blue-500" />
                  Running
                </span>
                <span className="font-medium">{activityStats.running}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Activity Types</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 pt-0">
              {Object.entries(activityStats.recentTypes).map(([type, count]) => {
                const TypeIcon = activityIcons[type as keyof typeof activityIcons] || Activity
                return (
                  <div key={type} className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-1">
                      <TypeIcon className="h-3 w-3 text-gray-500" />
                      {type.replace("_", " ").replace(/\b\w/g, (l) => l.toUpperCase())}
                    </span>
                    <span className="font-medium">{count}</span>
                  </div>
                )
              })}
            </CardContent>
          </Card>

          {activities.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Recent Activity</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-1">
                  {activities.slice(0, 3).map((activity) => {
                    const TypeIcon = activityIcons[activity.type] || Activity
                    return (
                      <div key={activity.id} className="flex items-center gap-1 text-xs">
                        <TypeIcon className="h-3 w-3 text-gray-500 flex-shrink-0" />
                        <span className="truncate">{activity.action}</span>
                        <Badge
                          className={`${statusColors[activity.status]} text-xs ml-auto px-1 py-0`}
                          variant="secondary"
                        >
                          {activity.status}
                        </Badge>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
