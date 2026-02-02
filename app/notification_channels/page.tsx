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
  Send,
  Bell,
  Calendar,
  User,
  MoreHorizontal,
  CheckCircle,
  XCircle,
  AlertCircle,
  Mail,
  MessageSquare,
  Webhook,
  Slack,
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

interface NotificationChannel {
  id: string
  name: string
  type: "slack" | "webhook" | "email" | "gmail" | "outlook" | "microsoft" | "discord"
  description?: string
  is_active: boolean
  configuration: Record<string, any>
  created_by?: number
  created_by_name?: string
  created_by_email?: string
  created_at: string
  updated_at: string
}

interface NotificationChannelsResponse {
  success: boolean
  channels: NotificationChannel[]
  total?: number
  timestamp?: string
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
  type: string
  status: string
  dateRange: string
}

export default function NotificationChannelsPage() {
  const router = useRouter()
  const [channels, setChannels] = useState<NotificationChannel[]>([])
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
    type: "",
    status: "",
    dateRange: ""
  })

  // Fetch notification channels function
  const fetchChannels = async (page: number = 1, search: string = "", appliedFilters: FilterState = filters) => {
    try {
      setLoading(true)
      setError(null)
      
      const params = new URLSearchParams({
        page: page.toString(),
        limit: pagination.limit.toString(),
        ...(search && { search }),
        ...(appliedFilters.type && { type: appliedFilters.type }),
        ...(appliedFilters.status && { status: appliedFilters.status }),
        ...(appliedFilters.dateRange && { dateRange: appliedFilters.dateRange })
      })

      const response = await fetch(`/api/notification_channels?${params}`)
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`)
      }

      const data: NotificationChannelsResponse = await response.json()

      if (data.success !== false) {
        // Handle both data.channels and direct channels array
        const channelsArray = data.channels || data || []
        setChannels(Array.isArray(channelsArray) ? channelsArray : [])
        
        // Set up pagination with actual data
        const total = data.total || channelsArray.length || 0
        const totalPages = Math.ceil(total / pagination.limit)
        
        setPagination({
          total: total,
          page: page,
          limit: pagination.limit,
          totalPages: totalPages,
          hasNext: page < totalPages,
          hasPrev: page > 1
        })
        
        console.log("Fetched channels:", channelsArray.length, channelsArray) // Debug log
      } else {
        throw new Error(data.error || "Failed to fetch notification channels")
      }
    } catch (err) {
      console.error("Error fetching notification channels:", err)
      console.error("Failed to parse response or API error", err) // Enhanced error logging
      setError(err instanceof Error ? err.message : "Failed to fetch notification channels")
      setChannels([])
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
    fetchChannels(currentPage, searchQuery, filters)
  }, [currentPage])

  // Handle search with debouncing
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setCurrentPage(1)
      fetchChannels(1, searchQuery, filters)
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
    fetchChannels(1, searchQuery, filters)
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
    fetchChannels(1, searchQuery, filters)
    setShowFilters(false)
  }

  // Clear filters
  const clearFilters = () => {
    const clearedFilters = {
      type: "",
      status: "",
      dateRange: ""
    }
    setFilters(clearedFilters)
    setCurrentPage(1)
    fetchChannels(1, searchQuery, clearedFilters)
  }

  // Refresh channels
  const refreshChannels = () => {
    fetchChannels(currentPage, searchQuery, filters)
  }

  // Handle channel deletion
  const handleDeleteChannel = async (channelId: string, channelName: string) => {
    if (!confirm(`Are you sure you want to delete notification channel "${channelName}"? This action cannot be undone.`)) {
      return
    }

    try {
      const response = await fetch(`/api/notification_channels/${channelId}`, {
        method: "DELETE"
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || "Failed to delete notification channel")
      }

      // Refresh the list
      fetchChannels(currentPage, searchQuery, filters)
    } catch (err) {
      console.error("Error deleting notification channel:", err)
      alert(err instanceof Error ? err.message : "Failed to delete notification channel")
    }
  }

  // Handle test notification
  const handleTestChannel = async (channelId: string, channelName: string) => {
    try {
      const response = await fetch(`/api/notification_channels/${channelId}/test`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          message: `Test notification from ${channelName} - ${new Date().toLocaleString()}`
        })
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || "Failed to send test notification")
      }

      const result = await response.json()
      alert(`Test notification sent successfully to "${channelName}"!\nResponse time: ${result.responseTime || 'N/A'}`)
    } catch (err) {
      console.error("Error testing notification channel:", err)
      alert(err instanceof Error ? err.message : "Failed to send test notification")
    }
  }

  const getTypeDisplay = (type: string) => {
    const typeConfig = {
      slack: { icon: MessageSquare, color: "bg-purple-100 text-purple-800", label: "Slack" },
      email: { icon: Mail, color: "bg-blue-100 text-blue-800", label: "Email" },
      gmail: { icon: Mail, color: "bg-red-100 text-red-800", label: "Gmail" },
      outlook: { icon: Mail, color: "bg-blue-100 text-blue-800", label: "Outlook" },
      microsoft: { icon: MessageSquare, color: "bg-blue-100 text-blue-800", label: "Microsoft Teams" },
      discord: { icon: MessageSquare, color: "bg-indigo-100 text-indigo-800", label: "Discord" },
      webhook: { icon: Webhook, color: "bg-gray-100 text-gray-800", label: "Webhook" }
    }

    const config = typeConfig[type as keyof typeof typeConfig] || typeConfig.webhook
    const IconComponent = config.icon

    return (
      <Badge className={config.color}>
        <IconComponent className="h-3 w-3 mr-1" />
        {config.label}
      </Badge>
    )
  }

  const getStatusDisplay = (channel: NotificationChannel) => {
    if (channel.is_active) {
      return (
        <Badge className="bg-green-100 text-green-800 border-green-200">
          <CheckCircle className="h-3 w-3 mr-1" />
          Active
        </Badge>
      )
    } else {
      return (
        <Badge className="bg-gray-100 text-gray-800 border-gray-200">
          <XCircle className="h-3 w-3 mr-1" />
          Inactive
        </Badge>
      )
    }
  }

  const formatDateTime = (dateString: string) => {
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

  const getConfigurationSummary = (channel: NotificationChannel) => {
    const config = channel.configuration || {}
    
    switch (channel.type) {
      case "slack":
        return config.channel || "Slack channel"
      case "email":
      case "gmail":
      case "outlook":
        return config.email || "Email address"
      case "webhook":
        return config.url ? "Webhook URL configured" : "Webhook"
      case "microsoft":
        return "Microsoft Teams"
      case "discord":
        return config.username ? `Discord (${config.username})` : "Discord"
      default:
        return "Configuration set"
    }
  }

  // Filter channels for current page display
  const getFilteredChannels = () => {
    let filtered = channels
    
    if (filters.type) {
      filtered = filtered.filter(c => c.type === filters.type)
    }
    
    if (filters.status) {
      const isActive = filters.status === "active"
      filtered = filtered.filter(c => c.is_active === isActive)
    }
    
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(c => 
        c.name.toLowerCase().includes(query) ||
        c.description?.toLowerCase().includes(query) ||
        c.type.toLowerCase().includes(query) ||
        c.created_by_name?.toLowerCase().includes(query)
      )
    }
    
    return filtered
  }

  const filteredChannels = getFilteredChannels()

  return (
    <div className="container mx-auto p-6 max-w-7xl space-y-6">
      {/* Header - Always Stable and Visible */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Notification Channels</h1>
          <p className="text-gray-600 mt-2">
            Manage notification delivery channels for alerts and system updates
          </p>
        </div>
        <div className="flex gap-2">
          <form onSubmit={handleSearchSubmit} className="flex-1 max-w-md">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                type="text"
                placeholder="Search channels..."
                value={searchQuery}
                onChange={handleSearchChange}
                className="pl-10"
              />
            </div>
          </form>
          <Button 
            onClick={refreshChannels} 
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
          <Link href="/notification_channels/create">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Channel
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

              {/* Type Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Channel Type
                </label>
                <select 
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={filters.type}
                  onChange={(e) => handleFilterChange('type', e.target.value)}
                >
                  <option value="">All Types</option>
                  <option value="slack">Slack</option>
                  <option value="email">Email</option>
                  <option value="gmail">Gmail</option>
                  <option value="outlook">Outlook</option>
                  <option value="microsoft">Microsoft Teams</option>
                  <option value="discord">Discord</option>
                  <option value="webhook">Webhook</option>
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
          {filteredChannels.length > 0 ? (
            <>
              Showing 1 to {Math.min(filteredChannels.length, pagination.limit)} of {pagination.total} notification channels
              {searchQuery && (
                <span className="ml-2">
                  matching "{searchQuery}"
                </span>
              )}
            </>
          ) : (
            searchQuery ? `No notification channels found matching "${searchQuery}"` : "No notification channels found"
          )}
        </div>
      )}

      {/* Table Section */}
      {error ? (
        <Card>
          <CardContent className="p-6">
            <div className="text-center">
              <XCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Error Loading Notification Channels</h3>
              <p className="text-red-600 mb-4">{error}</p>
              <Button onClick={refreshChannels} variant="outline">
                Try Again
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : filteredChannels.length === 0 && !loading ? (
        <Card>
          <CardContent className="p-6">
            <div className="text-center">
              <Bell className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {searchQuery ? `No notification channels found matching "${searchQuery}"` : "No notification channels found"}
              </h3>
              <p className="text-gray-500 mb-4">Get started by creating your first notification channel.</p>
              <Link href="/notification_channels/create">
                <Button>Create Channel</Button>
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
                  <TableHead><Bell className="h-4 w-4 text-gray-500" /></TableHead>
                  <TableHead>Channel</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Configuration</TableHead>
                  <TableHead>Created By</TableHead>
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
                        <div className="h-6 bg-gray-200 rounded w-20 animate-pulse"></div>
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
                        <div className="h-8 w-8 bg-gray-200 rounded animate-pulse"></div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  filteredChannels.map((channel) => {
                    const channelId = channel.id
                    const channelName = channel.name || "Unnamed Channel"
                    
                    return (
                      <TableRow key={channel.id} className="hover:bg-gray-50">
                        <TableCell>
                          <Bell className="h-4 w-4 text-gray-500" />
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-gray-900">{channelName}</span>
                            </div>
                            <p className="text-sm text-gray-500 line-clamp-2">
                              {channel.description || "No description provided"}
                            </p>
                            <p className="text-xs text-gray-400">
                              ID: {channelId}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          {getTypeDisplay(channel.type)}
                        </TableCell>
                        <TableCell>
                          {getStatusDisplay(channel)}
                        </TableCell>
                        <TableCell>
                          <span className="text-sm text-gray-600">
                            {getConfigurationSummary(channel)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <User className="h-3 w-3 text-gray-500" />
                            <span className="text-sm text-gray-600">
                              {channel.created_by_name || "System"}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 text-sm text-gray-600">
                            <Calendar className="h-4 w-4" />
                            {formatCreatedDate(channel.created_at)}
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
                              <Link href={`/notification_channels/${channelId}`}>
                                <DropdownMenuItem>
                                  <Eye className="h-4 w-4 mr-2" />
                                  View Details
                                </DropdownMenuItem>
                              </Link>
                              {channel.is_active && (
                                <DropdownMenuItem 
                                  onClick={() => handleTestChannel(channelId, channelName)}
                                >
                                  <Send className="h-4 w-4 mr-2" />
                                  Send Test
                                </DropdownMenuItem>
                              )}
                              <Link href={`/notification_channels/${channelId}/edit`}>
                                <DropdownMenuItem>
                                  <Edit className="h-4 w-4 mr-2" />
                                  Edit Channel
                                </DropdownMenuItem>
                              </Link>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem 
                                className="text-red-600"
                                onClick={() => handleDeleteChannel(channelId, channelName)}
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete Channel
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