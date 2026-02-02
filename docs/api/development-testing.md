# Development & Testing APIs

## Overview

Development and testing APIs provide utilities for testing, debugging, and development purposes. These endpoints are typically available only in development environments.

## Test Data Management

### POST /api/test-data/insert

Insert test data into the database for development and testing.

**Request Body:**
\`\`\`json
{
  "data_type": "all",
  "count": 10,
  "include_relationships": true
}
\`\`\`

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "inserted": {
      "clients": 3,
      "agents": 15,
      "jobs": 25,
      "users": 5,
      "requests": 10
    },
    "total_records": 58
  }
}
\`\`\`

### DELETE /api/test-data/cleanup

Clean up test data from the database.

**Query Parameters:**
- `data_type` - Type of data to clean (all, clients, agents, jobs, users)
- `confirm` - Confirmation flag (required)

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "deleted": {
      "clients": 3,
      "agents": 15,
      "jobs": 25,
      "users": 5,
      "requests": 10
    },
    "total_deleted": 58
  }
}
\`\`\`

### POST /api/test-data/selective-cleanup

Clean up specific test data based on criteria.

**Request Body:**
\`\`\`json
{
  "criteria": {
    "older_than": "7d",
    "status": "completed",
    "test_data_only": true
  }
}
\`\`\`

### GET /api/test-data/verify-cleanup

Verify that test data cleanup was successful.

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "remaining_test_data": {
      "clients": 0,
      "agents": 0,
      "jobs": 2,
      "users": 0
    },
    "cleanup_complete": false,
    "issues": [
      "2 test jobs still running"
    ]
  }
}
\`\`\`

### POST /api/test-data/time-cleanup

Clean up data based on time criteria.

**Request Body:**
\`\`\`json
{
  "older_than": "30d",
  "data_types": ["jobs", "logs", "metrics"]
}
\`\`\`

## Error Testing

### GET /api/test-errors/database

Simulate database connection errors for testing error handling.

**Response:**
\`\`\`json
{
  "success": false,
  "error": "Database connection failed",
  "code": "DB_CONNECTION_ERROR"
}
\`\`\`

### GET /api/test-errors/timeout

Simulate request timeout for testing timeout handling.

**Query Parameters:**
- `delay` - Delay in milliseconds (default: 5000)

### GET /api/test-errors/auth

Simulate authentication errors.

**Response:**
\`\`\`json
{
  "success": false,
  "error": "Authentication failed",
  "code": "AUTH_ERROR"
}
\`\`\`

### GET /api/test-errors/validation

Simulate validation errors.

**Response:**
\`\`\`json
{
  "success": false,
  "error": "Validation failed",
  "code": "VALIDATION_ERROR",
  "details": {
    "field_errors": {
      "email": "Invalid email format",
      "password": "Password too short"
    }
  }
}
\`\`\`

### GET /api/test-errors/server

Simulate internal server errors.

**Response:**
\`\`\`json
{
  "success": false,
  "error": "Internal server error",
  "code": "INTERNAL_ERROR"
}
\`\`\`

### GET /api/test-errors/rate-limit

Simulate rate limiting errors.

**Response:**
\`\`\`json
{
  "success": false,
  "error": "Rate limit exceeded",
  "code": "RATE_LIMIT_ERROR",
  "retry_after": 60
}
\`\`\`

## Debug Utilities

### GET /api/debug/info

Get debug information about the current request and system state.

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "request_info": {
      "method": "GET",
      "url": "/api/debug/info",
      "headers": {
        "user-agent": "Mozilla/5.0...",
        "authorization": "Bearer ***"
      },
      "ip_address": "192.168.1.100"
    },
    "system_info": {
      "node_version": "18.17.0",
      "memory_usage": {
        "used": "45MB",
        "total": "512MB"
      },
      "uptime": "5d 12h 30m"
    },
    "database_info": {
      "status": "connected",
      "active_connections": 5,
      "query_count": 1250
    }
  }
}
\`\`\`

### GET /api/debug/session

Get current session debug information.

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "session_id": "uuid",
    "user_id": "uuid",
    "created_at": "2025-01-15T10:00:00Z",
    "expires_at": "2025-01-16T10:00:00Z",
    "last_activity": "2025-01-15T10:30:00Z",
    "ip_address": "192.168.1.100",
    "user_agent": "Mozilla/5.0..."
  }
}
\`\`\`

### POST /api/debug/log

Create debug log entries for testing logging systems.

**Request Body:**
\`\`\`json
{
  "level": "info",
  "message": "Debug log entry",
  "metadata": {
    "component": "test",
    "action": "debug_logging"
  }
}
\`\`\`

### GET /api/debug/cache

Get cache debug information.

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "cache_stats": {
      "total_keys": 150,
      "memory_usage": "25MB",
      "hit_rate": 85.2,
      "miss_rate": 14.8
    },
    "recent_keys": [
      "setup_status_cache",
      "user_session_uuid",
      "agent_metrics_uuid"
    ]
  }
}
\`\`\`

## Performance Testing

### GET /api/test-performance/load

Simulate high load for performance testing.

**Query Parameters:**
- `requests` - Number of simulated requests (default: 100)
- `concurrent` - Concurrent request count (default: 10)

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "test_completed": true,
    "total_requests": 100,
    "concurrent_requests": 10,
    "average_response_time": "250ms",
    "success_rate": 98.5,
    "errors": 1
  }
}
\`\`\`

### GET /api/test-performance/memory

Test memory usage patterns.

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "memory_before": "45MB",
    "memory_after": "67MB",
    "memory_increase": "22MB",
    "gc_triggered": true
  }
}
\`\`\`

## Environment Information

### GET /api/debug/env

Get environment information (development only).

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "node_env": "development",
    "environment_variables": {
      "DATABASE_URL": "present",
      "REDIS_URL": "present",
      "JWT_SECRET": "present"
    },
    "feature_flags": {
      "debug_mode": true,
      "test_endpoints": true,
      "detailed_logging": true
    }
  }
}
\`\`\`

## API Testing Utilities

### POST /api/test/echo

Echo back the request data for API testing.

**Request Body:**
\`\`\`json
{
  "test_data": "any data structure",
  "timestamp": "2025-01-15T10:30:00Z"
}
\`\`\`

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "echoed_data": {
      "test_data": "any data structure",
      "timestamp": "2025-01-15T10:30:00Z"
    },
    "request_info": {
      "method": "POST",
      "content_type": "application/json",
      "content_length": 65
    }
  }
}
\`\`\`

### GET /api/test/status-codes/[code]

Return specific HTTP status codes for testing error handling.

**Example:** `/api/test/status-codes/404`

**Response:**
\`\`\`json
{
  "success": false,
  "error": "Simulated 404 error",
  "code": "NOT_FOUND"
}
\`\`\`

**Note:** These development and testing endpoints should be disabled or restricted in production environments for security reasons.
