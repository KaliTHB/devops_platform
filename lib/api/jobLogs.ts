import { logger } from "@/lib/logger"
import { toError } from "@/lib/error-utils"

export interface JobLog {
  id: string
  job_id: string
  execution_id?: string
  level: "debug" | "info" | "warn" | "error"
  message: string
  timestamp: string
  metadata?: Record<string, any>
}

export async function fetchJobLogs(
  jobId: string,
  options?: {
    executionId?: string
    level?: string
    limit?: number
    offset?: number
  },
): Promise<{ logs: JobLog[]; total: number }> {
  try {
    logger.info("Fetching job logs", { jobId, ...options })

    const params = new URLSearchParams()
    params.append("job_id", jobId)

    if (options?.executionId) params.append("execution_id", options.executionId)
    if (options?.level) params.append("level", options.level)
    if (options?.limit) params.append("limit", options.limit.toString())
    if (options?.offset) params.append("offset", options.offset.toString())

    const response = await fetch(`/api/job-logs?${params.toString()}`)

    if (!response.ok) {
      throw new Error(`Failed to fetch job logs: ${response.status} ${response.statusText}`)
    }

    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error || "Failed to fetch job logs")
    }

    logger.info("Successfully fetched job logs", {
      jobId,
      count: data.logs?.length || 0,
      total: data.total || 0,
    })

    return {
      logs: data.logs || [],
      total: data.total || 0,
    }
  } catch (error) {
    logger.error("Error fetching job logs", toError(error), { jobId })
    throw error
  }
}

export async function streamJobLogs(
  jobId: string,
  onLog: (log: JobLog) => void,
  onError?: (error: Error) => void,
): Promise<() => void> {
  try {
    logger.info("Starting job log stream", { jobId })

    const eventSource = new EventSource(`/api/job-logs/stream?job_id=${jobId}`)

    eventSource.onmessage = (event) => {
      try {
        const log: JobLog = JSON.parse(event.data)
        onLog(log)
      } catch (error) {
        logger.error("Error parsing job log stream data", toError(error))
        onError?.(new Error("Failed to parse log data"))
      }
    }

    eventSource.onerror = (event) => {
      logger.error("Job log stream error", toError(event))
      onError?.(new Error("Log stream connection error"))
    }

    // Return cleanup function
    return () => {
      logger.info("Closing job log stream", { jobId })
      eventSource.close()
    }
  } catch (error) {
    logger.error("Error starting job log stream", toError(error), { jobId })
    throw error
  }
}

export async function clearJobLogs(jobId: string, executionId?: string): Promise<void> {
  try {
    logger.info("Clearing job logs", { jobId, executionId })

    const params = new URLSearchParams()
    params.append("job_id", jobId)
    if (executionId) params.append("execution_id", executionId)

    const response = await fetch(`/api/job-logs?${params.toString()}`, {
      method: "DELETE",
    })

    if (!response.ok) {
      throw new Error(`Failed to clear job logs: ${response.status} ${response.statusText}`)
    }

    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error || "Failed to clear job logs")
    }

    logger.info("Successfully cleared job logs", { jobId, executionId })
  } catch (error) {
    logger.error("Error clearing job logs", toError(error), { jobId })
    throw error
  }
}
