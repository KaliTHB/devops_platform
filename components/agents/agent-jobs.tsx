"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { 
  Play, 
  Square, 
  Clock, 
  CheckCircle, 
  XCircle, 
  RefreshCw,
  Calendar,
  Activity,
  AlertCircle
} from "lucide-react"
import { useEffect, useState } from "react"

interface AgentJobsProps {
  agentId: string
}

interface Job {
  id: string
  name: string
  type: string
  description: string
  status: string
  execution_status: string
  cron_schedule: string
  schedule_active: boolean
  next_run: string | null
  execution_count: number
  created_at: string
  updated_at: string
  client_name: string
  parameters: Record<string, any>
  last_execution: {
    status: string
    started_at: string | null
    completed_at: string | null
    duration: string | null
    output: string | null
    error: string | null
  }
}

interface ApiResponse {
  success: boolean
  agent: {
    id: string
    name: string
    client: string
  }
  jobs: Job[]
  pagination: {
    total: number
    limit: number
    offset: number
    has_more: boolean
  }
}

export function AgentJobs({ agentId }: AgentJobsProps) {
  const [jobs, setJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<string>('all')

  const fetchJobs = async (status: string = 'all') => {
    try {
      setLoading(true)
      setError(null)
      
      console.log(` Fetching jobs for agent ${agentId}, status: ${status}`)
      
      const url = `/api/agents/${agentId}/jobs${status !== 'all' ? `?status=${status}` : ''}&limit=10`
      const response = await fetch(url)
      
      if (!response.ok) {
        throw new Error(`Failed to fetch jobs: ${response.status} ${response.statusText}`)
      }
      
      const data: ApiResponse = await response.json()
      
      if (!data.success) {
        throw new Error('API returned unsuccessful response')
      }
      
      console.log(' Jobs fetched successfully:', {
        count: data.jobs.length,
        total: data.pagination.total
      })
      
      setJobs(data.jobs)
      
    } catch (err) {
      console.error(' Error fetching jobs:', err)
      setError(err instanceof Error ? err.message : 'Failed to load jobs')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchJobs(statusFilter)
  }, [agentId, statusFilter])

  const getStatusIcon = (executionStatus: string) => {
    switch (executionStatus) {
      case "success":
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case "failed":
        return <XCircle className="h-4 w-4 text-red-600" />
      case "running":
        return <Play className="h-4 w-4 text-blue-600" />
      case "pending":
        return <Clock className="h-4 w-4 text-yellow-600" />
      case "never_run":
        return <AlertCircle className="h-4 w-4 text-gray-400" />
      default:
        return <Clock className="h-4 w-4 text-gray-400" />
    }
  }

  const getStatusVariant = (executionStatus: string): "default" | "secondary" | "destructive" | "outline" => {
    switch (executionStatus) {
      case "success":
        return "secondary"
      case "failed":
        return "destructive"
      case "running":
        return "default"
      case "pending":
        return "outline"
      default:
        return "outline"
    }
  }

  const formatDuration = (duration: string | null): string => {
    if (!duration) return "-"
    
    const seconds = parseInt(duration)
    if (isNaN(seconds)) return duration
    
    if (seconds < 60) return `${seconds}s`
    
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = seconds % 60
    
    if (minutes < 60) return `${minutes}m ${remainingSeconds}s`
    
    const hours = Math.floor(minutes / 60)
    const remainingMinutes = minutes % 60
    return `${hours}h ${remainingMinutes}m`
  }

  const formatLastExecution = (job: Job): string => {
    if (!job.last_execution.started_at) {
      return "Never executed"
    }
    
    const date = new Date(job.last_execution.started_at)
    return date.toLocaleDateString() + " " + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  if (loading && jobs.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Agent Jobs</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center justify-between p-3 border rounded-lg animate-pulse">
                <div className="flex items-center gap-3">
                  <div className="h-4 w-4 bg-gray-200 rounded" />
                  <div>
                    <div className="h-4 w-32 bg-gray-200 rounded mb-2" />
                    <div className="h-3 w-48 bg-gray-200 rounded" />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-6 w-16 bg-gray-200 rounded" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-red-600">Jobs Error</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-red-600 mb-4">{error}</p>
          <Button 
            onClick={() => fetchJobs(statusFilter)} 
            disabled={loading}
            size="sm"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Retry
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Agent Jobs ({jobs.length})</CardTitle>
          <div className="flex items-center gap-2">
            <div className="flex rounded-md overflow-hidden border">
              {[
                { value: 'all', label: 'All' },
                { value: 'active', label: 'Active' },
                { value: 'completed', label: 'Completed' },
                { value: 'failed', label: 'Failed' }
              ].map((status) => (
                <Button
                  key={status.value}
                  variant={statusFilter === status.value ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setStatusFilter(status.value)}
                  className="rounded-none text-xs"
                >
                  {status.label}
                </Button>
              ))}
            </div>
            <Button
              onClick={() => fetchJobs(statusFilter)}
              disabled={loading}
              size="sm"
              variant="outline"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {jobs.length === 0 ? (
            <div className="text-center py-8">
              <Activity className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Jobs Found</h3>
              <p className="text-sm text-gray-500">
                {statusFilter === 'all' 
                  ? 'This agent has no jobs configured.' 
                  : `No ${statusFilter} jobs found for this agent.`
                }
              </p>
            </div>
          ) : (
            jobs.map((job) => (
              <div key={job.id} className="flex items-start justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors">
                <div className="flex items-start gap-3 flex-1">
                  {getStatusIcon(job.execution_status)}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="font-medium truncate">{job.name}</div>
                      <Badge variant="outline" className="text-xs">{job.type}</Badge>
                    </div>
                    
                    {job.description && (
                      <div className="text-sm text-gray-600 mb-2 truncate">{job.description}</div>
                    )}
                    
                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        Last: {formatLastExecution(job)}
                      </span>
                      
                      {job.last_execution.duration && (
                        <span>Duration: {formatDuration(job.last_execution.duration)}</span>
                      )}
                      
                      <span>Runs: {job.execution_count}</span>
                      
                      {job.cron_schedule && (
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {job.schedule_active ? 'Scheduled' : 'Paused'}
                        </span>
                      )}
                    </div>
                    
                    {job.last_execution.error && (
                      <div className="text-xs text-red-600 mt-2 p-2 bg-red-50 rounded truncate">
                        Error: {job.last_execution.error}
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center gap-2 ml-4">
                  <Badge variant={getStatusVariant(job.execution_status)} className="text-xs">
                    {job.execution_status === 'never_run' ? 'Never Run' : 
                     job.execution_status.charAt(0).toUpperCase() + job.execution_status.slice(1)}
                  </Badge>
                  
                  {job.execution_status === "running" && (
                    <Button size="sm" variant="outline" className="h-6 w-6 p-0">
                      <Square className="h-3 w-3" />
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  )
}