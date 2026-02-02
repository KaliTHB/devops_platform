// models/jar.ts
import { Agent } from './agent'

export interface BuildResult {
  success: boolean
  jarBuffer?: Buffer
  error?: string
  buildTime?: number
  stats?: BuildStats
}

export interface BuildStats {
  classFiles: number
  jarEntries: number
  featuresProcessed: string[]
  javaFilesGenerated: number
  source: string
}

export interface JarInfo {
  success: boolean
  message?: string
  downloadUrl?: string
  updatedAgent?: Agent
  buildInfo?: {
    size: number
    buildTime: number
    classFiles: number
    featuresProcessed: number
  }
}

export interface InstallationStep {
  step: number
  title: string
  command: string
  description: string
}

export interface InstallationInstructions {
  prerequisites: string[]
  deploymentSteps: InstallationStep[]
  deploymentCommand: string
  systemdService: {
    filename: string
    content: string
  }
  serviceCommands: string[]
  managementNotes: string[]
}

export interface JarGenerationResponse {
  success: boolean
  message: string
  agent: Agent
  tokens?: {
    auth_token_preview: string
    download_token_preview: string
    expires_at: string
    valid_for_days: number
    note?: string
  }
  features: {
    total_available: number
    total_enabled: number
    enabled_features: string[]
    categories: string[]
    config_version?: string
  }
  build: {
    system: string
    jar_size_bytes: number
    jar_size_mb: string
    build_time_ms: number
    java_files_generated: number
    class_files_compiled: number
    jar_entries_created: number
    validation_passed: boolean
    build_source: string
  }
  jar: {
    filename: string
    download_available: boolean
    size_bytes: number
    content_type: string
  }
  installation: {
    step1: InstallationStep
    step2: InstallationStep
    step3: InstallationStep
    step4: InstallationStep
  }
  performance: {
    total_creation_time_ms: number
    database_insert_time_ms: number
    jar_build_time_ms: number
    tokens_generated: boolean
    features_analyzed: boolean
    jar_compiled: boolean
  }
  next_steps: string[]
}

export interface JarDownloadRequest {
  agent_id: string
}

export interface JarDownloadResponse {
  // Binary JAR file returned directly
  // Headers include build metadata:
  // - X-Agent-ID: string
  // - X-Features-Enabled: string (comma separated)
  // - X-Build-Time: string
  // - Content-Type: 'application/java-archive'
  // - Content-Disposition: 'attachment; filename="..."'
}