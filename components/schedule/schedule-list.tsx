"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Pagination } from "@/components/ui/pagination"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { 
  Calendar, 
  Clock, 
  Play, 
  Pause, 
  Edit, 
  Server, 
  Briefcase, 
  MoreHorizontal, 
  Trash2,
  Activity,
  AlertCircle 
} from "lucide-react"
import Link from "next/link"
import { toast } from "sonner"

interface Schedule {
  id: string
  name: string
  description?: string
  cron_pattern: string
  timezone: string
  is_active: boolean
  next_run?: string
  last_run?: string
  job_name?: string
  job_id?: string
  agent_name?: string
  agent_id?: string
  client_name?: string
  client_id?: string
  created_at: string
  status: "active" | "paused" | "error"
}

interface ScheduleListProps {
  searchTerm: string
  onScheduleUpdated?: () => void
}

export function ScheduleList({ searchTerm, onScheduleUpdated }: ScheduleListProps) {
  const [schedules, setSchedules] = useState<Schedule[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [updatingIds, setUpdatingIds] = useState<Set<string>>(new Set())
  const itemsPerPage = 8

  const fetchSchedules = async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch("/api/schedules")
      if (!response.ok) {
        throw new Error(`Failed to fetch schedules: ${response.status} ${response.statusText}`)
      }

      const data = await response.json()
      if (data.success) {
        setSchedules(data.schedules || [])
      } else {
        throw new Error(data.error || "Failed to fetch schedules")
      }
    } catch (error) {
      console.error("Failed to fetch schedules:", error)
      setError(error instanceof Error ? error.message : "Failed to fetch schedules")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSchedules()
  }, [])

  const filteredSchedules = schedules.filter(
    (schedule) =>
      schedule.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      schedule.job_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      schedule.agent_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      schedule.client_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      schedule.description?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const totalPages = Math.ceil(filteredSchedules.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const paginatedSchedules = filteredSchedules.slice(startIndex, endIndex)

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
  }

  const getStatusColor = (status: string, is_active: boolean) => {
    if (!is_active) return "bg-yellow-100 text-yellow-800 border-yellow-200"
    
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800 border-green-200"
      case "paused":
        return "bg-yellow-100 text-yellow-800 border-yellow-200"
      case "error":
        return "bg-red-100 text-red-800 border-red-200"
      default:
        return "bg-gray-100 text-gray-800 border-gray-200"
    }
  }

  const getStatusIcon = (status: string, is_active: boolean) => {
    if (!is_active) return <Pause className="h-3 w-3" />
    
    switch (status) {
      case "active":
        return <Play className="h-3 w-3" />
      case "error":
        return <AlertCircle className="h-3 w-3" />
      default:
        return <Clock className="h-3 w-3" />
    }
  }

  const getCronDescription = (pattern: string) => {
    const descriptions: { [key: string]: string } = {
      "0 2 * * *": "Daily at 2:00 AM",
      "0 0 * * 0": "Weekly on Sunday at midnight",
      "0 * * * *": "Every hour",
      "0 9 1 * *": "Monthly on 1st at 9:00 AM",
      "*/5 * * * *": "Every 5 minutes",
      "0 */6 * * *": "Every 6 hours",
      "0 0 * * 1": "Weekly on Monday at midnight",
      "0 9 * * 1-5": "Weekdays at 9:00 AM",
    }
    return descriptions[pattern] || pattern
  }

  const toggleScheduleStatus = async (scheduleId: string) => {
    try {
      setUpdatingIds(prev => new Set(prev).add(scheduleId))
      
      const schedule = schedules.find((s) => s.id === scheduleId)
      if (!schedule) return

      const response = await fetch(`/api/schedules/${scheduleId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          is_active: !schedule.is_active,
          status: !schedule.is_active ? "active" : "paused",
        }),
      })

      if (!response.ok) {
        throw new Error(`Failed to update schedule: ${response.statusText}`)
      }

      const data = await response.json()
      
      if (data.success) {
        // Update local state
        setSchedules(prev => prev.map(s => 
          s.id === scheduleId 
            ? { ...s, is_active: data.schedule.is_active, status: data.schedule.status }
            : s
        ))
        
        toast.success(`Schedule ${data.schedule.is_active ? 'activated' : 'paused'} successfully`)
        
        // Notify parent component
        if (onScheduleUpdated) {
          onScheduleUpdated()
        }
      } else {
        throw new Error(data.error || "Failed to update schedule")
      }
    } catch (error) {
      console.error("Failed to toggle schedule status:", error)
      toast.error(error instanceof Error ? error.message : "Failed to update schedule")
    } finally {
      setUpdatingIds(prev => {
        const newSet = new Set(prev)
        newSet.delete(scheduleId)
        return newSet
      })
    }
  }

  const formatDateTime = (dateString?: string) => {
    if (!dateString) return "Never"
    return new Date(dateString).toLocaleString()
  }

  const formatRelativeTime = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInMinutes = Math.floor((date.getTime() - now.getTime()) / (1000 * 60))
    
    if (diffInMinutes < 60) {
      return diffInMinutes > 0 ? `in ${diffInMinutes}m` : `${Math.abs(diffInMinutes)}m ago`
    }
    
    const diffInHours = Math.floor(diffInMinutes / 60)
    if (diffInHours < 24) {
      return diffInHours > 0 ? `in ${diffInHours}h` : `${Math.abs(diffInHours)}h ago`
    }
    
    const diffInDays = Math.floor(diffInHours / 24)
    return diffInDays > 0 ? `in ${diffInDays}d` : `${Math.abs(diffInDays)}d ago`
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex items-center gap-2 text-gray-600">
          <Activity className="h-5 w-5 animate-spin" />
          Loading schedules...
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <div className="text-red-600 mb-4 text-center">
          <AlertCircle className="h-8 w-8 mx-auto mb-2" />
          {error}
        </div>
        <Button onClick={fetchSchedules} variant="outline">
          Try Again
        </Button>
      </div>
    )
  }

  if (schedules.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <Calendar className="h-12 w-12 text-gray-400 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">No schedules found</h3>
        <p className="text-gray-500 mb-4">Get started by creating your first schedule.</p>
        <Link href="/schedule/create">
          <Button>Create Schedule</Button>
        </Link>
      </div>
    )
  }

  if (filteredSchedules.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <Calendar className="h-12 w-12 text-gray-400 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">No schedules match your search</h3>
        <p className="text-gray-500 mb-4">Try adjusting your search terms.</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4">
        {paginatedSchedules.map((schedule) => (
          <Card key={schedule.id} className="hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-start gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-semibold text-gray-900 truncate">
                          {schedule.name}
                        </h3>
                        <Badge 
                          variant="outline" 
                          className={getStatusColor(schedule.status, schedule.is_active)}
                        >
                          {getStatusIcon(schedule.status, schedule.is_active)}
                          <span className="ml-1">
                            {schedule.is_active ? 'Active' : 'Paused'}
                          </span>
                        </Badge>
                      </div>
                      
                      {schedule.description && (
                        <p className="text-sm text-gray-600 mb-3">{schedule.description}</p>
                      )}

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <p className="font-medium text-gray-700 mb-1">Schedule</p>
                          <p className="text-gray-600">{getCronDescription(schedule.cron_pattern)}</p>
                          <p className="text-xs text-gray-500">{schedule.cron_pattern}</p>
                        </div>

                        {schedule.job_name && (
                          <div>
                            <p className="font-medium text-gray-700 mb-1">Job</p>
                            <p className="text-gray-600 truncate">{schedule.job_name}</p>
                          </div>
                        )}

                        {schedule.agent_name && (
                          <div>
                            <p className="font-medium text-gray-700 mb-1">Agent</p>
                            <p className="text-gray-600 truncate flex items-center gap-1">
                              <Server className="h-3 w-3" />
                              {schedule.agent_name}
                            </p>
                          </div>
                        )}

                        {schedule.client_name && (
                          <div>
                            <p className="font-medium text-gray-700 mb-1">Client</p>
                            <p className="text-gray-600 truncate flex items-center gap-1">
                              <Briefcase className="h-3 w-3" />
                              {schedule.client_name}
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-4 mt-4 text-xs text-gray-500">
                        <div>
                          <span className="font-medium">Last Run:</span> {formatDateTime(schedule.last_run)}
                        </div>
                        <div>
                          <span className="font-medium">Next Run:</span>{" "}
                          {schedule.next_run ? (
                            <span className="text-blue-600">
                              {formatRelativeTime(schedule.next_run)}
                            </span>
                          ) : (
                            "Not scheduled"
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 ml-4">
                  <Button
                    onClick={() => toggleScheduleStatus(schedule.id)}
                    disabled={updatingIds.has(schedule.id)}
                    size="sm"
                    variant={schedule.is_active ? "outline" : "default"}
                    className={schedule.is_active ? "text-yellow-600 hover:text-yellow-700" : ""}
                  >
                    {updatingIds.has(schedule.id) ? (
                      <Activity className="h-4 w-4 animate-spin" />
                    ) : schedule.is_active ? (
                      <Pause className="h-4 w-4" />
                    ) : (
                      <Play className="h-4 w-4" />
                    )}
                    <span className="ml-1">
                      {schedule.is_active ? "Pause" : "Start"}
                    </span>
                  </Button>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="sm">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem asChild>
                        <Link href={`/schedule/${schedule.id}`}>
                          <Edit className="h-4 w-4 mr-2" />
                          View Details
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href={`/schedule/${schedule.id}/edit`}>
                          <Edit className="h-4 w-4 mr-2" />
                          Edit Schedule
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem className="text-red-600">
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete Schedule
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {totalPages > 1 && (
        <div className="flex justify-center mt-6">
          <Pagination
  currentPage={currentPage}
  totalPages={totalPages}
  onPageChange={handlePageChange}
  itemsPerPage={itemsPerPage}  // Add this prop
  totalItems={filteredSchedules.length}  // Add this prop
/>
        </div>
      )}
    </div>
  )
}