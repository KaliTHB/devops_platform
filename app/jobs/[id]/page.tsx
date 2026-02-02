import { requireAuth } from "@/lib/auth-actions"
import { JobDetails } from "@/components/jobs/job-details"
import { JobExecutionHistory } from "@/components/jobs/job-execution-history"
import { JobLogs } from "@/components/jobs/job-logs"
import { notFound } from "next/navigation"

interface JobPageProps {
  params: {
    id: string
  }
}

export default async function JobPage({ params }: JobPageProps) {
  await requireAuth()

  // FIXED: Updated job object with correct property names
  const job = {
    id: params.id,
    job_name: "Database Backup", //  CHANGED from 'name' to 'job_name'
    description: "Daily backup of production database",
    command: "pg_dump -h localhost -U postgres production_db > /backups/db_$(date +%Y%m%d).sql",
    agent_id: "db-server-01", //  CHANGED from 'agent' to 'agent_id'
    agent_name: "Database Server 01", //  ADDED agent_name for display
    status: "completed" as const,
    priority: "high" as const,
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

  if (!job) {
    notFound()
  }

  return (
    <div className="space-y-6">
      <JobDetails job={job} />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <JobExecutionHistory jobId={job.id} />
        <JobLogs jobId={job.id} />
      </div>
    </div>
  )
}