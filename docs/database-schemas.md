# Database Schemas Documentation

This document provides comprehensive information about all database schemas, tables, relationships, and their purposes in the DevOps Platform.

## Overview

The DevOps Platform uses PostgreSQL with advanced features including:
- **Partitioning** for high-performance time-series data
- **JSONB** for flexible configuration storage
- **Encryption** for sensitive data protection
- **Automated cleanup** with retention policies
- **Comprehensive indexing** for optimal query performance

## Core Tables

### 1. Users Table
**Purpose**: Manages user accounts and authentication

\`\`\`sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255),
  password VARCHAR(255),
  password_salt VARCHAR(255),
  role VARCHAR(20) DEFAULT 'USER' CHECK (role IN ('ADMIN', 'USER')),
  usertype VARCHAR(20) DEFAULT 'DEFAULT' CHECK (usertype IN ('DEFAULT', 'AD', 'SYSTEM')),
  clients TEXT DEFAULT '',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
\`\`\`

**Key Features**:
- Supports multiple authentication types (DEFAULT, AD, SYSTEM)
- Role-based access control (ADMIN, USER)
- Client association via comma-separated UUIDs or 'ALL'
- Password salting for security

**Relationships**:
- Referenced by: `agents`, `jobs`, `requests`, `audit_logs`, `threat_detections`, `security_events`, `notification_channels`, `app_notifications`

### 2. Clients Table
**Purpose**: Manages client organizations and their configurations

\`\`\`sql
CREATE TABLE clients (
  id SERIAL PRIMARY KEY,
  uuid UUID DEFAULT gen_random_uuid() UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  contact_email VARCHAR(255),
  contact_phone VARCHAR(50),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
\`\`\`

**Key Features**:
- Auto-generated UUID for external references
- Contact information storage
- Multi-tenant architecture support

**Relationships**:
- Referenced by: `agents`, `jobs`

### 3. Agents Table
**Purpose**: Manages monitoring agents and their configurations

\`\`\`sql
CREATE TABLE agents (
  id SERIAL PRIMARY KEY,
  agent_id UUID DEFAULT gen_random_uuid() UNIQUE NOT NULL,
  agent_name VARCHAR(255) NOT NULL,
  description TEXT,
  hostname VARCHAR(255) UNIQUE NOT NULL,
  ip_address VARCHAR(45) NOT NULL,
  port INTEGER DEFAULT 22,
  status VARCHAR(20) DEFAULT 'OFFLINE' CHECK (status IN ('ONLINE', 'OFFLINE', 'ERROR', 'MAINTENANCE')),
  version VARCHAR(50),
  os VARCHAR(100),
  cpu VARCHAR(255),
  memory VARCHAR(100),
  disk VARCHAR(100),
  environment TEXT[],
  client_uuid UUID REFERENCES clients(uuid) ON DELETE SET NULL,
  parameters JSONB DEFAULT '{}',
  last_seen TIMESTAMP WITH TIME ZONE,
  -- Feature switches for JAR configuration
  feature_scrape_logs BOOLEAN DEFAULT true,
  feature_scrape_dockerlogs BOOLEAN DEFAULT false,
  feature_scrape_metrics BOOLEAN DEFAULT true,
  feature_scrape_dockermetrics BOOLEAN DEFAULT false,
  feature_config_updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
\`\`\`

**Key Features**:
- UUID-based identification for external systems
- Dynamic feature configuration for JAR files
- System information tracking (OS, CPU, memory, disk)
- JSONB parameters for flexible configuration
- Status monitoring with last seen timestamps

**Relationships**:
- References: `clients(uuid)`
- Referenced by: `jobs`, `schedules`, `audit_logs`, `scrape_metrics`, `scrape_logs`

### 4. Jobs Table
**Purpose**: Manages scheduled and on-demand job executions

\`\`\`sql
CREATE TABLE jobs (
  id SERIAL PRIMARY KEY,
  job_name VARCHAR(255) NOT NULL,
  description TEXT,
  command TEXT NOT NULL,
  status VARCHAR(20) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED')),
  priority VARCHAR(20) DEFAULT 'MEDIUM' CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
  output TEXT,
  error_output TEXT,
  exit_code INTEGER,
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  agent_id UUID REFERENCES agents(agent_id) ON DELETE CASCADE,
  client_uuid UUID REFERENCES clients(uuid) ON DELETE SET NULL,
  created_by INTEGER REFERENCES users(id)
);
\`\`\`

**Key Features**:
- Priority-based execution
- Comprehensive status tracking
- Output and error capture
- Multi-tenant support via client association

**Relationships**:
- References: `agents(agent_id)`, `clients(uuid)`, `users(id)`
- Referenced by: `schedules`, `audit_logs`, `job_notification_channels`

### 5. Schedules Table
**Purpose**: Manages cron-based job scheduling

\`\`\`sql
CREATE TABLE schedules (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  cron_pattern VARCHAR(100) NOT NULL,
  is_active BOOLEAN DEFAULT true,
  timezone VARCHAR(50) DEFAULT 'UTC',
  next_run TIMESTAMP WITH TIME ZONE,
  last_run TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  job_id INTEGER REFERENCES jobs(id) ON DELETE CASCADE,
  agent_id UUID REFERENCES agents(agent_id) ON DELETE CASCADE
);
\`\`\`

**Key Features**:
- Cron pattern support for flexible scheduling
- Timezone-aware scheduling
- Active/inactive toggle
- Next/last run tracking

**Relationships**:
- References: `jobs(id)`, `agents(agent_id)`

## Monitoring & Logging Tables

### 6. Audit Logs Table (Partitioned)
**Purpose**: Comprehensive audit trail with log type classification

\`\`\`sql
CREATE TABLE audit_logs (
    id BIGSERIAL,
    action VARCHAR(255) NOT NULL,
    resource VARCHAR(255) NOT NULL,
    user_id INTEGER REFERENCES users(id),
    agent_id UUID REFERENCES agents(agent_id),
    job_id INTEGER REFERENCES jobs(id),
    details JSONB,
    ip_address INET,
    user_agent TEXT,
    severity VARCHAR(50) DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'critical', 'error')),
    log_type VARCHAR(50) DEFAULT 'application' CHECK (log_type IN ('security', 'compliance', 'application', 'performance', 'system')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP WITH TIME ZONE DEFAULT (CURRENT_TIMESTAMP + INTERVAL '3 months'),
    PRIMARY KEY (id, created_at)
) PARTITION BY RANGE (created_at);
\`\`\`

**Key Features**:
- **Monthly partitioning** for performance (13 partitions)
- **Five log types**: security, compliance, application, performance, system
- **Automatic expiration** with configurable retention
- **JSONB details** for flexible data storage
- **Comprehensive indexing** for fast queries

**Partitions**:
- `audit_logs_2024_12` through `audit_logs_2025_12`
- Automatic partition management

### 7. Scrape Metrics Table (Partitioned)
**Purpose**: Time-series metrics data from monitoring agents

\`\`\`sql
CREATE TABLE scrape_metrics (
  id SERIAL,
  agent_id UUID REFERENCES agents(agent_id) ON DELETE CASCADE,
  agent_name VARCHAR(255) NOT NULL,
  hostname VARCHAR(255) NOT NULL,
  -- CPU Metrics
  cpu_usage_percent DECIMAL(5,2),
  cpu_user_percent DECIMAL(5,2),
  cpu_system_percent DECIMAL(5,2),
  cpu_idle_percent DECIMAL(5,2),
  cpu_iowait_percent DECIMAL(5,2),
  cpu_cores INTEGER,
  load_average_1m DECIMAL(10,2),
  load_average_5m DECIMAL(10,2),
  load_average_15m DECIMAL(10,2),
  -- Memory Metrics
  memory_total_bytes BIGINT,
  memory_used_bytes BIGINT,
  memory_free_bytes BIGINT,
  memory_available_bytes BIGINT,
  memory_cached_bytes BIGINT,
  memory_buffers_bytes BIGINT,
  memory_usage_percent DECIMAL(5,2),
  swap_total_bytes BIGINT,
  swap_used_bytes BIGINT,
  swap_usage_percent DECIMAL(5,2),
  -- Disk Metrics
  disk_total_bytes BIGINT,
  disk_used_bytes BIGINT,
  disk_free_bytes BIGINT,
  disk_usage_percent DECIMAL(5,2),
  disk_read_bytes_per_sec BIGINT,
  disk_write_bytes_per_sec BIGINT,
  disk_read_ops_per_sec INTEGER,
  disk_write_ops_per_sec INTEGER,
  disk_io_util_percent DECIMAL(5,2),
  -- Network Metrics
  network_rx_bytes_per_sec BIGINT,
  network_tx_bytes_per_sec BIGINT,
  network_rx_packets_per_sec INTEGER,
  network_tx_packets_per_sec INTEGER,
  network_rx_errors INTEGER,
  network_tx_errors INTEGER,
  network_rx_dropped INTEGER,
  network_tx_dropped INTEGER,
  -- System Metrics
  uptime_seconds BIGINT,
  processes_total INTEGER,
  processes_running INTEGER,
  processes_sleeping INTEGER,
  processes_zombie INTEGER,
  file_descriptors_used INTEGER,
  file_descriptors_max INTEGER,
  -- Application Metrics
  api_response_time_ms INTEGER,
  database_connections_active INTEGER,
  database_connections_max INTEGER,
  database_query_time_ms INTEGER,
  -- Timestamps
  scraped_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '7 days'),
  PRIMARY KEY (id, hostname)
) PARTITION BY HASH (hostname);
\`\`\`

**Key Features**:
- **Hash partitioning** by hostname (4 partitions)
- **Comprehensive metrics**: CPU, memory, disk, network, system, application
- **Automatic expiration** (7 days default)
- **NetData-compatible** metric structure

**Partitions**:
- `scrape_metrics_p0` through `scrape_metrics_p3`

### 8. Scrape Logs Table (Partitioned)
**Purpose**: Application and system logs from monitoring agents

\`\`\`sql
CREATE TABLE scrape_logs (
  id BIGSERIAL,
  agent_id UUID REFERENCES agents(agent_id) ON DELETE CASCADE,
  agent_name VARCHAR(255) NOT NULL,
  hostname VARCHAR(255) NOT NULL,
  -- Log metadata
  log_level VARCHAR(20) NOT NULL CHECK (log_level IN ('DEBUG', 'INFO', 'WARN', 'ERROR', 'FATAL')),
  log_source VARCHAR(100) NOT NULL,
  log_category VARCHAR(50) DEFAULT 'general',
  -- Log content
  message TEXT NOT NULL,
  structured_data JSONB DEFAULT '{}',
  -- Context information
  process_id INTEGER,
  thread_id VARCHAR(50),
  correlation_id UUID,
  session_id VARCHAR(100),
  -- Performance metrics
  response_time_ms INTEGER,
  memory_usage_bytes BIGINT,
  cpu_usage_percent DECIMAL(5,2),
  -- Network/request context
  client_ip INET,
  user_agent TEXT,
  request_method VARCHAR(10),
  request_path TEXT,
  status_code INTEGER,
  -- Error context
  error_code VARCHAR(50),
  stack_trace TEXT,
  exception_type VARCHAR(100),
  -- Timestamps
  logged_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  ingested_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '30 days'),
  PRIMARY KEY (id, hostname)
) PARTITION BY HASH (hostname);
\`\`\`

**Key Features**:
- **Hash partitioning** by hostname (4 partitions)
- **Structured logging** with JSONB support
- **Request tracing** with correlation IDs
- **Error context** capture
- **Performance metrics** integration

**Partitions**:
- `scrape_logs_p0` through `scrape_logs_p3`

## Security Tables

### 9. Threat Detections Table
**Purpose**: Security threat detection and management

\`\`\`sql
CREATE TABLE threat_detections (
    id SERIAL PRIMARY KEY,
    threat_type VARCHAR(100) NOT NULL,
    severity VARCHAR(20) NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    source_ip INET,
    user_id INTEGER REFERENCES users(id),
    details JSONB NOT NULL DEFAULT '{}',
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'resolved', 'false_positive')),
    detected_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP WITH TIME ZONE,
    resolved_by INTEGER REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
\`\`\`

**Key Features**:
- Threat classification and severity levels
- Resolution tracking with user attribution
- IP-based threat correlation

### 10. Security Events Table
**Purpose**: Security event logging and analysis

\`\`\`sql
CREATE TABLE security_events (
    id SERIAL PRIMARY KEY,
    event_type VARCHAR(100) NOT NULL,
    event_category VARCHAR(50) NOT NULL CHECK (event_category IN ('authentication', 'authorization', 'data_access', 'system_change', 'threat_detection')),
    severity VARCHAR(20) NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    source_ip INET,
    user_id INTEGER REFERENCES users(id),
    user_agent TEXT,
    event_data JSONB NOT NULL DEFAULT '{}',
    risk_score INTEGER DEFAULT 0 CHECK (risk_score >= 0 AND risk_score <= 100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP WITH TIME ZONE DEFAULT (CURRENT_TIMESTAMP + INTERVAL '3 months')
);
\`\`\`

**Key Features**:
- Event categorization for security analysis
- Risk scoring (0-100 scale)
- Automatic expiration for data lifecycle management

## Request Management Tables

### 11. Requests Table
**Purpose**: Manages user requests and workflow

\`\`\`sql
CREATE TABLE requests (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'rejected')),
  priority VARCHAR(20) DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  requested_by INTEGER REFERENCES users(id),
  assigned_to INTEGER REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
\`\`\`

**Key Features**:
- Workflow status tracking
- Priority-based processing
- User assignment and tracking

**Relationships**:
- References: `users(id)` for requester and assignee
- Referenced by: `app_notifications`

## Notification System Tables

### 12. Notification Channels Table
**Purpose**: Manages notification delivery channels with encryption

\`\`\`sql
CREATE TABLE notification_channels (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  type VARCHAR(50) NOT NULL CHECK (type IN ('slack', 'webhook', 'email', 'gmail', 'outlook')),
  configuration JSONB NOT NULL DEFAULT '{}',
  is_active BOOLEAN DEFAULT true,
  description TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
\`\`\`

**Key Features**:
- **Multiple channel types**: Slack, webhook, email, Gmail, Outlook
- **Encrypted configuration**: Automatic encryption of sensitive data
- **JSONB configuration**: Flexible channel-specific settings

**Encryption Trigger**:
- Automatically encrypts passwords, API keys, webhook URLs, and tokens
- Uses `encrypt_sensitive_data()` function for security

### 13. Job Notification Channels Table
**Purpose**: Links jobs to notification channels

\`\`\`sql
CREATE TABLE job_notification_channels (
  id SERIAL PRIMARY KEY,
  job_id INTEGER REFERENCES jobs(id) ON DELETE CASCADE,
  channel_id INTEGER REFERENCES notification_channels(id) ON DELETE CASCADE,
  event_types TEXT[] DEFAULT ARRAY['completed', 'failed', 'started'],
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(job_id, channel_id)
);
\`\`\`

**Key Features**:
- Many-to-many relationship between jobs and channels
- Event-specific notifications (started, completed, failed)
- Prevents duplicate channel assignments

### 14. App Notifications Table
**Purpose**: User inbox-style notifications for request lifecycle

\`\`\`sql
CREATE TABLE app_notifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  request_id INTEGER REFERENCES requests(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(50) DEFAULT 'info' CHECK (type IN ('info', 'warning', 'error', 'success', 'request_assigned', 'request_started', 'request_progress', 'request_completed')),
  is_read BOOLEAN DEFAULT false,
  action_url TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  read_at TIMESTAMP WITH TIME ZONE,
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '30 days')
);
\`\`\`

**Key Features**:
- **Request lifecycle notifications**: assigned, started, progress, completed
- **Read/unread tracking** with timestamps
- **Action URLs** for direct navigation
- **Metadata storage** for additional context
- **Automatic expiration** (30 days default)

## Configuration Table

### 15. App Config Table
**Purpose**: System-wide configuration with encryption support

\`\`\`sql
CREATE TABLE app_config (
  id SERIAL PRIMARY KEY,
  config_key VARCHAR(255) UNIQUE NOT NULL,
  config_value TEXT,
  is_encrypted BOOLEAN DEFAULT false,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
\`\`\`

**Key Features**:
- **Encrypted values** for sensitive configuration
- **Comprehensive settings**: security, notifications, retention, email
- **Log type configuration** for the five monitoring categories

**Key Configuration Categories**:
- **Application Settings**: name, timezone, language, maintenance mode
- **Security Settings**: HTTPS, password policies, 2FA, IP whitelist
- **Notification Settings**: email, Slack, webhook configurations
- **Log Retention**: separate retention for each log type
- **Email Configuration**: SMTP, OAuth settings with encryption

## Performance Optimizations

### Indexing Strategy

**Primary Indexes**:
- All foreign keys have dedicated indexes
- Time-based queries optimized with DESC indexes
- Composite indexes for common query patterns

**Specialized Indexes**:
- **GIN indexes** for JSONB columns (details, parameters, structured_data)
- **Partial indexes** for filtered queries (WHERE conditions)
- **Composite indexes** for multi-column queries

**Partitioned Table Indexes**:
- Each partition has its own index set
- Partition key included in all indexes
- Optimized for time-series and hostname-based queries

### Partitioning Strategy

**Audit Logs**: Range partitioning by `created_at` (monthly)
- Enables efficient time-based queries
- Automatic partition pruning
- Easy partition maintenance

**Scrape Metrics/Logs**: Hash partitioning by `hostname`
- Distributes load across partitions
- Enables parallel query execution
- Scales with number of monitored hosts

## Data Lifecycle Management

### Retention Policies

**Configurable Retention**:
- **Security logs**: 90 days (configurable)
- **Compliance logs**: 365 days (configurable)
- **Application logs**: 30 days (configurable)
- **Performance logs**: 7 days (configurable)
- **System logs**: 30 days (configurable)
- **Scrape metrics**: 7 days (configurable)
- **Scrape logs**: 30 days (configurable)

**Automatic Cleanup**:
- `cleanup_expired_audit_logs()` function
- Scheduled via cron (daily at 2 AM)
- Configurable cleanup schedule
- Audit trail of cleanup operations

### Views and Functions

**Recent Critical Events View**:
\`\`\`sql
CREATE OR REPLACE VIEW recent_critical_events AS
SELECT 'audit' as source, id, action as event_type, resource, user_id, details, ip_address, severity, created_at
FROM audit_logs 
WHERE severity IN ('critical', 'error') AND created_at >= NOW() - INTERVAL '24 hours'
UNION ALL
SELECT 'threat' as source, id, threat_type as event_type, 'Security' as resource, user_id, details, source_ip as ip_address, severity, detected_at as created_at
FROM threat_detections 
WHERE status = 'active' AND detected_at >= NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC;
\`\`\`

**Compliance Score Function**:
\`\`\`sql
CREATE OR REPLACE FUNCTION calculate_compliance_score() RETURNS DECIMAL(5,2)
\`\`\`
- Calculates real-time compliance score (0-100)
- Factors in failed logins, active threats, critical events
- Used for security dashboards and reporting

**Encryption Functions**:
\`\`\`sql
CREATE OR REPLACE FUNCTION encrypt_sensitive_data(data TEXT, key_name TEXT DEFAULT 'default') RETURNS TEXT
CREATE OR REPLACE FUNCTION decrypt_sensitive_data(encrypted_data TEXT, key_name TEXT DEFAULT 'default') RETURNS TEXT
\`\`\`
- Placeholder functions for data encryption
- Production implementation should use pgcrypto extension
- Automatic encryption via triggers

## Relationships Diagram

\`\`\`
users (1) ←→ (M) agents
users (1) ←→ (M) jobs
users (1) ←→ (M) requests
users (1) ←→ (M) app_notifications

clients (1) ←→ (M) agents
clients (1) ←→ (M) jobs

agents (1) ←→ (M) jobs
agents (1) ←→ (M) schedules
agents (1) ←→ (M) scrape_metrics
agents (1) ←→ (M) scrape_logs

jobs (1) ←→ (M) schedules
jobs (1) ←→ (M) job_notification_channels

requests (1) ←→ (M) app_notifications

notification_channels (1) ←→ (M) job_notification_channels
\`\`\`

## Migration and Maintenance

### Adding New Partitions

**Monthly Audit Log Partitions**:
\`\`\`sql
CREATE TABLE audit_logs_2026_01 PARTITION OF audit_logs 
FOR VALUES FROM ('2026-01-01') TO ('2026-02-01');
\`\`\`

**Hash Partitions for New Hosts**:
\`\`\`sql
-- Automatically handled by hash partitioning
-- New hostnames distributed across existing partitions
\`\`\`

### Schema Updates

**Adding New Columns**:
\`\`\`sql
ALTER TABLE agents ADD COLUMN new_feature_flag BOOLEAN DEFAULT false;
\`\`\`

**Updating Constraints**:
\`\`\`sql
ALTER TABLE jobs DROP CONSTRAINT jobs_status_check;
ALTER TABLE jobs ADD CONSTRAINT jobs_status_check 
CHECK (status IN ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED', 'PAUSED'));
\`\`\`

### Backup and Recovery

**Schema Backup**:
\`\`\`bash
pg_dump -s devops_platform > schema_backup.sql
\`\`\`

**Data Backup with Partitions**:
\`\`\`bash
pg_dump -t audit_logs* -t scrape_metrics* -t scrape_logs* devops_platform > data_backup.sql
\`\`\`

**Point-in-Time Recovery**:
- WAL archiving enabled
- Partition-aware recovery procedures
- Configuration backup integration

This comprehensive database schema provides a robust foundation for the DevOps Platform with optimized performance, security, and maintainability features.
