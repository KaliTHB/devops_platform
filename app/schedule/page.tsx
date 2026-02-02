"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { 
  Plus, 
  Search, 
  RefreshCw, 
  Filter, 
  Eye, 
  Edit, 
  Trash2, 
  Play,
  Pause,
  Clock,
  Calendar,
  Server,
  MoreHorizontal,
  CheckCircle,
  XCircle,
  AlertCircle,
  Timer,
  User,
  ChevronDown,
  ChevronUp
} from "lucide-react"
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from "@/components/ui/dropdown-menu"
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table"

interface Schedule {
  id: string
  name: string
  description?: string
  cron_pattern: string
  is_active: boolean
  timezone: string
  next_run?: string
  last_run?: string
  job_id: string
  job_name?: string
  agent_id: string
  agent_name?: string
  created_at: string
  updated_at: string
}

interface SchedulesResponse {
  success: boolean
  schedules: Schedule[]
  count?: number
  pagination?: {
    total: number
    limit: number
    offset: number
    hasNext: boolean
    hasPrev: boolean
    totalPages: number
    page: number
  }
  error?: string
}

interface PaginationData {
  total: number
  page: number
  limit: number
  totalPages: number
  hasNext: boolean
  hasPrev: boolean
}

interface FilterState {
  status: string
  timezone: string
  dateRange: string
}

export default function SchedulesPage() {
  const router = useRouter()
  const [schedules, setSchedules] = useState<Schedule[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [showFilters, setShowFilters] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [pagination, setPagination] = useState<PaginationData>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 0,
    hasNext: false,
    hasPrev: false
  })
  const [filters, setFilters] = useState<FilterState>({
    status: "",
    timezone: "",
    dateRange: ""
  })

  // Fetch schedules function
  const fetchSchedules = async (page: number = 1, search: string = "", appliedFilters: FilterState = filters) => {
    try {
      setLoading(true)
      setError(null)
      
      const params = new URLSearchParams({
        page: page.toString(),
        limit: pagination.limit.toString(),
        ...(search && { search }),
        ...(appliedFilters.status && { status: appliedFilters.status }),
        ...(appliedFilters.timezone && { timezone: appliedFilters.timezone }),
        ...(appliedFilters.dateRange && { dateRange: appliedFilters.dateRange })
      })

      const response = await fetch(`/api/schedules?${params}`)
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`)
      }

      const data: SchedulesResponse = await response.json()

      if (data.success) {
        setSchedules(data.schedules || [])
        setPagination(data.pagination || {
          total: 0,
          page: 1,
          limit: 10,
          totalPages: 0,
          hasNext: false,
          hasPrev: false
        })
      } else {
        throw new Error(data.error || "Failed to fetch schedules")
      }
    } catch (err) {
      console.error("Error fetching schedules:", err)
      setError(err instanceof Error ? err.message : "Failed to fetch schedules")
      setSchedules([])
      setPagination({
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
        hasNext: false,
        hasPrev: false
      })
    } finally {
      setLoading(false)
    }
  }

  // Initial fetch on component mount
  useEffect(() => {
    fetchSchedules(currentPage, searchQuery, filters)
  }, [currentPage])

  // Handle search with debouncing
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setCurrentPage(1)
      fetchSchedules(1, searchQuery, filters)
    }, 300)

    return () => clearTimeout(timeoutId)
  }, [searchQuery])

  // Handle search input
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value)
  }

  // Handle search form submission
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setCurrentPage(1)
    fetchSchedules(1, searchQuery, filters)
  }

  // Handle page changes
  const handlePageChange = (page: number) => {
    setCurrentPage(page)
  }

  // Handle filter changes
  const handleFilterChange = (key: keyof FilterState, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }))
  }

  // Apply filters
  const applyFilters = () => {
    setCurrentPage(1)
    fetchSchedules(1, searchQuery, filters)
    setShowFilters(false)
  }

  // Clear filters
  const clearFilters = () => {
    const clearedFilters = {
      status: "",
      timezone: "",
      dateRange: ""
    }
    setFilters(clearedFilters)
    setCurrentPage(1)
    fetchSchedules(1, searchQuery, clearedFilters)
  }

  // Refresh schedules
  const refreshSchedules = () => {
    fetchSchedules(currentPage, searchQuery, filters)
  }

  // Handle schedule deletion
  const handleDeleteSchedule = async (scheduleId: string, scheduleName: string) => {
    if (!confirm(`Are you sure you want to delete schedule "${scheduleName}"? This action cannot be undone.`)) {
      return
    }

    try {
      const response = await fetch(`/api/schedules/${scheduleId}`, {
        method: "DELETE"
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || "Failed to delete schedule")
      }

      // Refresh the list
      fetchSchedules(currentPage, searchQuery, filters)
    } catch (err) {
      console.error("Error deleting schedule:", err)
      alert(err instanceof Error ? err.message : "Failed to delete schedule")
    }
  }

  // Handle schedule toggle
  const handleToggleSchedule = async (scheduleId: string, scheduleName: string, currentStatus: boolean) => {
    const action = currentStatus ? "disable" : "enable"
    try {
      const response = await fetch(`/api/schedules/${scheduleId}/toggle`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ is_active: !currentStatus })
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || `Failed to ${action} schedule`)
      }

      alert(`Schedule "${scheduleName}" has been ${action}d`)
      // Refresh the list to show updated status
      fetchSchedules(currentPage, searchQuery, filters)
    } catch (err) {
      console.error(`Error ${action}ing schedule:`, err)
      alert(err instanceof Error ? err.message : `Failed to ${action} schedule`)
    }
  }

  const getStatusDisplay = (schedule: Schedule) => {
    if (schedule.is_active) {
      return (
        <Badge className="bg-green-100 text-green-800 border-green-200">
          <CheckCircle className="h-3 w-3 mr-1" />
          Active
        </Badge>
      )
    } else {
      return (
        <Badge className="bg-gray-100 text-gray-800 border-gray-200">
          <Pause className="h-3 w-3 mr-1" />
          Inactive
        </Badge>
      )
    }
  }

  const formatDateTime = (dateString?: string) => {
    if (!dateString) return "Not scheduled"
    return new Date(dateString).toLocaleString()
  }

  const formatLastRun = (dateString?: string) => {
    if (!dateString) return "Never"
    
    const date = new Date(dateString)
    const now = new Date()
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60))
    
    if (diffInMinutes < 1) return "Just now"
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`
    
    const diffInHours = Math.floor(diffInMinutes / 60)
    if (diffInHours < 24) return `${diffInHours}h ago`
    
    return date.toLocaleDateString()
  }

  const formatCronPattern = (pattern: string) => {
    // Simple cron pattern descriptions
    const commonPatterns: { [key: string]: string } = {
      "0 * * * *": "Every hour",
      "0 0 * * *": "Daily at midnight",
      "0 2 * * *": "Daily at 2 AM",
      "0 0 * * 0": "Weekly on Sunday",
      "0 0 1 * *": "Monthly on 1st",
      "*/5 * * * *": "Every 5 minutes",
      "*/15 * * * *": "Every 15 minutes",
      "*/30 * * * *": "Every 30 minutes"
    }

    return commonPatterns[pattern] || pattern
  }

  return (
    <div className="container mx-auto p-6 max-w-7xl space-y-6">
      {/* Header - Always Stable and Visible */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Schedules</h1>
          <p className="text-gray-600 mt-2">
            Manage automated job schedules and cron configurations
          </p>
        </div>
        <div className="flex gap-2">
          <form onSubmit={handleSearchSubmit} className="flex-1 max-w-md">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                type="text"
                placeholder="Search schedules..."
                value={searchQuery}
                onChange={handleSearchChange}
                className="pl-10"
              />
            </div>
          </form>
          <Button 
            onClick={refreshSchedules} 
            variant="outline"
            disabled={loading}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          </Button>
          <Button 
            onClick={() => setShowFilters(!showFilters)} 
            variant="outline"
            className={showFilters ? "bg-blue-50 border-blue-200" : ""}
          >
            <Filter className="h-4 w-4 mr-2" />
            Filters
          </Button>
          <Link href="/schedules/create">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Schedule
            </Button>
          </Link>
        </div>
      </div>

      {/* Filter Section - Collapsible */}
      {showFilters && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-medium text-gray-900">Filter Options</h3>
              <Button
                onClick={() => setShowFilters(false)}
                variant="ghost"
                size="sm"
                className="text-gray-500 hover:text-gray-700"
              >
                ×
              </Button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              {/* Date Range Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Created Date
                </label>
                <select 
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={filters.dateRange}
                  onChange={(e) => handleFilterChange('dateRange', e.target.value)}
                >
                  <option value="">All Time</option>
                  <option value="today">Today</option>
                  <option value="week">This Week</option>
                  <option value="month">This Month</option>
                  <option value="quarter">This Quarter</option>
                </select>
              </div>

              {/* Status Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Status
                </label>
                <select 
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={filters.status}
                  onChange={(e) => handleFilterChange('status', e.target.value)}
                >
                  <option value="">All Status</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>

              {/* Timezone Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Timezone
                </label>
                <select 
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={filters.timezone}
                  onChange={(e) => handleFilterChange('timezone', e.target.value)}
                >
                  <option value="">All Timezones</option>
                  <option value="UTC">UTC</option>
                  <option value="America/New_York">Eastern Time</option>
                  <option value="America/Chicago">Central Time</option>
                  <option value="America/Denver">Mountain Time</option>
                  <option value="America/Los_Angeles">Pacific Time</option>
                  <option value="Europe/London">London</option>
                  <option value="Europe/Berlin">Berlin</option>
                  <option value="Asia/Tokyo">Tokyo</option>
                </select>
              </div>
            </div>

            {/* Filter Actions */}
            <div className="flex items-center justify-between pt-2 border-t border-gray-200">
              <Button
                onClick={clearFilters}
                variant="ghost"
                size="sm"
                className="text-gray-600 hover:text-gray-800"
              >
                Clear All Filters
              </Button>
              <Button
                onClick={applyFilters}
                size="sm"
                className="px-4"
              >
                Apply Filters
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Results Summary */}
      {!loading && (
        <div className="text-sm text-gray-600">
          {pagination.total > 0 ? (
            <>
              Showing {((currentPage - 1) * pagination.limit) + 1} to {Math.min(currentPage * pagination.limit, pagination.total)} of {pagination.total} schedules
              {searchQuery && (
                <span className="ml-2">
                  matching "{searchQuery}"
                </span>
              )}
            </>
          ) : (
            searchQuery ? `No schedules found matching "${searchQuery}"` : "No schedules found"
          )}
        </div>
      )}

      {/* Table Section */}
      {error ? (
        <Card>
          <CardContent className="p-6">
            <div className="text-center">
              <XCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Error Loading Schedules</h3>
              <p className="text-red-600 mb-4">{error}</p>
              <Button onClick={refreshSchedules} variant="outline">
                Try Again
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : schedules.length === 0 && !loading ? (
        <Card>
          <CardContent className="p-6">
            <div className="text-center">
              <Timer className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {searchQuery ? `No schedules found matching "${searchQuery}"` : "No schedules found"}
              </h3>
              <p className="text-gray-500 mb-4">Get started by creating your first schedule.</p>
              <Link href="/schedules/create">
                <Button>Create Schedule</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead><Timer className="h-4 w-4 text-gray-500" /></TableHead>
                  <TableHead>Schedule</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Pattern</TableHead>
                  <TableHead>Job</TableHead>
                  <TableHead>Agent</TableHead>
                  <TableHead>Next Run</TableHead>
                  <TableHead>Last Run</TableHead>
                  <TableHead className="w-12"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  // Loading skeleton rows
                  Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={index}>
                      <TableCell>
                        <div className="h-4 w-4 bg-gray-200 rounded animate-pulse"></div>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-2">
                          <div className="h-4 bg-gray-200 rounded w-32 animate-pulse"></div>
                          <div className="h-3 bg-gray-200 rounded w-48 animate-pulse"></div>
                          <div className="h-3 bg-gray-200 rounded w-24 animate-pulse"></div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="h-6 bg-gray-200 rounded w-16 animate-pulse"></div>
                      </TableCell>
                      <TableCell>
                        <div className="h-4 bg-gray-200 rounded w-20 animate-pulse"></div>
                      </TableCell>
                      <TableCell>
                        <div className="h-4 bg-gray-200 rounded w-16 animate-pulse"></div>
                      </TableCell>
                      <TableCell>
                        <div className="h-4 bg-gray-200 rounded w-16 animate-pulse"></div>
                      </TableCell>
                      <TableCell>
                        <div className="h-4 bg-gray-200 rounded w-20 animate-pulse"></div>
                      </TableCell>
                      <TableCell>
                        <div className="h-4 bg-gray-200 rounded w-16 animate-pulse"></div>
                      </TableCell>
                      <TableCell>
                        <div className="h-8 w-8 bg-gray-200 rounded animate-pulse"></div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  schedules.map((schedule) => {
                    const scheduleId = schedule.id
                    const scheduleName = schedule.name || "Unnamed Schedule"
                    
                    return (
                      <TableRow key={schedule.id} className="hover:bg-gray-50">
                        <TableCell>
                          <Timer className="h-4 w-4 text-gray-500" />
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-gray-900">{scheduleName}</span>
                            </div>
                            <p className="text-sm text-gray-500 line-clamp-2">
                              {schedule.description || "No description provided"}
                            </p>
                            <p className="text-xs text-gray-400">
                              ID: {scheduleId} • {schedule.timezone}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          {getStatusDisplay(schedule)}
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <p className="text-sm font-medium text-gray-900">
                              {formatCronPattern(schedule.cron_pattern)}
                            </p>
                            <p className="text-xs text-gray-500 font-mono">
                              {schedule.cron_pattern}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3 text-gray-500" />
                            <span className="text-sm text-gray-600">
                              {schedule.job_name || schedule.job_id}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Server className="h-3 w-3 text-gray-500" />
                            <span className="text-sm text-gray-600">
                              {schedule.agent_name || schedule.agent_id}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm text-gray-500">
                            {formatDateTime(schedule.next_run)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm text-gray-500">
                            {formatLastRun(schedule.last_run)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <Link href={`/schedules/${scheduleId}`}>
                                <DropdownMenuItem>
                                  <Eye className="h-4 w-4 mr-2" />
                                  View Details
                                </DropdownMenuItem>
                              </Link>
                              <DropdownMenuItem 
                                onClick={() => handleToggleSchedule(scheduleId, scheduleName, schedule.is_active)}
                              >
                                {schedule.is_active ? (
                                  <>
                                    <Pause className="h-4 w-4 mr-2" />
                                    Disable
                                  </>
                                ) : (
                                  <>
                                    <Play className="h-4 w-4 mr-2" />
                                    Enable
                                  </>
                                )}
                              </DropdownMenuItem>
                              <Link href={`/schedules/${scheduleId}/edit`}>
                                <DropdownMenuItem>
                                  <Edit className="h-4 w-4 mr-2" />
                                  Edit Schedule
                                </DropdownMenuItem>
                              </Link>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem 
                                className="text-red-600"
                                onClick={() => handleDeleteSchedule(scheduleId, scheduleName)}
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete Schedule
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-500">
            Page {currentPage} of {pagination.totalPages}
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={!pagination.hasPrev}
              onClick={() => handlePageChange(currentPage - 1)}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!pagination.hasNext}
              onClick={() => handlePageChange(currentPage + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}