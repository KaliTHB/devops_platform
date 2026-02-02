// Database types for the SSH Tunnel Management Platform
export interface User {
  id: string
  email: string
  name?: string
  role: "ADMIN" | "USER"
  created_at: string
  updated_at: string
}

export interface Agent {
  id: string
  agent_id: string // Added UUID field for new schema
  agent_name: string // Changed from name to agent_name
  hostname: string
  ip_address: string
  port: number
  status: "ONLINE" | "OFFLINE" | "ERROR" | "MAINTENANCE"
  version?: string
  os?: string
  cpu?: string
  memory?: string
  disk?: string
  last_seen?: string
  created_at: string
  updated_at: string
}

export interface Job {
  id: string
  job_name: string // Changed from name to job_name
  description?: string
  command: string
  status: "PENDING" | "RUNNING" | "COMPLETED" | "FAILED" | "CANCELLED"
  priority: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"
  output?: string
  error_output?: string
  exit_code?: number
  started_at?: string
  completed_at?: string
  created_at: string
  updated_at: string
  agent_id: string
  created_by: string
}

export interface Schedule {
  id: string
  schedule_name: string // Added schedule_name field for consistency
  cron_pattern: string
  is_active: boolean
  timezone: string
  next_run?: string
  last_run?: string
  created_at: string
  updated_at: string
  job_id: string
  agent_id: string
}

export interface Request {
  id: string
  subject: string
  description: string
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED"
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT"
  category: "DEPLOYMENT" | "INFRASTRUCTURE" | "SECURITY" | "MONITORING" | "GENERAL"
  requestor_email: string
  assigned_to?: string
  attachment_paths?: string[]
  created_at: string
  updated_at: string
  resolved_at?: string
}

export interface Client {
  id: number
  uuid: string
  name: string
  description?: string
  created_at: string
  updated_at: string
}

export interface Heartbeat {
  id: string
  agent_id: string
  agent_name: string
  status: string
  cpu_usage?: number
  memory_usage?: number
  memory_total?: number
  memory_used?: number
  swap_usage?: number
  swap_total?: number
  swap_used?: number
  disk_read_bytes?: number
  disk_write_bytes?: number
  network_bytes_sent?: number
  network_bytes_received?: number
  uptime_seconds?: number
  load_average?: number
  tunnel_status?: string
  last_seen: string
  created_at: string
}

export interface AuditLog {
  id: string
  action: string
  resource: string
  details?: any
  ip_address?: string
  user_agent?: string
  created_at: string
  user_id?: string
  agent_id?: string
  job_id?: string
}
