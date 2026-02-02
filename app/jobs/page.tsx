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
  Square,
  Clock,
  Calendar,
  Server,
  MoreHorizontal,
  CheckCircle,
  XCircle,
  AlertCircle,
  Briefcase,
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

interface Job {
  id: string
  job_name: string
  description?: string
  command: string
  agent_id: string
  agent_name?: string
  client_name?: string
  status: "pending" | "running" | "completed" | "failed" | "cancelled"
  priority: "critical" | "high" | "medium" | "low"
  last_run?: string
  next_run?: string
  duration?: string
  exit_code?: number
  is_scheduled?: boolean
  created_at: string
  updated_at: string
  created_by?: string
}

interface JobsResponse {
  success: boolean
  jobs: Job[]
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
  priority: string
  dateRange: string
}

export default function JobsPage() {
  const router = useRouter()
  const [jobs, setJobs] = useState<Job[]>([])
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
    priority: "",
    dateRange: ""
  })

  // Fetch jobs function
  const fetchJobs = async (page: number = 1, search: string = "", appliedFilters: FilterState = filters) => {
    try {
      setLoading(true)
      setError(null)
      
      const params = new URLSearchParams({
        page: page.toString(),
        limit: pagination.limit.toString(),
        ...(search && { search }),
        ...(appliedFilters.status && { status: appliedFilters.status }),
        ...(appliedFilters.priority && { priority: appliedFilters.priority }),
        ...(appliedFilters.dateRange && { dateRange: appliedFilters.dateRange })
      })

      const response = await fetch(`/api/jobs?${params}`)
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`)
      }

      const data: JobsResponse = await response.json()

      if (data.success) {
        setJobs(data.jobs || [])
        setPagination(data.pagination || {
          total: 0,
          page: 1,
          limit: 10,
          totalPages: 0,
          hasNext: false,
          hasPrev: false
        })
      } else {
        throw new Error(data.error || "Failed to fetch jobs")
      }
    } catch (err) {
      console.error("Error fetching jobs:", err)
      setError(err instanceof Error ? err.message : "Failed to fetch jobs")
      setJobs([])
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
    fetchJobs(currentPage, searchQuery, filters)
  }, [currentPage])

  // Handle search with debouncing
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setCurrentPage(1)
      fetchJobs(1, searchQuery, filters)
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
    fetchJobs(1, searchQuery, filters)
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
    fetchJobs(1, searchQuery, filters)
    setShowFilters(false)
  }

  // Clear filters
  const clearFilters = () => {
    const clearedFilters = {
      status: "",
      priority: "",
      dateRange: ""
    }
    setFilters(clearedFilters)
    setCurrentPage(1)
    fetchJobs(1, searchQuery, clearedFilters)
  }

  // Refresh jobs
  const refreshJobs = () => {
    fetchJobs(currentPage, searchQuery, filters)
  }

  // Handle job deletion
  const handleDeleteJob = async (jobId: string, jobName: string) => {
    if (!confirm(`Are you sure you want to delete job "${jobName}"? This action cannot be undone.`)) {
      return
    }

    try {
      const response = await fetch(`/api/jobs/${jobId}`, {
        method: "DELETE"
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || "Failed to delete job")
      }

      // Refresh the list
      fetchJobs(currentPage, searchQuery, filters)
    } catch (err) {
      console.error("Error deleting job:", err)
      alert(err instanceof Error ? err.message : "Failed to delete job")
    }
  }

  // Handle job execution
  const handleRunJob = async (jobId: string, jobName: string) => {
    try {
      const response = await fetch(`/api/jobs/${jobId}/run`, {
        method: "POST"
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || "Failed to run job")
      }

      alert(`Job "${jobName}" has been started`)
      // Refresh the list to show updated status
      fetchJobs(currentPage, searchQuery, filters)
    } catch (err) {
      console.error("Error running job:", err)
      alert(err instanceof Error ? err.message : "Failed to run job")
    }
  }

  const getStatusDisplay = (job: Job) => {
    switch (job.status) {
      case "pending":
        return (
          <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">
            <Clock className="h-3 w-3 mr-1" />
            Pending
          </Badge>
        )
      case "running":
        return (
          <Badge className="bg-blue-100 text-blue-800 border-blue-200">
            <Play className="h-3 w-3 mr-1" />
            Running
          </Badge>
        )
      case "completed":
        return (
          <Badge className="bg-green-100 text-green-800 border-green-200">
            <CheckCircle className="h-3 w-3 mr-1" />
            Completed
          </Badge>
        )
      case "failed":
        return (
          <Badge className="bg-red-100 text-red-800 border-red-200">
            <XCircle className="h-3 w-3 mr-1" />
            Failed
          </Badge>
        )
      case "cancelled":
        return (
          <Badge className="bg-gray-100 text-gray-800 border-gray-200">
            <Square className="h-3 w-3 mr-1" />
            Cancelled
          </Badge>
        )
      default:
        return (
          <Badge className="bg-gray-100 text-gray-800 border-gray-200">
            <AlertCircle className="h-3 w-3 mr-1" />
            Unknown
          </Badge>
        )
    }
  }

  const getPriorityDisplay = (priority: string) => {
    switch (priority) {
      case "critical":
        return <Badge className="bg-red-100 text-red-800">Critical</Badge>
      case "high":
        return <Badge className="bg-orange-100 text-orange-800">High</Badge>
      case "medium":
        return <Badge className="bg-yellow-100 text-yellow-800">Medium</Badge>
      case "low":
        return <Badge className="bg-gray-100 text-gray-800">Low</Badge>
      default:
        return <Badge className="bg-gray-100 text-gray-800">-</Badge>
    }
  }

  const formatDateTime = (dateString?: string) => {
    if (!dateString) return "Never"
    return new Date(dateString).toLocaleDateString()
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

  return (
    <div className="container mx-auto p-6 max-w-7xl space-y-6">
      {/* Header - Always Stable and Visible */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Jobs</h1>
          <p className="text-gray-600 mt-2">
            Manage and monitor your automated jobs and executions
          </p>
        </div>
        <div className="flex gap-2">
          <form onSubmit={handleSearchSubmit} className="flex-1 max-w-md">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                type="text"
                placeholder="Search jobs..."
                value={searchQuery}
                onChange={handleSearchChange}
                className="pl-10"
              />
            </div>
          </form>
          <Button 
            onClick={refreshJobs} 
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
          <Link href="/jobs/create">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Job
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
                  <option value="pending">Pending</option>
                  <option value="running">Running</option>
                  <option value="completed">Completed</option>
                  <option value="failed">Failed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              {/* Priority Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Priority
                </label>
                <select 
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={filters.priority}
                  onChange={(e) => handleFilterChange('priority', e.target.value)}
                >
                  <option value="">All Priorities</option>
                  <option value="critical">Critical</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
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
              Showing {((currentPage - 1) * pagination.limit) + 1} to {Math.min(currentPage * pagination.limit, pagination.total)} of {pagination.total} jobs
              {searchQuery && (
                <span className="ml-2">
                  matching "{searchQuery}"
                </span>
              )}
            </>
          ) : (
            searchQuery ? `No jobs found matching "${searchQuery}"` : "No jobs found"
          )}
        </div>
      )}

      {/* Table Section */}
      {error ? (
        <Card>
          <CardContent className="p-6">
            <div className="text-center">
              <XCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Error Loading Jobs</h3>
              <p className="text-red-600 mb-4">{error}</p>
              <Button onClick={refreshJobs} variant="outline">
                Try Again
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : jobs.length === 0 && !loading ? (
        <Card>
          <CardContent className="p-6">
            <div className="text-center">
              <Briefcase className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {searchQuery ? `No jobs found matching "${searchQuery}"` : "No jobs found"}
              </h3>
              <p className="text-gray-500 mb-4">Get started by creating your first job.</p>
              <Link href="/jobs/create">
                <Button>Create Job</Button>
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
                  <TableHead><Briefcase className="h-4 w-4 text-gray-500" /></TableHead>
                  <TableHead>Job</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Agent</TableHead>
                  <TableHead>Last Run</TableHead>
                  <TableHead>Created</TableHead>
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
                        <div className="h-4 bg-gray-200 rounded w-12 animate-pulse"></div>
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
                        <div className="h-8 w-8 bg-gray-200 rounded animate-pulse"></div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  jobs.map((job) => {
                    const jobId = job.id
                    const jobName = job.job_name || "Unnamed Job"
                    
                    return (
                      <TableRow key={job.id} className="hover:bg-gray-50">
                        <TableCell>
                          <Briefcase className="h-4 w-4 text-gray-500" />
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-gray-900">{jobName}</span>
                              {job.is_scheduled && (
                                <Badge variant="outline" className="text-xs">Scheduled</Badge>
                              )}
                            </div>
                            <p className="text-sm text-gray-500 line-clamp-2">
                              {job.description || "No description provided"}
                            </p>
                            <p className="text-xs text-gray-400">
                              ID: {jobId}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          {getStatusDisplay(job)}
                        </TableCell>
                        <TableCell>
                          {getPriorityDisplay(job.priority)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Server className="h-3 w-3 text-gray-500" />
                            <span className="text-sm text-gray-600">
                              {job.agent_name || job.agent_id || "Unknown"}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm text-gray-500">
                            {formatLastRun(job.last_run)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 text-sm text-gray-600">
                            <Calendar className="h-4 w-4" />
                            {formatDateTime(job.created_at)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <Link href={`/jobs/${jobId}`}>
                                <DropdownMenuItem>
                                  <Eye className="h-4 w-4 mr-2" />
                                  View Details
                                </DropdownMenuItem>
                              </Link>
                              <DropdownMenuItem onClick={() => handleRunJob(jobId, jobName)}>
                                <Play className="h-4 w-4 mr-2" />
                                Run Job
                              </DropdownMenuItem>
                              <Link href={`/jobs/${jobId}/edit`}>
                                <DropdownMenuItem>
                                  <Edit className="h-4 w-4 mr-2" />
                                  Edit Job
                                </DropdownMenuItem>
                              </Link>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem 
                                className="text-red-600"
                                onClick={() => handleDeleteJob(jobId, jobName)}
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete Job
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