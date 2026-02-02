# Dashboard & Monitoring APIs

## Overview

Dashboard and monitoring APIs provide real-time system statistics, health checks, and monitoring data.

## Dashboard Statistics

### GET /api/dashboard/stats

Get overall system statistics for the main dashboard.

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "agents": {
      "total": 25,
      "online": 22,
      "offline": 2,
      "error": 1
    },
    "jobs": {
      "total": 150,
      "running": 8,
      "completed": 140,
      "failed": 2
    },
    "clients": {
      "total": 5,
      "active": 5
    },
    "requests": {
      "total": 45,
      "pending": 3,
      "in_progress": 2,
      "completed": 40
    }
  }
}
\`\`\`

### GET /api/dashboard/agents

Get agent-specific dashboard data.

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "agent_status_distribution": {
      "online": 22,
      "offline": 2,
      "error": 1
    },
    "recent_agents": [
      {
        "id": "uuid",
        "name": "web-server-01",
        "status": "online",
        "last_heartbeat": "2025-01-15T10:30:00Z"
      }
    ],
    "agent_performance": [
      {
        "agent_id": "uuid",
        "cpu_usage": 45.2,
        "memory_usage": 67.8,
        "disk_usage": 23.1
      }
    ]
  }
}
\`\`\`

### GET /api/dashboard/jobs

Get job-specific dashboard data.

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "job_status_distribution": {
      "running": 8,
      "completed": 140,
      "failed": 2,
      "pending": 5
    },
    "recent_jobs": [
      {
        "id": "uuid",
        "name": "Log Collection",
        "status": "running",
        "agent_name": "web-server-01",
        "started_at": "2025-01-15T10:00:00Z"
      }
    ],
    "job_execution_trends": [
      {
        "date": "2025-01-15",
        "completed": 25,
        "failed": 1
      }
    ]
  }
}
\`\`\`

### GET /api/dashboard/activity

Get recent system activity feed.

**Query Parameters:**
- `limit` - Number of activities (default: 20)
- `type` - Filter by activity type

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "activities": [
      {
        "id": "uuid",
        "type": "job_completed",
        "description": "Job 'Log Collection' completed successfully",
        "timestamp": "2025-01-15T10:30:00Z",
        "user": "system",
        "metadata": {
          "job_id": "job-uuid",
          "agent_id": "agent-uuid"
        }
      }
    ]
  }
}
\`\`\`

## Health Monitoring

### GET /api/health

Basic health check endpoint.

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "status": "healthy",
    "timestamp": "2025-01-15T10:30:00Z",
    "version": "1.0.0",
    "uptime": "5d 12h 30m"
  }
}
\`\`\`

### GET /api/system/health

Detailed system health information.

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "overall_status": "healthy",
    "components": {
      "database": {
        "status": "healthy",
        "response_time": "2ms",
        "connections": {
          "active": 5,
          "max": 100
        }
      },
      "redis": {
        "status": "healthy",
        "memory_usage": "45MB"
      },
      "agents": {
        "status": "degraded",
        "online": 22,
        "total": 25
      }
    },
    "metrics": {
      "cpu_usage": 45.2,
      "memory_usage": 67.8,
      "disk_usage": 23.1
    }
  }
}
\`\`\`

### POST /api/heartbeat/[uuid]

Agent heartbeat endpoint for status reporting.

**Request Body:**
\`\`\`json
{
  "status": "online",
  "metrics": {
    "cpu_usage": 45.2,
    "memory_usage": 67.8,
    "disk_usage": 23.1
  },
  "timestamp": "2025-01-15T10:30:00Z"
}
\`\`\`

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "acknowledged": true,
    "next_heartbeat": "2025-01-15T10:35:00Z"
  }
}
\`\`\`

## Metrics

### GET /api/metrics

Get system-wide metrics.

**Query Parameters:**
- `timeframe` - Time range (1h, 24h, 7d, 30d)
- `metric_type` - Specific metric type

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "timeframe": "24h",
    "metrics": {
      "system_performance": [
        {
          "timestamp": "2025-01-15T10:00:00Z",
          "cpu_usage": 45.2,
          "memory_usage": 67.8,
          "disk_usage": 23.1
        }
      ],
      "job_execution": [
        {
          "timestamp": "2025-01-15T10:00:00Z",
          "completed": 25,
          "failed": 1,
          "running": 8
        }
      ]
    }
  }
}
\`\`\`

### GET /api/metrics/agents/[id]

Get metrics for a specific agent.

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "agent_id": "uuid",
    "current_metrics": {
      "cpu_usage": 45.2,
      "memory_usage": 67.8,
      "disk_usage": 23.1,
      "network_io": {
        "bytes_in": 1024000,
        "bytes_out": 512000
      }
    },
    "historical_metrics": [
      {
        "timestamp": "2025-01-15T10:00:00Z",
        "cpu_usage": 42.1,
        "memory_usage": 65.3
      }
    ]
  }
}
