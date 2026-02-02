# System Administration APIs

## Overview

System administration APIs handle application setup, configuration management, system settings, and administrative operations.

## Setup & Bootstrap

### GET /api/setup/status

Check if the application setup is complete.

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "isSetupComplete": true,
    "databaseConnected": true,
    "setupCompleted": "2025-01-15T10:30:00Z",
    "version": "1.0.0"
  }
}
\`\`\`

### POST /api/setup/bootstrap

Initialize the application with default data and admin user.

**Request Body:**
\`\`\`json
{
  "admin_email": "admin@devops.com",
  "admin_password": "SecurePassword123!",
  "organization_name": "DevOps Platform"
}
\`\`\`

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "platform": "DevOps Platform",
    "setupDate": "2025-01-15T10:30:00Z",
    "adminCredentials": {
      "username": "admin@devops.com",
      "password": "generated-password",
      "userType": "DEFAULT",
      "role": "ADMIN"
    },
    "setupDetails": {
      "databaseInitialized": true,
      "adminAccountCreated": true,
      "setupCompleted": "2025-01-15T10:30:00Z"
    }
  }
}
\`\`\`

### GET /api/setup/env-check

Check environment variables and system requirements.

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "environment_variables": {
      "POSTGRES_HOST": "present",
      "POSTGRES_USER": "present",
      "POSTGRES_PASSWORD": "present",
      "POSTGRES_DATABASE": "present"
    },
    "database_connection": "successful",
    "required_tables": "present",
    "system_ready": true
  }
}
\`\`\`

## Configuration Management

### GET /api/config/features

Get available agent features from app configuration.

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "available_features": [
      {
        "key": "scrape_logs",
        "name": "Log Scraping",
        "description": "Collect and analyze system logs",
        "enabled": true
      },
      {
        "key": "scrape_metrics",
        "name": "Metrics Collection",
        "description": "Gather system performance metrics",
        "enabled": true
      },
      {
        "key": "scrape_dockerlogs",
        "name": "Docker Log Scraping",
        "description": "Collect Docker container logs",
        "enabled": false
      },
      {
        "key": "scrape_dockermetrics",
        "name": "Docker Metrics",
        "description": "Gather Docker container metrics",
        "enabled": false
      }
    ],
    "default_features": ["scrape_logs", "scrape_metrics"]
  }
}
\`\`\`

### GET /api/config/app

Get application configuration settings.

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "app_name": "DevOps Platform",
    "version": "1.0.0",
    "environment": "production",
    "features": {
      "agent_features_available": ["scrape_logs", "scrape_metrics", "scrape_dockerlogs", "scrape_dockermetrics"],
      "agent_features_default": ["scrape_logs", "scrape_metrics"],
      "notification_enabled": true,
      "audit_logging": true
    },
    "limits": {
      "max_agents_per_client": 100,
      "max_concurrent_jobs": 50,
      "max_retention_days": 90
    }
  }
}
\`\`\`

### PUT /api/config/app

Update application configuration (admin only).

**Request Body:**
\`\`\`json
{
  "features": {
    "agent_features_default": ["scrape_logs", "scrape_metrics", "scrape_dockerlogs"],
    "notification_enabled": true
  },
  "limits": {
    "max_agents_per_client": 150,
    "max_concurrent_jobs": 75
  }
}
\`\`\`

## Settings Management

### GET /api/settings/retention

Get data retention settings.

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "log_retention_days": 30,
    "metrics_retention_days": 90,
    "audit_retention_days": 365,
    "job_history_retention_days": 180,
    "auto_cleanup_enabled": true,
    "cleanup_schedule": "0 2 * * *"
  }
}
\`\`\`

### PUT /api/settings/retention

Update data retention settings (admin only).

**Request Body:**
\`\`\`json
{
  "log_retention_days": 45,
  "metrics_retention_days": 120,
  "auto_cleanup_enabled": true
}
\`\`\`

### GET /api/settings/notifications

Get notification settings.

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "email_notifications": true,
    "slack_notifications": true,
    "notification_frequency": "immediate",
    "digest_enabled": false,
    "digest_schedule": "daily"
  }
}
\`\`\`

### PUT /api/settings/notifications

Update notification settings.

### GET /api/settings/security

Get security settings.

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "password_policy": {
      "min_length": 8,
      "require_uppercase": true,
      "require_lowercase": true,
      "require_numbers": true,
      "require_symbols": true
    },
    "session_timeout": "24h",
    "max_login_attempts": 5,
    "account_lockout_duration": "30m",
    "two_factor_required": false
  }
}
\`\`\`

### PUT /api/settings/security

Update security settings (admin only).

## System Operations

### GET /api/system/info

Get system information and status.

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "version": "1.0.0",
    "build": "2025.01.15.001",
    "environment": "production",
    "uptime": "5d 12h 30m",
    "database": {
      "status": "connected",
      "version": "PostgreSQL 14.5"
    },
    "system_resources": {
      "cpu_usage": 45.2,
      "memory_usage": 67.8,
      "disk_usage": 23.1
    }
  }
}
\`\`\`

### POST /api/system/maintenance

Enable/disable maintenance mode (admin only).

**Request Body:**
\`\`\`json
{
  "enabled": true,
  "message": "System maintenance in progress. Please try again later.",
  "estimated_duration": "2h"
}
\`\`\`

### POST /api/system/backup

Trigger system backup (admin only).

**Request Body:**
\`\`\`json
{
  "backup_type": "full",
  "include_logs": true,
  "include_metrics": false
}
\`\`\`

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "backup_id": "uuid",
    "status": "initiated",
    "estimated_completion": "2025-01-15T12:00:00Z"
  }
}
\`\`\`

### GET /api/system/logs

Get system logs (admin only).

**Query Parameters:**
- `level` - Log level (error, warn, info, debug)
- `component` - System component
- `limit` - Number of entries

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "logs": [
      {
        "timestamp": "2025-01-15T10:30:00Z",
        "level": "info",
        "component": "auth",
        "message": "User login successful",
        "metadata": {
          "user_id": "uuid",
          "ip_address": "192.168.1.100"
        }
      }
    ]
  }
}
\`\`\`

## User Management (Admin)

### GET /api/admin/users

Get all users with detailed information (admin only).

### POST /api/admin/users

Create a new user account (admin only).

### PUT /api/admin/users/[id]

Update user account details (admin only).

### DELETE /api/admin/users/[id]

Delete user account (admin only).

### POST /api/admin/users/[id]/reset-password

Reset user password (admin only).

### PUT /api/admin/users/[id]/status

Update user account status (admin only).

**Request Body:**
\`\`\`json
{
  "status": "active",
  "reason": "Account reactivated after security review"
}
\`\`\`

## Cache Management

### DELETE /api/cache/clear

Clear application cache (admin only).

**Query Parameters:**
- `type` - Cache type (all, sessions, data, metrics)

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "cache_cleared": "all",
    "items_removed": 1250,
    "memory_freed": "45MB"
  }
}
