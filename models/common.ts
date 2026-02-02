// models/common.ts

// API Response wrapper
export interface ApiResponse<T = any> {
  success: boolean
  message?: string
  data?: T
  error?: string
  code?: string
  timestamp?: string
}

// Pagination
export interface PaginationParams {
  page: number
  limit: number
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

export interface PaginationResponse {
  page: number
  limit: number
  total: number
  totalPages: number
  hasNext: boolean
  hasPrev: boolean
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: PaginationResponse
}

// Filter and Search
export interface FilterParams {
  status?: string[]
  environment?: string[]
  client_uuid?: string
  search?: string
  dateFrom?: string
  dateTo?: string
}

export interface SortParams {
  field: string
  direction: 'asc' | 'desc'
}

// Client/Environment models
export interface Client {
  id: string
  uuid: string
  name: string
  description?: string
  environment?: string
  created_at?: string
  updated_at?: string
}

// System Status
export interface SystemStatus {
  status: 'healthy' | 'warning' | 'critical'
  uptime: number
  version: string
  database: {
    connected: boolean
    responseTime: number
  }
  services: {
    name: string
    status: 'running' | 'stopped' | 'error'
    uptime?: number
  }[]
}

// User and Authentication
export interface User {
  id: string
  username: string
  email: string
  role: 'admin' | 'user' | 'viewer'
  permissions: string[]
  created_at: string
  last_login?: string
}

export interface AuthSession {
  user: User
  token: string
  expires_at: string
  permissions: string[]
}

// Activity and Audit
export interface ActivityLog {
  id: string
  user_id: string
  action: string
  resource_type: string
  resource_id: string
  details: any
  ip_address?: string
  user_agent?: string
  created_at: string
}

// Error handling
export interface ErrorResponse {
  success: false
  error: string
  message: string
  code?: string
  details?: any
  timestamp: string
}

// File handling
export interface FileUpload {
  filename: string
  size: number
  mimetype: string
  buffer: Buffer
}

// Bulk operations
export interface BulkOperationRequest {
  ids: string[]
  action: string
  parameters?: any
}

export interface BulkOperationResponse {
  success: boolean
  total: number
  processed: number
  failed: number
  results: Array<{
    id: string
    success: boolean
    error?: string
  }>
}

// Validation
export interface ValidationError {
  field: string
  message: string
  code?: string
}

export interface ValidationResponse {
  valid: boolean
  errors: ValidationError[]
}

// Dashboard and Statistics
export interface DashboardStats {
  agents: {
    total: number
    online: number
    offline: number
    error: number
  }
  jobs: {
    total: number
    running: number
    completed: number
    failed: number
  }
  system: {
    uptime: number
    cpu_usage: number
    memory_usage: number
    disk_usage: number
  }
}