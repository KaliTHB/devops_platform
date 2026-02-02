import { logger } from "@/lib/logger"
import { toError } from "../error-utils"

export interface AgentJob {
  id: string
  job_name: string
  agent_id: string
  agent_name: string
  status: string
  priority: string
  command: string
  output?: string
  error_output?: string
  exit_code?: number
  started_at?: string
  completed_at?: string
  created_at: string
  updated_at: string
}

export async function fetchAgentJobs(agentId: string): Promise<AgentJob[]> {
  try {
    logger.info("Fetching jobs for agent", { agentId })

    const response = await fetch(`/api/agents/${agentId}/jobs`)

    if (!response.ok) {
      throw new Error(`Failed to fetch agent jobs: ${response.status} ${response.statusText}`)
    }

    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error || "Failed to fetch agent jobs")
    }

    logger.info("Successfully fetched agent jobs", { agentId, count: data.jobs?.length || 0 })

    return data.jobs || []
  } catch (error) {
    logger.error("Error fetching agent jobs", toError(error), { agentId })
    throw error
  }
}

export async function createAgentJob(agentId: string, jobData: Partial<AgentJob>): Promise<AgentJob> {
  try {
    logger.info("Creating job for agent", { agentId, jobName: jobData.job_name })

    const response = await fetch(`/api/agents/${agentId}/jobs`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(jobData),
    })

    if (!response.ok) {
      throw new Error(`Failed to create agent job: ${response.status} ${response.statusText}`)
    }

    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error || "Failed to create agent job")
    }

    logger.info("Successfully created agent job", { agentId, jobId: data.job?.id })

    return data.job
  } catch (error) {
    logger.error("Error creating agent job", toError(error), { agentId })
    throw error
  }
}
