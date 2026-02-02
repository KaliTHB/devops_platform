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
  Server, 
  Calendar,
  Globe,
  MoreHorizontal,
  CheckCircle,
  XCircle,
  AlertCircle,
  Circle,
  Cpu,
  HardDrive,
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

interface Agent {
  id: string
  agent_id: string
  agent_name: string
  hostname?: string
  ip_address?: string
  client_name?: string
  status: "ONLINE" | "OFFLINE" | "ERROR" | "MAINTENANCE"
  live_status?: string
  last_seen?: string
  created_at: string
  created_by?: string
  os?: string
  cpu?: string
  memory?: string
  disk?: string
  version?: string
  feature_scrape_logs?: boolean
  feature_scrape_metrics?: boolean
  feature_scrape_dockerlogs?: boolean
  feature_scrape_dockermetrics?: boolean
  uptime_seconds?: number
}

interface AgentsResponse {
  success: boolean
  agents: Agent[]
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
  client: string
  dateRange: string
}

export default function AgentsPage() {
  const router = useRouter()
  const [agents, setAgents] = useState<Agent[]>([])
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
    client: "",
    dateRange: ""
  })

  // Fetch agents function
  const fetchAgents = async (page: number = 1, search: string = "", appliedFilters: FilterState = filters) => {
    try {
      setLoading(true)
      setError(null)
      
      const params = new URLSearchParams({
        page: page.toString(),
        limit: pagination.limit.toString(),
        ...(search && { search }),
        ...(appliedFilters.status && { status: appliedFilters.status }),
        ...(appliedFilters.client && { client: appliedFilters.client }),
        ...(appliedFilters.dateRange && { dateRange: appliedFilters.dateRange })
      })

      const response = await fetch(`/api/agents?${params}`)
      
      if (!response.ok) {
        throw new Error(`Failed to fetch agents: ${response.statusText}`)
      }

      const data: AgentsResponse = await response.json()

      if (data.success !== false) {
        // Handle both data.agents and direct agents array
        const agentsArray = data.agents || data || []
        setAgents(Array.isArray(agentsArray) ? agentsArray : [])
      
      console.log("Fetched agents:", agentsArray.length, agentsArray) // Debug log
        
        // Set up pagination with actual data
        const total = data.count || agentsArray.length || 0
        const totalPages = Math.ceil(total / pagination.limit)
        
        setPagination({
          total: total,
          page: page,
          limit: pagination.limit,
          totalPages: totalPages,
          hasNext: page < totalPages,
          hasPrev: page > 1
        })
      } else {
        throw new Error(data.error || "Failed to fetch agents")
      }
    } catch (err) {
      console.error("Error fetching agents:", err)
      setError(err instanceof Error ? err.message : "Failed to fetch agents")
      setAgents([])
    } finally {
      setLoading(false)
    }
  }

  // Initial fetch on component mount
  useEffect(() => {
    fetchAgents(currentPage, searchQuery, filters)
  }, [currentPage])

  // Handle search with debouncing
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setCurrentPage(1)
      fetchAgents(1, searchQuery, filters)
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
    fetchAgents(1, searchQuery, filters)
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
    fetchAgents(1, searchQuery, filters)
    setShowFilters(false)
  }

  // Clear filters
  const clearFilters = () => {
    const clearedFilters = {
      status: "",
      client: "",
      dateRange: ""
    }
    setFilters(clearedFilters)
    setCurrentPage(1)
    fetchAgents(1, searchQuery, clearedFilters)
  }

  // Refresh agents
  const refreshAgents = () => {
    fetchAgents(currentPage, searchQuery, filters)
  }

  // Handle agent deletion
  const handleDeleteAgent = async (agentId: string, agentName: string) => {
    if (!confirm(`Are you sure you want to delete agent "${agentName}"? This action cannot be undone.`)) {
      return
    }

    try {
      const response = await fetch(`/api/agents/${agentId}`, {
        method: "DELETE"
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || "Failed to delete agent")
      }

      // Refresh the list
      fetchAgents(currentPage, searchQuery, filters)
    } catch (err) {
      console.error("Error deleting agent:", err)
      alert(err instanceof Error ? err.message : "Failed to delete agent")
    }
  }

  const getStatusDisplay = (agent: Agent) => {
    const status = agent.status?.toLowerCase() || "offline"
    
    switch (status) {
      case "online":
        return (
          <Badge className="bg-green-100 text-green-800 border-green-200">
            <CheckCircle className="h-3 w-3 mr-1" />
            Online
          </Badge>
        )
      case "offline":
        return (
          <Badge className="bg-gray-100 text-gray-800 border-gray-200">
            <Circle className="h-3 w-3 mr-1" />
            Offline
          </Badge>
        )
      case "error":
        return (
          <Badge className="bg-red-100 text-red-800 border-red-200">
            <XCircle className="h-3 w-3 mr-1" />
            Error
          </Badge>
        )
      case "maintenance":
        return (
          <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">
            <AlertCircle className="h-3 w-3 mr-1" />
            Maintenance
          </Badge>
        )
      default:
        return (
          <Badge className="bg-gray-100 text-gray-800 border-gray-200">
            <Circle className="h-3 w-3 mr-1" />
            Unknown
          </Badge>
        )
    }
  }

  const formatLastSeen = (dateString?: string) => {
    if (!dateString) return "Never"
    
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

  const getUniqueClients = () => {
    const clients = agents
      .map(agent => agent.client_name)
      .filter(Boolean)
    return Array.from(new Set(clients))
  }

  return (
    <div className="container mx-auto p-6 max-w-7xl space-y-6">
      {/* Header - Always Stable and Visible */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Agents</h1>
          <p className="text-gray-600 mt-2">
            Manage and monitor your system agents and their status
          </p>
        </div>
        <div className="flex gap-2">
          <form onSubmit={handleSearchSubmit} className="flex-1 max-w-md">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                type="text"
                placeholder="Search agents..."
                value={searchQuery}
                onChange={handleSearchChange}
                className="pl-10"
              />
            </div>
          </form>
          <Button 
            onClick={refreshAgents} 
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
          <Link href="/agents/create">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Agent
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
                  <option value="online">Online</option>
                  <option value="offline">Offline</option>
                  <option value="error">Error</option>
                  <option value="maintenance">Maintenance</option>
                </select>
              </div>

              {/* Client Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Client
                </label>
                <select 
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={filters.client}
                  onChange={(e) => handleFilterChange('client', e.target.value)}
                >
                  <option value="">All Clients</option>
                  {getUniqueClients().map((client) => (
                    <option key={client} value={client}>
                      {client}
                    </option>
                  ))}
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

      {/* Search and Controls - Removed bulk selection */}
      <div className="flex gap-4 items-center justify-between">
        {/* Empty space for future controls */}
      </div>

      {/* Results Summary */}
      {!loading && (
        <div className="text-sm text-gray-600">
          {agents.length > 0 ? (
            <>
              Showing 1 to {Math.min(agents.length, pagination.limit)} of {pagination.total} agents
              {searchQuery && (
                <span className="ml-2">
                  matching "{searchQuery}"
                </span>
              )}
            </>
          ) : (
            searchQuery ? `No agents found matching "${searchQuery}"` : "No agents found"
          )}
        </div>
      )}

      {/* Table Section */}
      {error ? (
        <Card>
          <CardContent className="p-6">
            <div className="text-center">
              <p className="text-red-600 mb-4">{error}</p>
              <Button onClick={refreshAgents} variant="outline">
                Try Again
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : agents.length === 0 && !loading ? (
        <Card>
          <CardContent className="p-6">
            <div className="text-center">
              <Server className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No agents found</h3>
              <p className="text-gray-500 mb-4">Get started by creating your first agent.</p>
              <Link href="/agents/create">
                <Button>Create Agent</Button>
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
                  <TableHead><Server className="h-4 w-4 text-gray-500" /></TableHead>
                  <TableHead>Agent</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Last Activity</TableHead>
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
                  agents.map((agent) => {
                    const agentId = agent.agent_id || agent.id
                    const agentName = agent.agent_name || "Unnamed Agent"
                    
                    return (
                      <TableRow key={agent.id} className="hover:bg-gray-50">
                        <TableCell>
                          <Server className="h-4 w-4 text-gray-500" />
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-gray-900">{agentName}</span>
                            </div>
                            <p className="text-sm text-gray-500 line-clamp-2">
                              {agent.hostname && (
                                <span className="flex items-center gap-1">
                                  <Globe className="h-3 w-3" />
                                  {agent.hostname}
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-gray-400">
                              ID: {agentId}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          {getStatusDisplay(agent)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            {agent.client_name ? (
                              <Badge variant="outline" className="text-xs">
                                {agent.client_name}
                              </Badge>
                            ) : (
                              <span className="text-xs text-gray-400">No client</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 text-sm text-gray-600">
                            <Calendar className="h-4 w-4" />
                            {new Date(agent.created_at).toLocaleDateString()}
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm text-gray-500">
                            {formatLastSeen(agent.last_seen)}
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
                              <Link href={`/agents/${agentId}`}>
                                <DropdownMenuItem>
                                  <Eye className="h-4 w-4 mr-2" />
                                  View Details
                                </DropdownMenuItem>
                              </Link>
                              <Link href={`/agents/${agentId}/edit`}>
                                <DropdownMenuItem>
                                  <Edit className="h-4 w-4 mr-2" />
                                  Edit Agent
                                </DropdownMenuItem>
                              </Link>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem 
                                className="text-red-600"
                                onClick={() => handleDeleteAgent(agentId, agentName)}
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete Agent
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