import { logger } from "@/lib/logger"
import { toError } from "../error-utils"

export interface JobExecution {
  id: string
  job_id: string
  job_name: string
  agent_id: string
  agent_name: string
  status: "pending" | "running" | "completed" | "failed"
  command: string
  output?: string
  error_output?: string
  exit_code?: number
  started_at: string
  completed_at?: string
  duration?: number
  created_at: string
  // Add any other properties used in the component
  startTime?: string
  agent?: string
  exitCode?: number | null
}

export async function fetchJobExecutions(jobId?: string, agentId?: string): Promise<JobExecution[]> {
  try {
    logger.info("Fetching job executions", { jobId, agentId })

    const params = new URLSearchParams()
    if (jobId) params.append("job_id", jobId)
    if (agentId) params.append("agent_id", agentId)

    const response = await fetch(`/api/job-executions?${params.toString()}`)

    if (!response.ok) {
      throw new Error(`Failed to fetch job executions: ${response.status} ${response.statusText}`)
    }

    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error || "Failed to fetch job executions")
    }

    logger.info("Successfully fetched job executions", {
      jobId,
      agentId,
      count: data.executions?.length || 0,
    })

    return data.executions || []
  } catch (error) {
    logger.error("Error fetching job executions", toError(error), { jobId, agentId })
    throw error
  }
}

export async function getJobExecutionDetails(executionId: string): Promise<JobExecution> {
  try {
    logger.info("Fetching job execution details", { executionId })

    const response = await fetch(`/api/job-executions/${executionId}`)

    if (!response.ok) {
      throw new Error(`Failed to fetch job execution: ${response.status} ${response.statusText}`)
    }

    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error || "Failed to fetch job execution")
    }

    logger.info("Successfully fetched job execution details", { executionId })

    return data.execution
  } catch (error) {
    logger.error("Error fetching job execution details", toError(error), { executionId })
    throw error
  }
}

export async function cancelJobExecution(executionId: string): Promise<void> {
  try {
    logger.info("Cancelling job execution", { executionId })

    const response = await fetch(`/api/job-executions/${executionId}/cancel`, {
      method: "POST",
    })

    if (!response.ok) {
      throw new Error(`Failed to cancel job execution: ${response.status} ${response.statusText}`)
    }

    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error || "Failed to cancel job execution")
    }

    logger.info("Successfully cancelled job execution", { executionId })
  } catch (error) {
    logger.error("Error cancelling job execution", toError(error), { executionId })
    throw error
  }
}
