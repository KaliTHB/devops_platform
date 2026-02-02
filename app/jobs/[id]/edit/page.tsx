"use client"

import { useAuth } from "@/components/providers/auth-provider"
import { JobDetails } from "@/components/jobs/job-details"
import { JobExecutionHistory } from "@/components/jobs/job-execution-history"
import { JobLogs } from "@/components/jobs/job-logs"
import { useParams, useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"

// Define the Job interface to match JobDetails expectations
interface Job {
  id: string
  job_name: string
  description: string
  command: string
  agent_id: string
  agent_name?: string
  status: "pending" | "running" | "completed" | "failed" | "cancelled"
  priority: "critical" | "high" | "medium" | "low"
  lastRun: string | null
  nextRun: string | null
  duration: string | null
  exitCode: number | null
  createdBy: string
  createdAt: string
  isScheduled: boolean
  cronPattern?: string
  timezone?: string
  tags?: string[]
  timeout: number
  retries: number
}

export default function JobPage() {
  const { user, isLoading: authLoading } = useAuth()
  const router = useRouter()
  const params = useParams()
  const [job, setJob] = useState<Job | undefined>(undefined)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | undefined>(undefined)

  const jobId = params.id as string

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login")
      return
    }

    if (user && jobId) {
      // Mock data - in real app, fetch from API
      const mockJob: Job = {
        id: jobId,
        job_name: "Database Backup", //  Correct property name
        description: "Daily backup of production database",
        command: "pg_dump -h localhost -U postgres production_db > /backups/db_$(date +%Y%m%d).sql",
        agent_id: "db-server-01", //  Correct property name
        agent_name: "Database Server 01", //  Added for display
        status: "completed",
        priority: "high",
        lastRun: "2024-01-15T10:30:00Z",
        nextRun: "2024-01-16T10:30:00Z",
        duration: "2m 34s",
        exitCode: 0,
        createdBy: "admin@company.com",
        createdAt: "2024-01-10T09:00:00Z",
        isScheduled: true,
        cronPattern: "0 10 * * *",
        timezone: "UTC",
        tags: ["backup", "database", "daily"],
        timeout: 300,
        retries: 3,
      }

      // Simulate API call
      setTimeout(() => {
        if (jobId === "1" || jobId) {
          setJob(mockJob)
        } else {
          setError("Job not found")
        }
        setIsLoading(false)
      }, 1000)
    }
  }, [user, authLoading, router, jobId])

  if (authLoading || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading job...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  if (error || !job) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/jobs">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Jobs
            </Button>
          </Link>
        </div>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <p className="text-red-600 font-medium">Error: {error || "Job not found"}</p>
              <p className="text-gray-500 mt-2">The job you're looking for could not be found.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Breadcrumb navigation */}
      <div className="flex items-center gap-4">
        <Link href="/jobs">
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Jobs
          </Button>
        </Link>
        <div className="flex items-center space-x-2 text-sm text-gray-500">
          <span>Jobs</span>
          <span>/</span>
          <span className="text-gray-900">{job.job_name}</span>
        </div>
      </div>

      {/* Main job details */}
      <JobDetails job={job} />
      
      {/* Secondary information in grid layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <JobExecutionHistory jobId={job.id} />
        <JobLogs jobId={job.id} />
      </div>
    </div>
  )
}