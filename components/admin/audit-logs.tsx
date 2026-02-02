"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  FileText,
  Search,
  Download,
  User,
  Server,
  Briefcase,
  Settings,
  Shield,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react"

interface AuditLog {
  id: string
  action: string
  resource: string
  user: string
  details: Record<string, any>
  ip_address?: string
  user_agent?: string
  severity: "info" | "warning" | "critical" | "error"
  timestamp: string
}

interface AuditLogsResponse {
  logs: AuditLog[]
  pagination: {
    page: number
    limit: number
    total: number
    pages: number
  }
}

interface AuditTypesConfig {
  resourceTypes: string[]
  logTypes: { value: string; label: string }[]
}

const actionIcons = {
  user_login: User,
  failed_login: AlertTriangle,
  job_created: Briefcase,
  job_deleted: Briefcase,
  agent_created: Server,
  agent_deleted: Server,
  settings_changed: Settings,
  permission_escalation: Shield,
}

const severityColors = {
  info: "bg-blue-100 text-blue-800",
  warning: "bg-yellow-100 text-yellow-800",
  critical: "bg-red-100 text-red-800",
  error: "bg-red-100 text-red-800",
}

export function AuditLogs() {
  const [data, setData] = useState<AuditLogsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [auditTypes, setAuditTypes] = useState<AuditTypesConfig>({
    resourceTypes: [],
    logTypes: [],
  })
  const [searchQuery, setSearchQuery] = useState("")
  const [severityFilter, setSeverityFilter] = useState("all")
  const [resourceFilter, setResourceFilter] = useState("all")
  const [logTypeFilter, setLogTypeFilter] = useState("all")
  const [currentPage, setCurrentPage] = useState(1)

  useEffect(() => {
    fetchAuditTypes()
    fetchAuditLogs()
  }, [currentPage, severityFilter, resourceFilter, logTypeFilter, searchQuery])

  const fetchAuditTypes = async () => {
    try {
      const response = await fetch("/api/config/audit-types")
      if (response.ok) {
        const types = await response.json()
        setAuditTypes(types)
      }
    } catch (error) {
      console.error("Failed to fetch audit types:", error)
      setAuditTypes({
        resourceTypes: ["Authentication", "Job Management", "Agent Management", "User Management", "System Settings"],
        logTypes: [
          { value: "security", label: "Security Monitoring" },
          { value: "compliance", label: "Compliance Monitoring" },
          { value: "application", label: "Application Monitoring" },
          { value: "performance", label: "Performance Monitoring" },
          { value: "system", label: "System Logging" },
        ],
      })
    }
  }

  const fetchAuditLogs = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: "20",
        ...(severityFilter !== "all" && { severity: severityFilter }),
        ...(resourceFilter !== "all" && { resource: resourceFilter }),
        ...(logTypeFilter !== "all" && { log_type: logTypeFilter }),
        ...(searchQuery && { search: searchQuery }),
      })

      const response = await fetch(`/api/security/audit-logs?${params}`)
      if (response.ok) {
        const result = await response.json()
        setData(result)
      }
    } catch (error) {
      console.error("Failed to fetch audit logs:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = (value: string) => {
    setSearchQuery(value)
    setCurrentPage(1)
  }

  const handleFilterChange = (type: "severity" | "resource" | "log_type", value: string) => {
    if (type === "severity") {
      setSeverityFilter(value)
    } else if (type === "resource") {
      setResourceFilter(value)
    } else if (type === "log_type") {
      setLogTypeFilter(value)
    }
    setCurrentPage(1)
  }

  const exportLogs = async () => {
    try {
      const params = new URLSearchParams({
        ...(severityFilter !== "all" && { severity: severityFilter }),
        ...(resourceFilter !== "all" && { resource: resourceFilter }),
        ...(logTypeFilter !== "all" && { log_type: logTypeFilter }),
        ...(searchQuery && { search: searchQuery }),
        export: "true",
      })

      const response = await fetch(`/api/security/audit-logs?${params}`)
      if (response.ok) {
        if (typeof window !== "undefined") {
          const blob = await response.blob()
          const url = window.URL.createObjectURL(blob)
          const a = document.createElement("a")
          a.href = url
          a.download = `audit-logs-${new Date().toISOString().split("T")[0]}.csv`
          document.body.appendChild(a)
          a.click()
          window.URL.revokeObjectURL(url)
          document.body.removeChild(a)
        }
      }
    } catch (error) {
      console.error("Failed to export logs:", error)
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Audit Logs ({data?.pagination.total || 0})
          </CardTitle>
          <Button variant="outline" size="sm" onClick={exportLogs}>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search audit logs..."
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={logTypeFilter} onValueChange={(value) => handleFilterChange("log_type", value)}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="Filter by log type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Log Types</SelectItem>
              {auditTypes.logTypes.map((logType) => (
                <SelectItem key={logType.value} value={logType.value}>
                  {logType.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={severityFilter} onValueChange={(value) => handleFilterChange("severity", value)}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="Filter by severity" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Severity</SelectItem>
              <SelectItem value="info">Info</SelectItem>
              <SelectItem value="warning">Warning</SelectItem>
              <SelectItem value="critical">Critical</SelectItem>
              <SelectItem value="error">Error</SelectItem>
            </SelectContent>
          </Select>
          <Select value={resourceFilter} onValueChange={(value) => handleFilterChange("resource", value)}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="Filter by resource" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Resources</SelectItem>
              {auditTypes.resourceTypes.map((resourceType) => (
                <SelectItem key={resourceType} value={resourceType}>
                  {resourceType}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Audit Log List */}
        {loading ? (
          <div className="space-y-2">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="h-20 bg-gray-200 rounded-lg"></div>
              </div>
            ))}
          </div>
        ) : (
          <ScrollArea className="h-96">
            <div className="space-y-2">
              {data?.logs.map((log) => {
                const Icon = actionIcons[log.action as keyof typeof actionIcons] || FileText

                return (
                  <div key={log.id} className="flex items-start gap-3 p-3 border rounded-lg hover:bg-gray-50">
                    <Icon className="h-4 w-4 text-gray-500 mt-1 flex-shrink-0" />

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-gray-900">{log.action.replace(/_/g, " ")}</span>
                        <Badge className={severityColors[log.severity]} variant="secondary">
                          {log.severity}
                        </Badge>
                      </div>

                      <div className="text-sm text-gray-600 mb-2">
                        <span className="font-medium">{log.resource}</span> by {log.user}
                        {log.ip_address && <span className="ml-2 text-xs text-gray-500">IP: {log.ip_address}</span>}
                      </div>

                      {log.details && Object.keys(log.details).length > 0 && (
                        <div className="text-xs text-gray-500 mb-2">
                          {Object.entries(log.details)
                            .slice(0, 3)
                            .map(([key, value]) => (
                              <span key={key} className="mr-3">
                                {key}: {String(value)}
                              </span>
                            ))}
                        </div>
                      )}

                      <div className="text-xs text-gray-400">{new Date(log.timestamp).toLocaleString()}</div>
                    </div>
                  </div>
                )
              })}
            </div>
          </ScrollArea>
        )}

        {data?.logs.length === 0 && !loading && (
          <div className="text-center py-8">
            <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">No audit logs found matching your criteria</p>
          </div>
        )}

        {/* Pagination */}
        {data && data.pagination.pages > 1 && (
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-500">
              Showing {(data.pagination.page - 1) * data.pagination.limit + 1} to{" "}
              {Math.min(data.pagination.page * data.pagination.limit, data.pagination.total)} of {data.pagination.total}{" "}
              results
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
              <span className="text-sm">
                Page {currentPage} of {data.pagination.pages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((prev) => Math.min(data.pagination.pages, prev + 1))}
                disabled={currentPage === data.pagination.pages}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
