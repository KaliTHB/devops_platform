# Security & Audit APIs

## Overview

Security and audit APIs provide access to security events, threat detection, audit logs, and security metrics for monitoring and compliance purposes.

## Security Events

### GET /api/security/events

Get security events (derived from audit logs).

**Query Parameters:**
- `event_type` - Filter by event type (authentication, authorization, data_access, system_change, threat_detection)
- `severity` - Filter by severity (low, medium, high, critical)
- `start_date` - Start date for filtering
- `end_date` - End date for filtering
- `limit` - Number of results (default: 100)

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "events": [
      {
        "id": "uuid",
        "event_type": "authentication",
        "severity": "medium",
        "description": "Failed login attempt",
        "user_id": "user-uuid",
        "ip_address": "192.168.1.100",
        "user_agent": "Mozilla/5.0...",
        "timestamp": "2025-01-15T10:30:00Z",
        "metadata": {
          "login_attempts": 3,
          "account_locked": false
        }
      }
    ],
    "total": 150,
    "summary": {
      "authentication": 45,
      "authorization": 20,
      "data_access": 60,
      "system_change": 15,
      "threat_detection": 10
    }
  }
}
\`\`\`

## Threat Detection

### GET /api/security/threats

Get detected security threats (derived from audit logs).

**Query Parameters:**
- `threat_type` - Filter by threat type
- `status` - Filter by status (active, resolved, investigating)
- `severity` - Filter by severity level

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "threats": [
      {
        "id": "uuid",
        "threat_type": "brute_force_attack",
        "severity": "high",
        "status": "active",
        "description": "Multiple failed login attempts detected",
        "source_ip": "192.168.1.100",
        "target_user": "admin@devops.com",
        "first_detected": "2025-01-15T10:00:00Z",
        "last_activity": "2025-01-15T10:30:00Z",
        "event_count": 15,
        "metadata": {
          "failed_attempts": 15,
          "time_window": "30m",
          "blocked": true
        }
      }
    ],
    "active_threats": 3,
    "resolved_threats": 25
  }
}
\`\`\`

### PUT /api/security/threats/[id]

Update threat status or add investigation notes.

**Request Body:**
\`\`\`json
{
  "status": "resolved",
  "resolution_notes": "False positive - legitimate user with forgotten password",
  "resolved_by": "security-team"
}
\`\`\`

## Audit Logs

### GET /api/security/audit-logs

Get comprehensive audit logs.

**Query Parameters:**
- `action` - Filter by action type
- `user_id` - Filter by user
- `resource_type` - Filter by resource type
- `start_date` - Start date
- `end_date` - End date
- `limit` - Number of results

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "logs": [
      {
        "id": "uuid",
        "user_id": "user-uuid",
        "action": "login",
        "resource_type": "authentication",
        "resource_id": null,
        "ip_address": "192.168.1.100",
        "user_agent": "Mozilla/5.0...",
        "timestamp": "2025-01-15T10:30:00Z",
        "details": {
          "login_method": "password",
          "success": true,
          "session_id": "session-uuid"
        }
      }
    ],
    "total": 1500
  }
}
\`\`\`

### POST /api/security/audit-logs

Create a new audit log entry (system use).

**Request Body:**
\`\`\`json
{
  "user_id": "user-uuid",
  "action": "delete_agent",
  "resource_type": "agent",
  "resource_id": "agent-uuid",
  "ip_address": "192.168.1.100",
  "user_agent": "Mozilla/5.0...",
  "details": {
    "agent_name": "web-server-01",
    "client_id": "client-uuid",
    "reason": "decommissioned"
  }
}
\`\`\`

## Security Metrics

### GET /api/security/metrics

Get security-related metrics and statistics.

**Query Parameters:**
- `timeframe` - Time range (1h, 24h, 7d, 30d)
- `metric_type` - Specific metric type

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "timeframe": "24h",
    "summary": {
      "total_events": 250,
      "security_events": 45,
      "threats_detected": 3,
      "threats_resolved": 2,
      "failed_logins": 12,
      "successful_logins": 156
    },
    "trends": {
      "authentication_events": [
        {
          "timestamp": "2025-01-15T10:00:00Z",
          "successful": 25,
          "failed": 2
        }
      ],
      "threat_detection": [
        {
          "timestamp": "2025-01-15T10:00:00Z",
          "threats_detected": 1,
          "threats_resolved": 0
        }
      ]
    },
    "top_threats": [
      {
        "threat_type": "brute_force_attack",
        "count": 2,
        "severity": "high"
      }
    ]
  }
}
\`\`\`

### GET /api/security/stats

Get security dashboard statistics.

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "active_threats": 3,
    "resolved_threats_today": 5,
    "failed_logins_today": 12,
    "security_events_today": 45,
    "compliance_score": 92.5,
    "risk_level": "medium",
    "recent_activities": [
      {
        "type": "threat_detected",
        "description": "Brute force attack detected",
        "timestamp": "2025-01-15T10:30:00Z",
        "severity": "high"
      }
    ]
  }
}
\`\`\`

## Security Configuration

### GET /api/security/config

Get current security configuration settings.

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
    "session_settings": {
      "timeout": "24h",
      "max_concurrent_sessions": 5
    },
    "threat_detection": {
      "enabled": true,
      "brute_force_threshold": 5,
      "suspicious_activity_monitoring": true
    }
  }
}
\`\`\`

### PUT /api/security/config

Update security configuration (admin only).

**Request Body:**
\`\`\`json
{
  "password_policy": {
    "min_length": 10,
    "require_uppercase": true,
    "require_lowercase": true,
    "require_numbers": true,
    "require_symbols": true
  },
  "threat_detection": {
    "brute_force_threshold": 3
  }
}
\`\`\`

## Compliance Reports

### GET /api/security/compliance/report

Generate compliance report for audit purposes.

**Query Parameters:**
- `start_date` - Report start date
- `end_date` - Report end date
- `format` - Report format (json, pdf, csv)

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "report_id": "uuid",
    "period": {
      "start": "2025-01-01T00:00:00Z",
      "end": "2025-01-15T23:59:59Z"
    },
    "summary": {
      "total_users": 25,
      "total_logins": 1250,
      "failed_logins": 45,
      "security_events": 150,
      "threats_detected": 8,
      "threats_resolved": 6
    },
    "compliance_metrics": {
      "password_compliance": 95.2,
      "access_control_compliance": 98.1,
      "audit_trail_completeness": 100.0
    }
  }
}
