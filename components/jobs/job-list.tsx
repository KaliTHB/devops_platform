"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Pagination } from "@/components/ui/pagination"
import {
  Briefcase,
  Play,
  Square,
  RotateCcw,
  Edit,
  Trash2,
  MoreHorizontal,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Calendar,
  Server,
} from "lucide-react"
import Link from "next/link"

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
  is_scheduled: boolean
  created_at: string
  updated_at: string
  created_by?: string
}

const statusConfig = {
  pending: { icon: Clock, color: "bg-yellow-100 text-yellow-800" },
  running: { icon: Play, color: "bg-blue-100 text-blue-800" },
  completed: { icon: CheckCircle, color: "bg-green-100 text-green-800" },
  failed: { icon: XCircle, color: "bg-red-100 text-red-800" },
  cancelled: { icon: AlertCircle, color: "bg-gray-100 text-gray-800" },
}

const priorityColors = {
  critical: "bg-red-100 text-red-800",
  high: "bg-orange-100 text-orange-800",
  medium: "bg-yellow-100 text-yellow-800",
  low: "bg-gray-100 text-gray-800",
}

export function JobList() {
  const [selectedJobs, setSelectedJobs] = useState<string[]>([])
  const [currentPage, setCurrentPage] = useState(1)
  const [jobs, setJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const itemsPerPage = 8

  const fetchJobs = async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch("/api/jobs")
      if (!response.ok) {
        throw new Error(`Failed to fetch jobs: ${response.statusText}`)
      }

      const data = await response.json()
      setJobs(Array.isArray(data.jobs) ? data.jobs : [])
    } catch (error) {
      console.error("Failed to fetch jobs:", error)
      setError(error instanceof Error ? error.message : "Failed to fetch jobs")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchJobs()
  }, [])

  const toggleJob = (jobId: string) => {
    setSelectedJobs((prev) => {
      const safePrev = prev || []
      return safePrev.includes(jobId) ? safePrev.filter((id) => id !== jobId) : [...safePrev, jobId]
    })
  }

  const safeJobs = jobs || []
  const safeSelectedJobs = selectedJobs || []
  const totalPages = Math.ceil(safeJobs.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const paginatedJobs = safeJobs.slice(startIndex, endIndex)

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
    setSelectedJobs([])
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex items-center gap-2 text-gray-600">
          <Briefcase className="h-5 w-5 animate-pulse" />
          Loading jobs...
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <div className="text-red-600 mb-4">{error}</div>
        <Button onClick={fetchJobs} variant="outline">
          Try Again
        </Button>
      </div>
    )
  }

  if (safeJobs.length === 0 && !loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <Briefcase className="h-12 w-12 text-gray-400 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">No jobs found</h3>
        <p className="text-gray-500 mb-4">Get started by creating your first job.</p>
        <Link href="/jobs/create">
          <Button>Create Job</Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {safeSelectedJobs.length > 0 && (
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">
              {safeSelectedJobs.length} job{safeSelectedJobs.length > 1 ? "s" : ""} selected
            </span>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm">
                <Play className="h-4 w-4 mr-2" />
                Run Selected
              </Button>
              <Button variant="outline" size="sm">
                <Square className="h-4 w-4 mr-2" />
                Stop Selected
              </Button>
              <Button variant="outline" size="sm">
                <Trash2 className="h-4 w-4 mr-2" />
                Delete Selected
              </Button>
            </div>
          </div>
        </Card>
      )}

      <div className="space-y-4">
        {(paginatedJobs || []).map((job) => {
          const StatusIcon = statusConfig[job.status].icon
          return (
            <Card key={job.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={safeSelectedJobs.includes(job.id)}
                      onChange={() => toggleJob(job.id)}
                      className="mt-1 rounded border-gray-300"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Briefcase className="h-4 w-4 text-gray-500" />
                        <h3 className="font-semibold text-gray-900">{job.job_name}</h3>
                        <div className="flex items-center gap-2">
                          <Badge className={priorityColors[job.priority]}>{job.priority}</Badge>
                          <Badge className={statusConfig[job.status].color}>
                            <StatusIcon className="h-3 w-3 mr-1" />
                            {job.status}
                          </Badge>
                          {job.is_scheduled && (
                            <Badge variant="outline">
                              <Calendar className="h-3 w-3 mr-1" />
                              Scheduled
                            </Badge>
                          )}
                        </div>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">{job.description || "No description"}</p>
                      <div className="flex items-center gap-4 text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <Server className="h-3 w-3" />
                          {job.agent_name || "Unknown Agent"}
                        </span>
                        {job.client_name && <span>Client: {job.client_name}</span>}
                        <span>Created: {new Date(job.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem>
                        <Play className="h-4 w-4 mr-2" />
                        Run Now
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href={`/jobs/${job.id}`}>
                          <span className="flex items-center">
                            <Briefcase className="h-4 w-4 mr-2" />
                            View Details
                          </span>
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href={`/jobs/${job.id}/edit`}>
                          <span className="flex items-center">
                            <Edit className="h-4 w-4 mr-2" />
                            Edit Job
                          </span>
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        <RotateCcw className="h-4 w-4 mr-2" />
                        Clone Job
                      </DropdownMenuItem>
                      <DropdownMenuItem className="text-red-600">
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete Job
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                <div className="bg-gray-50 rounded-md p-3 mb-4">
                  <code className="text-sm text-gray-800 font-mono">
                    {job.command.length > 100 ? `${job.command.substring(0, 100)}...` : job.command}
                  </code>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500">Last Run:</span>
                    <p className="font-medium">{job.last_run ? new Date(job.last_run).toLocaleString() : "Never"}</p>
                  </div>
                  <div>
                    <span className="text-gray-500">Next Run:</span>
                    <p className="font-medium">
                      {job.next_run ? new Date(job.next_run).toLocaleString() : "Not scheduled"}
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-500">Duration:</span>
                    <p className="font-medium">{job.duration || "N/A"}</p>
                  </div>
                  <div>
                    <span className="text-gray-500">Exit Code:</span>
                    <p
                      className={`font-medium ${
                        job.exit_code === 0 ? "text-green-600" : job.exit_code !== null ? "text-red-600" : ""
                      }`}
                    >
                      {job.exit_code !== null ? job.exit_code : "N/A"}
                    </p>
                  </div>
                </div>

                <div className="flex gap-2 mt-4 pt-4 border-t">
                  <Button variant="outline" size="sm">
                    <Play className="h-3 w-3 mr-1" />
                    Run
                  </Button>
                  <Link href={`/jobs/${job.id}`}>
                    <Button variant="outline" size="sm">
                      View Details
                    </Button>
                  </Link>
                  <Link href={`/jobs/${job.id}/edit`}>
                    <Button variant="outline" size="sm">
                      <Edit className="h-3 w-3 mr-1" />
                      Edit
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {safeJobs.length > 10 && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={handlePageChange}
          itemsPerPage={itemsPerPage}
          totalItems={safeJobs.length}
        />
      )}
    </div>
  )
}
