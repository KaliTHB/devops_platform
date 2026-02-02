import { getPool } from "./database-connection"

export interface HeartbeatData {
  agent_uuid: string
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
}

export interface HeartbeatRecord extends HeartbeatData {
  id: number
  timestamp?: Date
  last_seen?: Date
  created_at: Date
}

export class HeartbeatOperations {
  static async storeHeartbeat(data: HeartbeatData): Promise<HeartbeatRecord> {
    const pool = getPool()
    const query = `
      UPDATE agent_heartbeats
SET
  agent_name = $2,
  status = $3,
  cpu_usage = $4,
  memory_usage = $5,
  memory_total = $6,
  memory_used = $7,
  swap_usage = $8,
  swap_total = $9,
  swap_used = $10,
  disk_read_bytes = $11,
  disk_write_bytes = $12,
  network_bytes_sent = $13,
  network_bytes_received = $14,
  uptime_seconds = $15,
  load_average = $16,
  tunnel_status = $17,
  last_seen = NOW()
WHERE agent_uuid = $1
RETURNING *;
    `

    const values = [
      data.agent_uuid,
      data.agent_name,
      data.status,
      data.cpu_usage,
      data.memory_usage,
      data.memory_total,
      data.memory_used,
      data.swap_usage,
      data.swap_total,
      data.swap_used,
      data.disk_read_bytes,
      data.disk_write_bytes,
      data.network_bytes_sent,
      data.network_bytes_received,
      data.uptime_seconds,
      data.load_average,
      data.tunnel_status || "connected",
    ]

    const result = await pool.query(query, values)
    return result.rows[0]
  }

  static async getLatestHeartbeat(agentUuid: string): Promise<HeartbeatRecord | null> {
    const pool = getPool()
    const query = `
      SELECT * FROM agent_heartbeats 
      WHERE agent_uuid = $1 
      ORDER BY created_at DESC 
      LIMIT 1
    `

    const result = await pool.query(query, [agentUuid])
    return result.rows[0] || null
  }

  static async getLatestHeartbeatByName(agentName: string): Promise<HeartbeatRecord | null> {
    const pool = getPool()
    const query = `
      SELECT * FROM agent_heartbeats 
      WHERE agent_name = $1 
      ORDER BY created_at DESC 
      LIMIT 1
    `

    const result = await pool.query(query, [agentName])
    return result.rows[0] || null
  }

  static async getAllLatestHeartbeats(): Promise<HeartbeatRecord[]> {
    const pool = getPool()
    const query = `
      SELECT DISTINCT ON (agent_uuid, agent_name) *
      FROM agent_heartbeats
      ORDER BY agent_uuid, agent_name, created_at DESC
    `

    const result = await pool.query(query)
    return result.rows
  }

  static async getHeartbeatHistory(agentUuid: string, limit = 100): Promise<HeartbeatRecord[]> {
    const pool = getPool()
    const query = `
      SELECT * FROM agent_heartbeats 
      WHERE agent_uuid = $1 
      ORDER BY created_at DESC 
      LIMIT $2
    `

    const result = await pool.query(query, [agentUuid, limit])
    return result.rows
  }

  static async cleanupOldHeartbeats(days = 3): Promise<number> {
    const pool = getPool()
    const query = `
      DELETE FROM agent_heartbeats 
      WHERE created_at < NOW() - INTERVAL '${days} days'
    `

    const result = await pool.query(query)
    return result.rowCount || 0
  }

  static async getAgentHealthStatus(agentUuid: string): Promise<{
    status: "online" | "offline" | "warning"
    lastSeen: Date | null
    agentName?: string
    metrics?: Partial<HeartbeatData>
  }> {
    const heartbeat = await this.getLatestHeartbeat(agentUuid)

    if (!heartbeat) {
      return { status: "offline", lastSeen: null }
    }

    const now = new Date()
    const lastSeen = new Date(heartbeat.last_seen || heartbeat.created_at)
    const minutesSinceLastSeen = (now.getTime() - lastSeen.getTime()) / (1000 * 60)

    let status: "online" | "offline" | "warning"
    if (minutesSinceLastSeen < 2) {
      status = "online"
    } else if (minutesSinceLastSeen < 10) {
      status = "warning"
    } else {
      status = "offline"
    }

    return {
      status,
      lastSeen,
      agentName: heartbeat.agent_name,
      metrics: {
        cpu_usage: heartbeat.cpu_usage,
        memory_usage: heartbeat.memory_usage,
        tunnel_status: heartbeat.tunnel_status,
      },
    }
  }

  static async getHeartbeatStats(agentUuid: string, hours = 24): Promise<{
    totalHeartbeats: number
    avgCpuUsage: number
    avgMemoryUsage: number
    maxCpuUsage: number
    maxMemoryUsage: number
    uptimePercentage: number
  }> {
    const pool = getPool()
    const query = `
      SELECT 
        COUNT(*) as total_heartbeats,
        AVG(cpu_usage) as avg_cpu_usage,
        AVG(memory_usage) as avg_memory_usage,
        MAX(cpu_usage) as max_cpu_usage,
        MAX(memory_usage) as max_memory_usage,
        COUNT(CASE WHEN status = 'ONLINE' THEN 1 END) * 100.0 / COUNT(*) as uptime_percentage
      FROM agent_heartbeats 
      WHERE agent_uuid = $1 
      AND created_at >= NOW() - INTERVAL '${hours} hours'
    `

    const result = await pool.query(query, [agentUuid])
    const row = result.rows[0]

    return {
      totalHeartbeats: parseInt(row.total_heartbeats) || 0,
      avgCpuUsage: parseFloat(row.avg_cpu_usage) || 0,
      avgMemoryUsage: parseFloat(row.avg_memory_usage) || 0,
      maxCpuUsage: parseFloat(row.max_cpu_usage) || 0,
      maxMemoryUsage: parseFloat(row.max_memory_usage) || 0,
      uptimePercentage: parseFloat(row.uptime_percentage) || 0,
    }
  }

  static async getHeartbeatTrends(agentUuid: string, hours = 24): Promise<{
    timestamp: Date
    cpu_usage: number
    memory_usage: number
    status: string
  }[]> {
    const pool = getPool()
    const query = `
      SELECT 
        DATE_TRUNC('minute', created_at) as timestamp,
        AVG(cpu_usage) as cpu_usage,
        AVG(memory_usage) as memory_usage,
        MODE() WITHIN GROUP (ORDER BY status) as status
      FROM agent_heartbeats 
      WHERE agent_uuid = $1 
      AND created_at >= NOW() - INTERVAL '${hours} hours'
      GROUP BY DATE_TRUNC('minute', created_at)
      ORDER BY timestamp DESC
    `

    const result = await pool.query(query, [agentUuid])
    return result.rows.map(row => ({
      timestamp: row.timestamp,
      cpu_usage: parseFloat(row.cpu_usage) || 0,
      memory_usage: parseFloat(row.memory_usage) || 0,
      status: row.status || 'UNKNOWN'
    }))
  }
}

// Agent Operations
export class AgentOperations {
  static async getAgentWithHeartbeat(agentId: string): Promise<any> {
    const pool = getPool()
    const query = `
      SELECT * FROM agent_status_view 
      WHERE agent_id = $1 OR id::text = $1
    `

    const result = await pool.query(query, [agentId])
    return result.rows[0] || null
  }

  static async updateAgentStatus(agentId: string, status: string): Promise<boolean> {
    const pool = getPool()
    const query = `
      UPDATE agents 
      SET status = $1, last_seen = NOW(), updated_at = NOW()
      WHERE agent_id = $2
    `

    const result = await pool.query(query, [status, agentId])
    return (result.rowCount || 0) > 0
  }

  static async getAgentEnvironments(agentId: string): Promise<string[]> {
    const pool = getPool()
    const query = `
      SELECT environment FROM agents 
      WHERE agent_id = $1
    `

    const result = await pool.query(query, [agentId])
    return result.rows[0]?.environment || []
  }

  static async updateAgentEnvironments(agentId: string, environments: string[]): Promise<boolean> {
    const pool = getPool()
    
    const query = `
      UPDATE agents 
      SET environment = $1, updated_at = NOW()
      WHERE agent_id = $2
    `

    const result = await pool.query(query, [environments, agentId])
    return (result.rowCount || 0) > 0
  }
}