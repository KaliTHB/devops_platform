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
  FileText,
  Calendar,
  Clock,
  User,
  MoreHorizontal,
  CheckCircle,
  XCircle,
  AlertTriangle,
  AlertCircle,
  Users,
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

interface Request {
  id: string
  title: string
  description?: string
  status: "open" | "pending" | "in_progress" | "completed" | "rejected" | "closed"
  priority: "low" | "medium" | "high" | "critical"
  category: string
  requested_by?: number
  assigned_to?: number
  requested_by_name?: string
  requested_by_email?: string
  assigned_to_name?: string
  assigned_to_email?: string
  requestor_email?: string
  attachment_paths?: string[]
  data?: Record<string, any>
  created_at: string
  updated_at: string
  due_date?: string
  completed_at?: string
}

interface RequestsResponse {
  success: boolean
  requests: Request[]
  statusCounts?: Record<string, number>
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

export default function RequestsPage() {
  const router = useRouter()
  const [requests, setRequests] = useState<Request[]>([])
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

  // Fetch requests function
  const fetchRequests = async (page: number = 1, search: string = "", appliedFilters: FilterState = filters) => {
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

      const response = await fetch(`/api/requests?${params}`)
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`)
      }

      const data: RequestsResponse = await response.json()

      if (data.success) {
        setRequests(data.requests || [])
        // Calculate pagination from total requests if not provided by API
        const totalRequests = data.requests?.length || 0
        setPagination({
          total: totalRequests,
          page: 1,
          limit: 10,
          totalPages: Math.ceil(totalRequests / 10),
          hasNext: totalRequests > 10,
          hasPrev: false
        })
      } else {
        throw new Error(data.error || "Failed to fetch requests")
      }
    } catch (err) {
      console.error("Error fetching requests:", err)
      setError(err instanceof Error ? err.message : "Failed to fetch requests")
      setRequests([])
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
    fetchRequests(currentPage, searchQuery, filters)
  }, [currentPage])

  // Handle search with debouncing
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setCurrentPage(1)
      fetchRequests(1, searchQuery, filters)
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
    fetchRequests(1, searchQuery, filters)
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
    fetchRequests(1, searchQuery, filters)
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
    fetchRequests(1, searchQuery, clearedFilters)
  }

  // Refresh requests
  const refreshRequests = () => {
    fetchRequests(currentPage, searchQuery, filters)
  }

  // Handle request deletion
  const handleDeleteRequest = async (requestId: string, requestTitle: string) => {
    if (!confirm(`Are you sure you want to delete request "${requestTitle}"? This action cannot be undone.`)) {
      return
    }

    try {
      const response = await fetch(`/api/requests/${requestId}`, {
        method: "DELETE"
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || "Failed to delete request")
      }

      // Refresh the list
      fetchRequests(currentPage, searchQuery, filters)
    } catch (err) {
      console.error("Error deleting request:", err)
      alert(err instanceof Error ? err.message : "Failed to delete request")
    }
  }

  const getStatusDisplay = (request: Request) => {
    switch (request.status) {
      case "open":
        return (
          <Badge className="bg-blue-100 text-blue-800 border-blue-200">
            <AlertCircle className="h-3 w-3 mr-1" />
            Open
          </Badge>
        )
      case "pending":
        return (
          <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">
            <Clock className="h-3 w-3 mr-1" />
            Pending
          </Badge>
        )
      case "in_progress":
        return (
          <Badge className="bg-blue-100 text-blue-800 border-blue-200">
            <AlertTriangle className="h-3 w-3 mr-1" />
            In Progress
          </Badge>
        )
      case "completed":
        return (
          <Badge className="bg-green-100 text-green-800 border-green-200">
            <CheckCircle className="h-3 w-3 mr-1" />
            Completed
          </Badge>
        )
      case "rejected":
        return (
          <Badge className="bg-red-100 text-red-800 border-red-200">
            <XCircle className="h-3 w-3 mr-1" />
            Rejected
          </Badge>
        )
      case "closed":
        return (
          <Badge className="bg-gray-100 text-gray-800 border-gray-200">
            <XCircle className="h-3 w-3 mr-1" />
            Closed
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
        return <Badge className="bg-green-100 text-green-800">Low</Badge>
      default:
        return <Badge className="bg-gray-100 text-gray-800">-</Badge>
    }
  }

  const formatDateTime = (dateString?: string) => {
    if (!dateString) return "Not set"
    return new Date(dateString).toLocaleDateString()
  }

  const formatCreatedDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60))
    
    if (diffInMinutes < 1) return "Just now"
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`
    
    const diffInHours = Math.floor(diffInMinutes / 60)
    if (diffInHours < 24) return `${diffInHours}h ago`
    
    const diffInDays = Math.floor(diffInHours / 24)
    if (diffInDays < 7) return `${diffInDays}d ago`
    
    return date.toLocaleDateString()
  }

  const getCategoryDisplay = (category: string) => {
    if (!category || category === "general") return null
    
    return (
      <Badge variant="outline" className="text-xs">
        {category.charAt(0).toUpperCase() + category.slice(1)}
      </Badge>
    )
  }

  // Filter requests for current page display
  const getFilteredRequests = () => {
    let filtered = requests
    
    if (filters.status) {
      filtered = filtered.filter(r => r.status === filters.status)
    }
    
    if (filters.priority) {
      filtered = filtered.filter(r => r.priority === filters.priority)
    }
    
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(r => 
        r.title.toLowerCase().includes(query) ||
        r.description?.toLowerCase().includes(query) ||
        r.requested_by_name?.toLowerCase().includes(query) ||
        r.assigned_to_name?.toLowerCase().includes(query) ||
        r.category.toLowerCase().includes(query)
      )
    }
    
    return filtered
  }

  const filteredRequests = getFilteredRequests()

  return (
    <div className="container mx-auto p-6 max-w-7xl space-y-6">
      {/* Header - Always Stable and Visible */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Requests</h1>
          <p className="text-gray-600 mt-2">
            Manage DevOps requests and workflow processes
          </p>
        </div>
        <div className="flex gap-2">
          <form onSubmit={handleSearchSubmit} className="flex-1 max-w-md">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                type="text"
                placeholder="Search requests..."
                value={searchQuery}
                onChange={handleSearchChange}
                className="pl-10"
              />
            </div>
          </form>
          <Button 
            onClick={refreshRequests} 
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
          <Link href="/requests/create">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              New Request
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
                  <option value="open">Open</option>
                  <option value="pending">Pending</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                  <option value="rejected">Rejected</option>
                  <option value="closed">Closed</option>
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
          {filteredRequests.length > 0 ? (
            <>
              Showing {filteredRequests.length} of {requests.length} requests
              {searchQuery && (
                <span className="ml-2">
                  matching "{searchQuery}"
                </span>
              )}
            </>
          ) : (
            searchQuery ? `No requests found matching "${searchQuery}"` : "No requests found"
          )}
        </div>
      )}

      {/* Table Section */}
      {error ? (
        <Card>
          <CardContent className="p-6">
            <div className="text-center">
              <XCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Error Loading Requests</h3>
              <p className="text-red-600 mb-4">{error}</p>
              <Button onClick={refreshRequests} variant="outline">
                Try Again
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : filteredRequests.length === 0 && !loading ? (
        <Card>
          <CardContent className="p-6">
            <div className="text-center">
              <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {searchQuery ? `No requests found matching "${searchQuery}"` : "No requests found"}
              </h3>
              <p className="text-gray-500 mb-4">Get started by creating your first request.</p>
              <Link href="/requests/create">
                <Button>Create Request</Button>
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
                  <TableHead><FileText className="h-4 w-4 text-gray-500" /></TableHead>
                  <TableHead>Request</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Requested By</TableHead>
                  <TableHead>Assigned To</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Due Date</TableHead>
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
                        <div className="h-6 bg-gray-200 rounded w-20 animate-pulse"></div>
                      </TableCell>
                      <TableCell>
                        <div className="h-6 bg-gray-200 rounded w-16 animate-pulse"></div>
                      </TableCell>
                      <TableCell>
                        <div className="h-4 bg-gray-200 rounded w-20 animate-pulse"></div>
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
                  filteredRequests.map((request) => {
                    const requestId = request.id
                    const requestTitle = request.title || "Untitled Request"
                    
                    return (
                      <TableRow key={request.id} className="hover:bg-gray-50">
                        <TableCell>
                          <FileText className="h-4 w-4 text-gray-500" />
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-gray-900">{requestTitle}</span>
                              {getCategoryDisplay(request.category)}
                            </div>
                            <p className="text-sm text-gray-500 line-clamp-2">
                              {request.description || "No description provided"}
                            </p>
                            <p className="text-xs text-gray-400">
                              ID: {requestId}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          {getStatusDisplay(request)}
                        </TableCell>
                        <TableCell>
                          {getPriorityDisplay(request.priority)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <User className="h-3 w-3 text-gray-500" />
                            <span className="text-sm text-gray-600">
                              {request.requested_by_name || request.requestor_email || "Unknown"}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Users className="h-3 w-3 text-gray-500" />
                            <span className="text-sm text-gray-600">
                              {request.assigned_to_name || "Unassigned"}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 text-sm text-gray-600">
                            <Calendar className="h-4 w-4" />
                            {formatCreatedDate(request.created_at)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm text-gray-500">
                            {formatDateTime(request.due_date)}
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
                              <Link href={`/requests/${requestId}`}>
                                <DropdownMenuItem>
                                  <Eye className="h-4 w-4 mr-2" />
                                  View Details
                                </DropdownMenuItem>
                              </Link>
                              <Link href={`/requests/${requestId}/edit`}>
                                <DropdownMenuItem>
                                  <Edit className="h-4 w-4 mr-2" />
                                  Edit Request
                                </DropdownMenuItem>
                              </Link>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem 
                                className="text-red-600"
                                onClick={() => handleDeleteRequest(requestId, requestTitle)}
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete Request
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