export interface ProgressStep {
  id: string
  title: string
  description: string
  status: "pending" | "running" | "completed" | "failed"
  startTime?: Date
  endTime?: Date
  duration?: number
  error?: string
  details?: string[]
  subSteps?: ProgressStep[]
}

export interface ProgressSession {
  id: string
  title: string
  description: string
  steps: ProgressStep[]
  startTime: Date
  endTime?: Date
  status: "running" | "completed" | "failed"
  totalSteps: number
  completedSteps: number
  failedSteps: number
}

export class ProgressTracker {
  private sessions: Map<string, ProgressSession> = new Map()
  private callbacks: Map<string, (session: ProgressSession) => void> = new Map()

  createSession(
    id: string,
    title: string,
    description: string,
    steps: Omit<ProgressStep, "status" | "startTime" | "endTime" | "duration">[],
  ): ProgressSession {
    const session: ProgressSession = {
      id,
      title,
      description,
      steps: steps.map((step) => ({
        ...step,
        status: "pending",
        details: [],
      })),
      startTime: new Date(),
      status: "running",
      totalSteps: steps.length,
      completedSteps: 0,
      failedSteps: 0,
    }

    this.sessions.set(id, session)
    this.notifyCallbacks(id)
    return session
  }

  startStep(sessionId: string, stepId: string): void {
    const session = this.sessions.get(sessionId)
    if (!session) return

    const step = session.steps.find((s) => s.id === stepId)
    if (!step) return

    step.status = "running"
    step.startTime = new Date()
    step.details = step.details || []

    this.notifyCallbacks(sessionId)
  }

  addStepDetail(sessionId: string, stepId: string, detail: string): void {
    const session = this.sessions.get(sessionId)
    if (!session) return

    const step = session.steps.find((s) => s.id === stepId)
    if (!step) return

    step.details = step.details || []
    step.details.push(`${new Date().toLocaleTimeString()}: ${detail}`)

    this.notifyCallbacks(sessionId)
  }

  completeStep(sessionId: string, stepId: string, details?: string): void {
    const session = this.sessions.get(sessionId)
    if (!session) return

    const step = session.steps.find((s) => s.id === stepId)
    if (!step) return

    step.status = "completed"
    step.endTime = new Date()
    if (step.startTime) {
      step.duration = step.endTime.getTime() - step.startTime.getTime()
    }

    if (details) {
      step.details = step.details || []
      step.details.push(`${new Date().toLocaleTimeString()}: ${details}`)
    }

    session.completedSteps++

    // Check if all steps are completed
    if (session.completedSteps === session.totalSteps) {
      session.status = "completed"
      session.endTime = new Date()
    }

    this.notifyCallbacks(sessionId)
  }

  failStep(sessionId: string, stepId: string, error: string, details?: string): void {
    const session = this.sessions.get(sessionId)
    if (!session) return

    const step = session.steps.find((s) => s.id === stepId)
    if (!step) return

    step.status = "failed"
    step.endTime = new Date()
    step.error = error
    if (step.startTime) {
      step.duration = step.endTime.getTime() - step.startTime.getTime()
    }

    if (details) {
      step.details = step.details || []
      step.details.push(`${new Date().toLocaleTimeString()}: ${details}`)
    }

    session.failedSteps++
    session.status = "failed"
    session.endTime = new Date()

    this.notifyCallbacks(sessionId)
  }

  getSession(sessionId: string): ProgressSession | undefined {
    return this.sessions.get(sessionId)
  }

  onProgress(sessionId: string, callback: (session: ProgressSession) => void): void {
    this.callbacks.set(sessionId, callback)
  }

  removeCallback(sessionId: string): void {
    this.callbacks.delete(sessionId)
  }

  private notifyCallbacks(sessionId: string): void {
    const session = this.sessions.get(sessionId)
    const callback = this.callbacks.get(sessionId)

    if (session && callback) {
      callback(session)
    }
  }

  // Helper method to get progress percentage
  getProgress(sessionId: string): number {
    const session = this.sessions.get(sessionId)
    if (!session || session.totalSteps === 0) return 0

    return Math.round((session.completedSteps / session.totalSteps) * 100)
  }

  // Helper method to format duration
  formatDuration(milliseconds: number): string {
    const seconds = Math.floor(milliseconds / 1000)
    const minutes = Math.floor(seconds / 60)
    const hours = Math.floor(minutes / 60)

    if (hours > 0) {
      return `${hours}h ${minutes % 60}m ${seconds % 60}s`
    } else if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`
    } else {
      return `${seconds}s`
    }
  }
}

// Global progress tracker instance
export const progressTracker = new ProgressTracker()
