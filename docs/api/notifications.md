# Notification APIs

## Overview

Notification APIs manage user notifications and notification delivery channels including Slack, email, Microsoft Teams, and Discord integrations.

## Notifications

### GET /api/notifications

Get notifications for the current user.

**Query Parameters:**
- `read` - Filter by read status (true/false)
- `type` - Filter by notification type
- `limit` - Number of results (default: 50)

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "notifications": [
      {
        "id": "uuid",
        "user_id": "user-uuid",
        "type": "request_assigned",
        "title": "New Request Assigned",
        "message": "Request 'Deploy Application' has been assigned to you",
        "read": false,
        "created_at": "2025-01-15T10:30:00Z",
        "metadata": {
          "request_id": "request-uuid",
          "priority": "high"
        }
      }
    ],
    "unread_count": 5
  }
}
\`\`\`

### POST /api/notifications

Create a new notification (system use).

**Request Body:**
\`\`\`json
{
  "user_id": "user-uuid",
  "type": "job_completed",
  "title": "Job Completed",
  "message": "Job 'Log Collection' completed successfully",
  "metadata": {
    "job_id": "job-uuid",
    "agent_id": "agent-uuid"
  }
}
\`\`\`

### PUT /api/notifications/[id]

Mark notification as read/unread.

**Request Body:**
\`\`\`json
{
  "read": true
}
\`\`\`

### PUT /api/notifications/mark-all-read

Mark all notifications as read for the current user.

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "marked_count": 12
  }
}
\`\`\`

### DELETE /api/notifications/[id]

Delete a specific notification.

## Notification Channels

### GET /api/notification_channels

List all notification channels for the current user.

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "channels": [
      {
        "id": "uuid",
        "name": "Slack Alerts",
        "type": "slack",
        "enabled": true,
        "configuration": {
          "webhook_url": "https://hooks.slack.com/...",
          "channel": "#alerts"
        },
        "created_at": "2025-01-01T00:00:00Z"
      },
      {
        "id": "uuid",
        "name": "Email Notifications",
        "type": "email",
        "enabled": true,
        "configuration": {
          "email": "admin@company.com",
          "smtp_server": "smtp.gmail.com"
        }
      }
    ]
  }
}
\`\`\`

### POST /api/notification_channels

Create a new notification channel.

**Request Body for Slack:**
\`\`\`json
{
  "name": "Slack Alerts",
  "type": "slack",
  "configuration": {
    "webhook_url": "https://hooks.slack.com/services/...",
    "channel": "#alerts",
    "username": "DevOps Bot"
  }
}
\`\`\`

**Request Body for Email:**
\`\`\`json
{
  "name": "Email Notifications",
  "type": "email",
  "configuration": {
    "email": "admin@company.com",
    "smtp_server": "smtp.gmail.com",
    "smtp_port": 587,
    "smtp_username": "username",
    "smtp_password": "password"
  }
}
\`\`\`

**Request Body for Microsoft Teams:**
\`\`\`json
{
  "name": "Teams Alerts",
  "type": "microsoft",
  "configuration": {
    "webhook_url": "https://outlook.office.com/webhook/...",
    "tenant_id": "tenant-uuid",
    "client_id": "client-uuid",
    "client_secret": "secret"
  }
}
\`\`\`

**Request Body for Discord:**
\`\`\`json
{
  "name": "Discord Alerts",
  "type": "discord",
  "configuration": {
    "webhook_url": "https://discord.com/api/webhooks/...",
    "username": "DevOps Bot"
  }
}
\`\`\`

### GET /api/notification_channels/[id]

Get specific notification channel details.

### PUT /api/notification_channels/[id]

Update notification channel configuration.

**Request Body:**
\`\`\`json
{
  "name": "Updated Slack Alerts",
  "enabled": false,
  "configuration": {
    "webhook_url": "https://hooks.slack.com/services/new-url",
    "channel": "#critical-alerts"
  }
}
\`\`\`

### DELETE /api/notification_channels/[id]

Delete a notification channel.

### POST /api/notification_channels/[id]/test

Test a notification channel by sending a test message.

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "test_sent": true,
    "response_time": "250ms",
    "message": "Test notification sent successfully"
  }
}
\`\`\`

## Notification Types

The system supports the following notification types:

- `request_assigned` - Request assigned to user
- `request_started` - Request processing started
- `request_progress` - Request progress update
- `request_completed` - Request completed
- `job_started` - Job execution started
- `job_completed` - Job completed successfully
- `job_failed` - Job execution failed
- `agent_offline` - Agent went offline
- `agent_error` - Agent reported error
- `system_alert` - System-level alert
- `security_event` - Security-related event

## Channel Types

Supported notification channel types:

- `slack` - Slack webhook integration
- `email` - Email notifications (SMTP)
- `microsoft` - Microsoft Teams webhook
- `discord` - Discord webhook
- `webhook` - Generic webhook endpoint
