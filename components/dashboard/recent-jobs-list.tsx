"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Briefcase, Clock, CheckCircle, XCircle, Play, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react"
import Link from "next/link"
import { DataErrorBoundary } from "@/components/error-boundary/data-error-boundary"
import { useEffect, useState, useCallback } from "react"

interface Job {
  id: string
  job_name: string
  agent_id: string
  agent_name: string
  status: "completed" | "running" | "failed" | "pending"
  duration: string
  startedAt: string
  priority: "high" | "medium" | "low"
}

interface RecentJobsListProps {
  autoRefresh?: boolean
  refreshTrigger?: number
}

const statusConfig = {
  completed: { icon: CheckCircle, color: "bg-green-100 text-green-800" },
  running: { icon: Play, color: "bg-blue-100 text-blue-800" },
  failed: { icon: XCircle, color: "bg-red-100 text-red-800" },
  pending: { icon: Clock, color: "bg-yellow-100 text-yellow-800" },
}

const priorityColors = {
  high: "bg-red-100 text-red-800",
  medium: "bg-yellow-100 text-yellow-800",
  low: "bg-gray-100 text-gray-800",
}

export function RecentJobsList({ 
  autoRefresh = false, // Changed default to false
  refreshTrigger = 0 
}: RecentJobsListProps) {
  const [jobs, setJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState(0)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const itemsPerPage = 5

  const fetchJobs = useCallback(async () => {
    try {
      setError(null)
      const response = await fetch("/api/dashboard/jobs")
      if (!response.ok) throw new Error("Failed to fetch jobs")

      const data = await response.json()
      const limitedJobs = data.slice(-50) // Get last 50 jobs
      setJobs(limitedJobs)
      setLastUpdated(new Date())
    } catch (err) {
      console.error("Error fetching jobs:", err)
      setError(err instanceof Error ? err.message : "Failed to fetch jobs")
      setJobs([])
    } finally {
      setLoading(false)
    }
  }, [])

  // Initial fetch
  useEffect(() => {
    fetchJobs()
  }, [fetchJobs])

  // Auto-refresh setup (only if enabled)
  useEffect(() => {
    if (!autoRefresh) return

    const interval = setInterval(() => {
      fetchJobs()
    }, 30000) // 30 seconds

    return () => clearInterval(interval)
  }, [autoRefresh, fetchJobs])

  // Manual refresh trigger
  useEffect(() => {
    if (refreshTrigger > 0) {
      setLoading(true)
      fetchJobs()
    }
  }, [refreshTrigger, fetchJobs])

  const handleRefresh = () => {
    setLoading(true)
    fetchJobs()
  }

  const totalPages = Math.ceil(jobs.length / itemsPerPage)
  const startIndex = currentPage * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const currentJobs = jobs.slice(startIndex, endIndex)

  const goToNextPage = () => {
    setCurrentPage((prev) => (prev + 1) % totalPages)
  }

  const goToPrevPage = () => {
    setCurrentPage((prev) => (prev - 1 + totalPages) % totalPages)
  }

  if (loading && jobs.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Briefcase className="h-5 w-5" />
            Recent Jobs
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 overflow-hidden">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex-shrink-0 w-80 p-4 border rounded-lg animate-pulse">
                <div className="flex items-center gap-3 mb-3">
                  <div className="h-4 w-4 bg-gray-200 rounded"></div>
                  <div>
                    <div className="h-4 bg-gray-200 rounded w-32 mb-1"></div>
                    <div className="h-3 bg-gray-200 rounded w-24"></div>
                  </div>
                </div>
                <div className="flex justify-between items-center">
                  <div className="h-3 bg-gray-200 rounded w-16"></div>
                  <div className="flex gap-2">
                    <div className="h-6 bg-gray-200 rounded w-16"></div>
                    <div className="h-6 bg-gray-200 rounded w-20"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <DataErrorBoundary dataType="Recent Jobs List">
      <Card className="h-[400px]">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Briefcase className="h-5 w-5" />
            Recent Jobs ({jobs.length})
          </CardTitle>
          <div className="flex items-center gap-2">
            {totalPages > 1 && (
              <div className="flex items-center gap-2 mr-4">
                <Button variant="outline" size="sm" onClick={goToPrevPage} disabled={totalPages <= 1}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-sm text-gray-500">
                  {currentPage + 1} / {totalPages}
                </span>
                <Button variant="outline" size="sm" onClick={goToNextPage} disabled={totalPages <= 1}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}
            {lastUpdated && (
              <span className="text-xs text-gray-500 mr-2">
                Last updated: {lastUpdated.toLocaleTimeString()}
              </span>
            )}
            <Button onClick={handleRefresh} variant="outline" size="sm" disabled={loading}>
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
            <Link href="/jobs">
              <Button variant="outline" size="sm">
                View All Jobs
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent className="h-full overflow-hidden">
          {error ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <XCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
                <p className="text-red-600 mb-4">Failed to load recent jobs</p>
                <p className="text-sm text-gray-500 mb-4">{error}</p>
                <Button onClick={handleRefresh} variant="outline" size="sm">
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Try Again
                </Button>
              </div>
            </div>
          ) : jobs.length === 0 ? (
            <div className="flex items-center justify-center h-full text-gray-500">
              <div className="text-center">
                <Briefcase className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="font-medium text-gray-900 mb-1">No Recent Jobs</p>
                <p className="text-sm text-gray-500">Jobs will appear here once they are executed</p>
              </div>
            </div>
          ) : (
            /* Converted to horizontal scrollable layout */
            <div className="flex gap-4 h-full overflow-hidden">
              {currentJobs.map((job) => {
                const StatusIcon = statusConfig[job.status].icon
                return (
                  <div
                    key={job.id}
                    className="flex-shrink-0 w-80 p-4 border rounded-lg hover:bg-gray-50 transition-colors bg-white"
                  >
                    <div className="flex items-center gap-3 mb-4">
                      <StatusIcon
                        className={`h-5 w-5 ${
                          job.status === "completed"
                            ? "text-green-600"
                            : job.status === "running"
                              ? "text-blue-600"
                              : job.status === "failed"
                                ? "text-red-600"
                                : "text-yellow-600"
                        }`}
                      />
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-gray-900 truncate">{job.job_name}</h3>
                        <p className="text-sm text-gray-500 truncate">on {job.agent_name}</p>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-gray-500">Duration:</span>
                        <span className="font-medium text-gray-900">{job.duration}</span>
                      </div>

                      <div className="flex justify-between items-center text-sm">
                        <span className="text-gray-500">Started:</span>
                        <span className="text-gray-600">{job.startedAt}</span>
                      </div>

                      <div className="flex justify-between items-center">
                        <Badge className={priorityColors[job.priority]} variant="secondary">
                          {job.priority}
                        </Badge>
                        <Badge className={statusConfig[job.status].color} variant="secondary">
                          {job.status}
                        </Badge>
                      </div>
                    </div>
                  </div>
                )
              })}

              {currentJobs.length < itemsPerPage &&
                Array.from({ length: itemsPerPage - currentJobs.length }).map((_, i) => (
                  <div key={`empty-${i}`} className="flex-shrink-0 w-80 opacity-30">
                    <div className="h-full border-2 border-dashed border-gray-200 rounded-lg flex items-center justify-center">
                      <span className="text-gray-400 text-sm">No more jobs</span>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </CardContent>
      </Card>
    </DataErrorBoundary>
  )
}