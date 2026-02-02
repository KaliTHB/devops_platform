// models/token.ts
import { Agent } from './agent'

export interface TokenPair {
  auth_token: string
  download_token: string
  token_expires_at: Date
}

export interface TokenStatus {
  status: 'active' | 'expired' | 'missing' | 'invalid'
  color: 'default' | 'destructive' | 'warning'
  message: string
}

export interface TokenValidation {
  isValid: boolean
  errors: string[]
  warnings: string[]
}

export interface TokenRegenerateRequest {
  agent_id: string
}

export interface TokenRegenerateResponse {
  success: boolean
  message: string
  agent: Agent
  downloadUrl?: string
  downloadToken?: string
  security: {
    authTokenPresent: boolean
    downloadTokenPresent: boolean
    tokenExpiry: string
    tokensRegenerated: boolean
  }
  configuration: {
    name: string
    uuid: string
    environment: string[]
    features: string[]
    buildSystem: string
  }
  installationInstructions?: {
    prerequisites: string[]
    deploymentSteps: Array<{
      step: number
      title: string
      command: string
      description: string
    }>
  }
}

export interface TokenInfo {
  token_preview: string
  expires_at: string
  days_until_expiry: number
  is_expired: boolean
  is_valid_format: boolean
  length: number
}

export interface SecurityInfo {
  auth_token?: TokenInfo
  download_token?: TokenInfo
  overall_status: 'secure' | 'warning' | 'critical'
  recommendations: string[]
}