# Core Resource APIs

## Overview

Core resource APIs manage the primary entities in the DevOps Platform: Agents, Clients, Jobs, Requests, Schedules, and Users.

## Agents API

### GET /api/agents

List all agents with optional filtering.

**Query Parameters:**
- `status` - Filter by status (online, offline, error)
- `client_id` - Filter by client ID
- `limit` - Number of results (default: 50)
- `offset` - Pagination offset

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "agents": [
      {
        "id": "uuid",
        "name": "web-server-01",
        "client_id": "client-uuid",
        "status": "online",
        "last_heartbeat": "2025-01-15T10:30:00Z",
        "agent_features": ["scrape_logs", "scrape_metrics"],
        "created_at": "2025-01-01T00:00:00Z"
      }
    ],
    "total": 25,
    "limit": 50,
    "offset": 0
  }
}
\`\`\`

### POST /api/agents

Create a new agent.

**Request Body:**
\`\`\`json
{
  "name": "web-server-01",
  "client_id": "client-uuid",
  "agent_features": ["scrape_logs", "scrape_metrics"],
  "description": "Web server monitoring agent"
}
\`\`\`

### GET /api/agents/[id]

Get specific agent details.

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "web-server-01",
    "client_id": "client-uuid",
    "status": "online",
    "last_heartbeat": "2025-01-15T10:30:00Z",
    "agent_features": ["scrape_logs", "scrape_metrics"],
    "jobs": [
      {
        "id": "job-uuid",
        "name": "Log Collection",
        "status": "running"
      }
    ]
  }
}
\`\`\`

### PUT /api/agents/[id]

Update agent configuration.

### DELETE /api/agents/[id]

Delete an agent.

## Clients API

### GET /api/clients

List all clients.

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "clients": [
      {
        "client_id": "uuid",
        "name": "Production Environment",
        "description": "Main production infrastructure",
        "created_at": "2025-01-01T00:00:00Z",
        "agent_count": 15
      }
    ]
  }
}
\`\`\`

### POST /api/clients

Create a new client.

**Request Body:**
\`\`\`json
{
  "name": "Production Environment",
  "description": "Main production infrastructure"
}
\`\`\`

### GET /api/clients/[id]

Get specific client details with associated agents.

### PUT /api/clients/[id]

Update client information.

### DELETE /api/clients/[id]

Delete a client and all associated agents.

## Jobs API

### GET /api/jobs

List all jobs with filtering options.

**Query Parameters:**
- `status` - Filter by status (pending, running, completed, failed)
- `agent_id` - Filter by agent ID
- `client_id` - Filter by client ID

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "jobs": [
      {
        "id": "uuid",
        "name": "Log Collection",
        "agent_id": "agent-uuid",
        "client_id": "client-uuid",
        "status": "running",
        "created_at": "2025-01-15T10:00:00Z",
        "started_at": "2025-01-15T10:01:00Z",
        "parameters": {
          "log_path": "/var/log/app.log",
          "interval": "5m"
        }
      }
    ]
  }
}
\`\`\`

### POST /api/jobs

Create and execute a new job.

**Request Body:**
\`\`\`json
{
  "name": "Log Collection",
  "agent_id": "agent-uuid",
  "client_id": "client-uuid",
  "job_type": "log_collection",
  "parameters": {
    "log_path": "/var/log/app.log",
    "interval": "5m"
  },
  "schedule": "immediate"
}
\`\`\`

### GET /api/jobs/[id]

Get detailed job information including execution history.

### PUT /api/jobs/[id]

Update job configuration.

### DELETE /api/jobs/[id]

Cancel and delete a job.

## Requests API

### GET /api/requests

List all requests with status filtering.

### POST /api/requests

Create a new request.

**Request Body:**
\`\`\`json
{
  "title": "Deploy Application",
  "description": "Deploy version 2.1.0 to production",
  "client_id": "client-uuid",
  "priority": "high",
  "requested_by": "user-uuid"
}
\`\`\`

### GET /api/requests/[id]

Get request details with status history.

### PUT /api/requests/[id]

Update request status or details.

## Schedules API

### GET /api/schedules

List all scheduled jobs.

### POST /api/schedules

Create a new scheduled job.

**Request Body:**
\`\`\`json
{
  "name": "Daily Log Backup",
  "job_id": "job-uuid",
  "cron_expression": "0 2 * * *",
  "enabled": true,
  "notification_channels": ["slack-webhook"]
}
\`\`\`

### GET /api/schedules/[id]

Get schedule details with execution history.

### PUT /api/schedules/[id]

Update schedule configuration.

### DELETE /api/schedules/[id]

Delete a scheduled job.

## Users API

### GET /api/users

List all users (admin only).

### POST /api/users

Create a new user (admin only).

### GET /api/users/[id]

Get user details.

### PUT /api/users/[id]

Update user information.

### DELETE /api/users/[id]

Delete a user account.
