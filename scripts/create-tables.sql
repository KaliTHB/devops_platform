-- SSH Tunnel Management Platform - Database Schema
-- Consolidated table creation script with all migrations included

-- public.users definition

-- Drop table

-- DROP TABLE public.users;

CREATE TABLE public.users (
	id serial4 NOT NULL,
	email varchar(255) NOT NULL,
	"name" varchar(255) NULL,
	"password" varchar(255) NULL,
	password_salt varchar(255) NULL,
	"role" varchar(20) NULL DEFAULT 'USER'::character varying,
	usertype varchar(20) NULL DEFAULT 'DEFAULT'::character varying,
	clients text NULL DEFAULT ''::text,
	created_at timestamptz NULL DEFAULT now(),
	updated_at timestamptz NULL DEFAULT now(),
	full_name varchar(255) NULL,
	is_active bool NULL DEFAULT true,
	last_login timestamp NULL,
	CONSTRAINT users_email_key UNIQUE (email),
	CONSTRAINT users_pkey PRIMARY KEY (id),
	CONSTRAINT users_role_check CHECK (((role)::text = ANY ((ARRAY['ADMIN'::character varying, 'USER'::character varying])::text[]))),
	CONSTRAINT users_usertype_check CHECK (((usertype)::text = ANY ((ARRAY['DEFAULT'::character varying, 'AD'::character varying, 'SYSTEM'::character varying])::text[])))
);
CREATE INDEX idx_users_last_login ON public.users USING btree (last_login);

-- Create clients table (no dependencies)
CREATE TABLE IF NOT EXISTS clients (
  id SERIAL PRIMARY KEY,
  client_id UUID DEFAULT gen_random_uuid() UNIQUE NOT NULL, -- Renamed uuid to client_id
  name VARCHAR(255) NOT NULL,
  description TEXT, -- Removed NOT NULL constraint to make description optional
  contact_email VARCHAR(255),
  contact_phone VARCHAR(50),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS agents (
  -- Primary keys and identifiers
  id SERIAL PRIMARY KEY,
  agent_id UUID DEFAULT gen_random_uuid() UNIQUE NOT NULL,
  
  -- Basic agent information (from UI forms)
  agent_name VARCHAR(255) NOT NULL,
  description TEXT,
  
  -- Network and connection details
  hostname VARCHAR(255) NULL,
  ip_address VARCHAR(45) NULL,
  port INTEGER DEFAULT 22,
  
  -- Status and health monitoring
  status VARCHAR(20) DEFAULT 'OFFLINE' 
    CHECK (status IN ('ONLINE', 'OFFLINE', 'ERROR', 'MAINTENANCE')),
  last_seen TIMESTAMP WITH TIME ZONE,
  
  -- System information (populated by agent)
  version VARCHAR(50),
  os VARCHAR(100),
  cpu VARCHAR(255),
  memory VARCHAR(100),
  disk VARCHAR(100),
  
  -- Environment and deployment configuration
  environment TEXT[], -- production, staging, development, testing
  
  -- Client relationship (multi-tenancy)
  client_uuid UUID REFERENCES clients(client_id) ON DELETE SET NULL,
  
  -- Agent configuration and features
  parameters JSONB DEFAULT '{}',
  agent_features TEXT[] DEFAULT '{}', -- Array of enabled features from app_config
  
  -- Feature flags for JAR configuration (from UI checkboxes)
  feature_scrape_logs BOOLEAN DEFAULT true,
  feature_scrape_dockerlogs BOOLEAN DEFAULT false,
  feature_scrape_metrics BOOLEAN DEFAULT true,
  feature_scrape_dockermetrics BOOLEAN DEFAULT false,
  feature_config_updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Audit timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);


-- Create jobs table (depends on agents, clients, users)
CREATE TABLE IF NOT EXISTS jobs (
  id SERIAL PRIMARY KEY,
  job_name VARCHAR(255) NOT NULL, -- Renamed name to job_name
  description TEXT, -- Removed NOT NULL constraint to make description optional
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
  agent_id UUID REFERENCES agents(agent_id) ON DELETE CASCADE, -- Fixed to reference agents.agent_id (UUID) instead of agents.id
  client_uuid UUID REFERENCES clients(client_id) ON DELETE SET NULL, -- Updated to reference client_id instead of uuid
  created_by INTEGER REFERENCES users(id)
);

-- Create schedules table if it doesn't exist
CREATE TABLE IF NOT EXISTS schedules (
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

-- Consolidated roles table from separate migration
-- Create roles table for role-based access control
CREATE TABLE IF NOT EXISTS roles (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) UNIQUE NOT NULL,
  description TEXT,
  permissions JSONB DEFAULT '{}', -- Store role permissions as JSON
  is_active BOOLEAN DEFAULT true,
  created_by INTEGER REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create groups table for role-based access control
CREATE TABLE IF NOT EXISTS groups (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) UNIQUE NOT NULL,
  description TEXT, -- Removed NOT NULL constraint to make description optional
  role VARCHAR(20) DEFAULT 'user' CHECK (role IN ('admin', 'user')),
  clients TEXT DEFAULT 'ALL', -- Comma-separated client IDs or 'ALL' for full access
  is_active BOOLEAN DEFAULT true,
  created_by INTEGER REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create group_members junction table for many-to-many relationship
CREATE TABLE IF NOT EXISTS group_members (
  id SERIAL PRIMARY KEY,
  group_id INTEGER REFERENCES groups(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  added_by INTEGER REFERENCES users(id),
  added_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(group_id, user_id) -- Prevent duplicate memberships
);

-- Create app_notifications table for user notifications
CREATE TABLE IF NOT EXISTS app_notifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(50) NOT NULL CHECK (type IN ('request_assigned', 'request_started', 'request_progress', 'request_completed', 'job_failed', 'agent_offline', 'system_alert')),
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  metadata JSONB DEFAULT '{}',
  request_id INTEGER REFERENCES requests(id) ON DELETE CASCADE
  is_read BOOLEAN DEFAULT false,
  read_at TIMESTAMP WITH TIME ZONE,
  action_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '30 days')
);

-- Create notification_channels table for notification delivery configuration
CREATE TABLE IF NOT EXISTS notification_channels (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  type VARCHAR(50) NOT NULL CHECK (type IN ('email', 'slack', 'webhook', 'sms', 'microsoft', 'discord')), -- Added microsoft and discord integration types
  configuration JSONB NOT NULL DEFAULT '{}',
  is_active BOOLEAN DEFAULT true,
  description TEXT, -- Added description column that was missing
  created_by INTEGER REFERENCES users(id), -- Added created_by column that was missing
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create job_notification_channels table for job-specific notification routing
CREATE TABLE IF NOT EXISTS job_notification_channels (
  id SERIAL PRIMARY KEY,
  job_id INTEGER REFERENCES jobs(id) ON DELETE CASCADE,
  notification_channel_id INTEGER REFERENCES notification_channels(id) ON DELETE CASCADE,
  event_types TEXT[] DEFAULT ARRAY['failed', 'completed'],
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(job_id, notification_channel_id)
);

-- Consolidated audit_logs table with location and client_id columns from migrations
-- Create audit_logs table with all migration columns included
CREATE TABLE IF NOT EXISTS audit_logs (
    id BIGSERIAL,
    action VARCHAR(255) NOT NULL,
    resource VARCHAR(255) NOT NULL,
    user_id INTEGER REFERENCES users(id), -- Fixed to use INTEGER and proper foreign key
    agent_id UUID REFERENCES agents(agent_id), -- Fixed to reference agents.agent_id (UUID)
    job_id INTEGER REFERENCES jobs(id), -- Fixed to use INTEGER and proper foreign key
    client_id UUID REFERENCES clients(client_id) ON DELETE SET NULL, -- Added from migration
    details JSONB,
    ip_address INET,
    user_agent TEXT,
    location_country VARCHAR(100), -- Added from location migration
    location_state VARCHAR(100), -- Added from location migration
    location_city VARCHAR(100), -- Added from location migration
    location_full TEXT, -- Added from location migration
    severity VARCHAR(50) DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'critical', 'error')),
    log_type VARCHAR(50) DEFAULT 'application' CHECK (log_type IN ('security', 'compliance', 'application', 'performance', 'system')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP WITH TIME ZONE DEFAULT (CURRENT_TIMESTAMP + INTERVAL '3 months'),
    
    PRIMARY KEY (id, created_at) -- Composite primary key including partition key
) PARTITION BY RANGE (created_at);

-- Create monthly partitions for audit_logs for the current and next 12 months
CREATE TABLE IF NOT EXISTS audit_logs_2024_12 PARTITION OF audit_logs 
FOR VALUES FROM ('2024-12-01') TO ('2025-01-01');

CREATE TABLE IF NOT EXISTS audit_logs_2025_01 PARTITION OF audit_logs 
FOR VALUES FROM ('2025-01-01') TO ('2025-02-01');

CREATE TABLE IF NOT EXISTS audit_logs_2025_02 PARTITION OF audit_logs 
FOR VALUES FROM ('2025-02-01') TO ('2025-03-01');

CREATE TABLE IF NOT EXISTS audit_logs_2025_03 PARTITION OF audit_logs 
FOR VALUES FROM ('2025-03-01') TO ('2025-04-01');

CREATE TABLE IF NOT EXISTS audit_logs_2025_04 PARTITION OF audit_logs 
FOR VALUES FROM ('2025-04-01') TO ('2025-05-01');

CREATE TABLE IF NOT EXISTS audit_logs_2025_05 PARTITION OF audit_logs 
FOR VALUES FROM ('2025-05-01') TO ('2025-06-01');

CREATE TABLE IF NOT EXISTS audit_logs_2025_06 PARTITION OF audit_logs 
FOR VALUES FROM ('2025-06-01') TO ('2025-07-01');

CREATE TABLE IF NOT EXISTS audit_logs_2025_07 PARTITION OF audit_logs 
FOR VALUES FROM ('2025-07-01') TO ('2025-08-01');

CREATE TABLE IF NOT EXISTS audit_logs_2025_08 PARTITION OF audit_logs 
FOR VALUES FROM ('2025-08-01') TO ('2025-09-01');

CREATE TABLE IF NOT EXISTS audit_logs_2025_09 PARTITION OF audit_logs 
FOR VALUES FROM ('2025-09-01') TO ('2025-10-01');

CREATE TABLE IF NOT EXISTS audit_logs_2025_10 PARTITION OF audit_logs 
FOR VALUES FROM ('2025-10-01') TO ('2025-11-01');

CREATE TABLE IF NOT EXISTS audit_logs_2025_11 PARTITION OF audit_logs 
FOR VALUES FROM ('2025-11-01') TO ('2025-12-01');

CREATE TABLE IF NOT EXISTS audit_logs_2025_12 PARTITION OF audit_logs 
FOR VALUES FROM ('2025-12-01') TO ('2026-01-01');

-- First, create the requests table
CREATE TABLE IF NOT EXISTS requests (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    subject VARCHAR(255), -- For compatibility with existing API code
    description TEXT,
    status VARCHAR(50) DEFAULT 'open' CHECK (status IN ('open', 'pending', 'in_progress', 'completed', 'rejected', 'closed')),
    priority VARCHAR(20) DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
    category VARCHAR(100) DEFAULT 'general',
    
    -- User relationships
    requested_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    assigned_to INTEGER REFERENCES users(id) ON DELETE SET NULL,
    requestor_email VARCHAR(255),
    requested_by_email VARCHAR(255), -- For compatibility with existing API code
    
    -- File attachments
    attachment_paths TEXT[], -- Array of file paths
    
    -- Metadata
    data JSONB DEFAULT '{}',
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    due_date TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE
);

-- Create the request_comments table
CREATE TABLE IF NOT EXISTS request_comments (
    id SERIAL PRIMARY KEY,
    request_id INTEGER REFERENCES requests(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    content TEXT NOT NULL,
    
    -- Metadata
    metadata JSONB DEFAULT '{}',
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_requests_status ON requests(status);
CREATE INDEX IF NOT EXISTS idx_requests_priority ON requests(priority);
CREATE INDEX IF NOT EXISTS idx_requests_requested_by ON requests(requested_by);
CREATE INDEX IF NOT EXISTS idx_requests_assigned_to ON requests(assigned_to);
CREATE INDEX IF NOT EXISTS idx_requests_created_at ON requests(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_requests_category ON requests(category);

CREATE INDEX IF NOT EXISTS idx_request_comments_request_id ON request_comments(request_id);
CREATE INDEX IF NOT EXISTS idx_request_comments_user_id ON request_comments(user_id);
CREATE INDEX IF NOT EXISTS idx_request_comments_created_at ON request_comments(created_at DESC);

-- Create security_events view from audit_logs table
CREATE OR REPLACE VIEW security_events AS
SELECT 
    id,
    action as event_type,
    CASE 
        WHEN action IN ('user_login', 'failed_login', 'user_logout', 'password_change') THEN 'authentication'
        WHEN action IN ('access_denied', 'permission_check', 'role_change') THEN 'authorization'
        WHEN action IN ('data_access', 'file_download', 'data_export') THEN 'data_access'
        WHEN action IN ('config_change', 'system_update', 'user_create', 'user_delete') THEN 'system_change'
        WHEN action IN ('threat_detected', 'suspicious_activity', 'security_alert') THEN 'threat_detection'
        ELSE 'other'
    END as event_category,
    severity,
    ip_address as source_ip,
    user_id,
    user_agent,
    details as event_data,
    CASE 
        WHEN severity = 'critical' THEN 90
        WHEN severity = 'error' THEN 70
        WHEN severity = 'warning' THEN 50
        WHEN severity = 'info' THEN 20
        ELSE 10
    END as risk_score,
    created_at,
    expires_at
FROM audit_logs 
WHERE log_type = 'security';

-- Create threat_detections view from audit_logs table
CREATE OR REPLACE VIEW threat_detections AS
SELECT 
    id,
    COALESCE(details->>'threat_type', action) as threat_type,
    severity,
    ip_address as source_ip,
    user_id,
    details,
    CASE 
        WHEN details->>'status' IS NOT NULL THEN details->>'status'
        WHEN severity = 'critical' THEN 'active'
        ELSE 'resolved'
    END as status,
    created_at as detected_at,
    CASE 
        WHEN details->>'resolved_at' IS NOT NULL THEN (details->>'resolved_at')::timestamp with time zone
        WHEN severity != 'critical' THEN created_at + INTERVAL '1 hour'
        ELSE NULL
    END as resolved_at,
    CASE 
        WHEN details->>'resolved_by' IS NOT NULL THEN (details->>'resolved_by')::integer
        ELSE NULL
    END as resolved_by,
    created_at,
    created_at as updated_at
FROM audit_logs 
WHERE log_type = 'security' 
AND (action LIKE '%threat%' OR action LIKE '%suspicious%' OR severity = 'critical');

-- Create scrape_metrics table with hostname-based partitioning (depends on agents)
CREATE TABLE IF NOT EXISTS scrape_metrics (
  id SERIAL,
  agent_id UUID REFERENCES agents(agent_id) ON DELETE CASCADE, -- Fixed to reference agents.agent_id (UUID)
  agent_name VARCHAR(255) NOT NULL, -- 'main' for current app, 'node1', 'node2', etc. for other agents
  hostname VARCHAR(255) NOT NULL,
  
  -- CPU Metrics (similar to netdata)
  cpu_usage_percent DECIMAL(5,2), -- Overall CPU usage percentage
  cpu_user_percent DECIMAL(5,2), -- User space CPU usage
  cpu_system_percent DECIMAL(5,2), -- System/kernel CPU usage
  cpu_idle_percent DECIMAL(5,2), -- CPU idle percentage
  cpu_iowait_percent DECIMAL(5,2), -- CPU waiting for I/O
  cpu_cores INTEGER, -- Number of CPU cores
  load_average_1m DECIMAL(10,2), -- 1-minute load average
  load_average_5m DECIMAL(10,2), -- 5-minute load average
  load_average_15m DECIMAL(10,2), -- 15-minute load average
  
  -- Memory Metrics
  memory_total_bytes BIGINT, -- Total system memory
  memory_used_bytes BIGINT, -- Used memory
  memory_free_bytes BIGINT, -- Free memory
  memory_available_bytes BIGINT, -- Available memory
  memory_cached_bytes BIGINT, -- Cached memory
  memory_buffers_bytes BIGINT, -- Buffer memory
  memory_usage_percent DECIMAL(5,2), -- Memory usage percentage
  swap_total_bytes BIGINT, -- Total swap space
  swap_used_bytes BIGINT, -- Used swap space
  swap_usage_percent DECIMAL(5,2), -- Swap usage percentage
  
  -- Disk Metrics
  disk_total_bytes BIGINT, -- Total disk space
  disk_used_bytes BIGINT, -- Used disk space
  disk_free_bytes BIGINT, -- Free disk space
  disk_usage_percent DECIMAL(5,2), -- Disk usage percentage
  disk_read_bytes_per_sec BIGINT, -- Disk read rate
  disk_write_bytes_per_sec BIGINT, -- Disk write rate
  disk_read_ops_per_sec INTEGER, -- Disk read operations per second
  disk_write_ops_per_sec INTEGER, -- Disk write operations per second
  disk_io_util_percent DECIMAL(5,2), -- Disk I/O utilization
  
  -- Network Metrics
  network_rx_bytes_per_sec BIGINT, -- Network receive rate
  network_tx_bytes_per_sec BIGINT, -- Network transmit rate
  network_rx_packets_per_sec INTEGER, -- Network receive packets per second
  network_tx_packets_per_sec INTEGER, -- Network transmit packets per second
  network_rx_errors INTEGER, -- Network receive errors
  network_tx_errors INTEGER, -- Network transmit errors
  network_rx_dropped INTEGER, -- Network receive dropped packets
  network_tx_dropped INTEGER, -- Network transmit dropped packets
  
  -- System Metrics
  uptime_seconds BIGINT, -- System uptime in seconds
  processes_total INTEGER, -- Total number of processes
  processes_running INTEGER, -- Number of running processes
  processes_sleeping INTEGER, -- Number of sleeping processes
  processes_zombie INTEGER, -- Number of zombie processes
  file_descriptors_used INTEGER, -- Used file descriptors
  file_descriptors_max INTEGER, -- Maximum file descriptors
  
  -- Application-specific metrics
  api_response_time_ms INTEGER, -- API response time in milliseconds
  database_connections_active INTEGER, -- Active database connections
  database_connections_max INTEGER, -- Maximum database connections
  database_query_time_ms INTEGER, -- Average database query time
  
  -- Timestamps and metadata
  scraped_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(), -- When metrics were collected
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '7 days'), -- Auto-cleanup after 7 days
  
  PRIMARY KEY (id, hostname) -- Composite primary key including partition key
) PARTITION BY HASH (hostname);

-- Create partitions for scrape_metrics
CREATE TABLE IF NOT EXISTS scrape_metrics_p0 PARTITION OF scrape_metrics FOR VALUES WITH (modulus 4, remainder 0);
CREATE TABLE IF NOT EXISTS scrape_metrics_p1 PARTITION OF scrape_metrics FOR VALUES WITH (modulus 4, remainder 1);
CREATE TABLE IF NOT EXISTS scrape_metrics_p2 PARTITION OF scrape_metrics FOR VALUES WITH (modulus 4, remainder 2);
CREATE TABLE IF NOT EXISTS scrape_metrics_p3 PARTITION OF scrape_metrics FOR VALUES WITH (modulus 4, remainder 3);

-- Create scrape_logs table with hostname-based partitioning (time series based for log data)
CREATE TABLE IF NOT EXISTS scrape_logs (
  id BIGSERIAL,
  agent_id UUID REFERENCES agents(agent_id) ON DELETE CASCADE,
  agent_name VARCHAR(255) NOT NULL,
  hostname VARCHAR(255) NOT NULL,
  
  -- Log metadata
  log_level VARCHAR(20) NOT NULL CHECK (log_level IN ('DEBUG', 'INFO', 'WARN', 'ERROR', 'FATAL')),
  log_source VARCHAR(100) NOT NULL, -- Source component/service that generated the log
  log_category VARCHAR(50) DEFAULT 'general', -- Category for grouping logs
  
  -- Log content
  message TEXT NOT NULL, -- The actual log message
  structured_data JSONB DEFAULT '{}', -- Additional structured log data
  
  -- Context information
  process_id INTEGER, -- Process ID that generated the log
  thread_id VARCHAR(50), -- Thread identifier
  correlation_id UUID, -- For tracing related log entries
  session_id VARCHAR(100), -- User/system session identifier
  
  -- Performance metrics
  response_time_ms INTEGER, -- Response time if applicable
  memory_usage_bytes BIGINT, -- Memory usage at log time
  cpu_usage_percent DECIMAL(5,2), -- CPU usage at log time
  
  -- Network/request context
  client_ip INET, -- Client IP address if applicable
  user_agent TEXT, -- User agent string if applicable
  request_method VARCHAR(10), -- HTTP method if applicable
  request_path TEXT, -- Request path if applicable
  status_code INTEGER, -- HTTP status code if applicable
  
  -- Error context
  error_code VARCHAR(50), -- Application-specific error code
  stack_trace TEXT, -- Stack trace for errors
  exception_type VARCHAR(100), -- Exception class/type
  
  -- Timestamps (critical for time series)
  logged_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(), -- When the log was originally generated
  ingested_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(), -- When the log was ingested into the system
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '30 days'), -- Auto-cleanup after 30 days
  
  -- Indexing hints for time series optimization
  CONSTRAINT scrape_logs_logged_at_check CHECK (logged_at <= NOW() + INTERVAL '1 hour'), -- Prevent future timestamps
  
  PRIMARY KEY (id, hostname) -- Composite primary key including partition key
) PARTITION BY HASH (hostname);

-- Create partitions for scrape_logs
CREATE TABLE IF NOT EXISTS scrape_logs_p0 PARTITION OF scrape_logs FOR VALUES WITH (modulus 4, remainder 0);
CREATE TABLE IF NOT EXISTS scrape_logs_p1 PARTITION OF scrape_logs FOR VALUES WITH (modulus 4, remainder 1);
CREATE TABLE IF NOT EXISTS scrape_logs_p2 PARTITION OF scrape_logs FOR VALUES WITH (modulus 4, remainder 2);
CREATE TABLE IF NOT EXISTS scrape_logs_p3 PARTITION OF scrape_logs FOR VALUES WITH (modulus 4, remainder 3);

-- Adding system_metrics table for enhanced VM monitoring
CREATE TABLE IF NOT EXISTS system_metrics (
  id SERIAL PRIMARY KEY,
  api_response_time INTEGER DEFAULT 0,
  database_performance INTEGER DEFAULT 0,
  server_load INTEGER DEFAULT 0,
  memory_usage INTEGER DEFAULT 0,
  uptime BIGINT DEFAULT 0,
  process_count INTEGER DEFAULT 0,
  disk_read_bytes BIGINT DEFAULT 0,
  disk_write_bytes BIGINT DEFAULT 0,
  network_bytes_received BIGINT DEFAULT 0,
  network_bytes_sent BIGINT DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS app_config (
  id SERIAL PRIMARY KEY,
  config_key VARCHAR(255) UNIQUE NOT NULL,
  config_value TEXT,
  is_encrypted BOOLEAN DEFAULT false,
  description TEXT, -- Removed NOT NULL constraint to make description optional
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Consolidated all indexes from separate files
-- Create all indexes after tables are created
CREATE INDEX IF NOT EXISTS idx_agents_status ON agents(status);
CREATE INDEX IF NOT EXISTS idx_agents_client_uuid ON agents(client_uuid); -- Updated index to use client_uuid
CREATE INDEX IF NOT EXISTS idx_agents_parameters ON agents USING GIN (parameters);
CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
CREATE INDEX IF NOT EXISTS idx_jobs_agent_id ON jobs(agent_id); -- Now references UUID
CREATE INDEX IF NOT EXISTS idx_jobs_client_uuid ON jobs(client_uuid); -- Updated index to use client_uuid
CREATE INDEX IF NOT EXISTS idx_schedules_is_active ON schedules(is_active);
CREATE INDEX IF NOT EXISTS idx_schedules_agent_id ON schedules(agent_id); -- Now references UUID

-- Indexes for roles and groups tables
CREATE INDEX IF NOT EXISTS idx_roles_name ON roles(name);
CREATE INDEX IF NOT EXISTS idx_roles_is_active ON roles(is_active);
CREATE INDEX IF NOT EXISTS idx_groups_name ON groups(name);
CREATE INDEX IF NOT EXISTS idx_groups_role ON groups(role);
CREATE INDEX IF NOT EXISTS idx_groups_is_active ON groups(is_active);
CREATE INDEX IF NOT EXISTS idx_group_members_group_id ON group_members(group_id);
CREATE INDEX IF NOT EXISTS idx_group_members_user_id ON group_members(user_id);
CREATE INDEX IF NOT EXISTS idx_group_members_added_at ON group_members(added_at DESC);

-- Partitioned table indexes for scrape_metrics
CREATE INDEX IF NOT EXISTS idx_scrape_metrics_agent_id ON scrape_metrics(agent_id, hostname);
CREATE INDEX IF NOT EXISTS idx_scrape_metrics_agent_name ON scrape_metrics(agent_name, hostname);
CREATE INDEX IF NOT EXISTS idx_scrape_metrics_hostname ON scrape_metrics(hostname);
CREATE INDEX IF NOT EXISTS idx_scrape_metrics_scraped_at ON scrape_metrics(scraped_at DESC, hostname);
CREATE INDEX IF NOT EXISTS idx_scrape_metrics_expires_at ON scrape_metrics(expires_at, hostname);
CREATE INDEX IF NOT EXISTS idx_scrape_metrics_cpu_usage ON scrape_metrics(cpu_usage_percent, hostname);
CREATE INDEX IF NOT EXISTS idx_scrape_metrics_memory_usage ON scrape_metrics(memory_usage_percent, hostname);
CREATE INDEX IF NOT EXISTS idx_scrape_metrics_disk_usage ON scrape_metrics(disk_usage_percent, hostname);

-- Partitioned table indexes for scrape_logs
CREATE INDEX IF NOT EXISTS idx_scrape_logs_logged_at ON scrape_logs(logged_at DESC, hostname);
CREATE INDEX IF NOT EXISTS idx_scrape_logs_agent_logged_at ON scrape_logs(agent_id, logged_at DESC, hostname);
CREATE INDEX IF NOT EXISTS idx_scrape_logs_level_logged_at ON scrape_logs(log_level, logged_at DESC, hostname);
CREATE INDEX IF NOT EXISTS idx_scrape_logs_source_logged_at ON scrape_logs(log_source, logged_at DESC, hostname);
CREATE INDEX IF NOT EXISTS idx_scrape_logs_category ON scrape_logs(log_category, hostname);
CREATE INDEX IF NOT EXISTS idx_scrape_logs_agent_name ON scrape_logs(agent_name, hostname);
CREATE INDEX IF NOT EXISTS idx_scrape_logs_hostname ON scrape_logs(hostname);
CREATE INDEX IF NOT EXISTS idx_scrape_logs_expires_at ON scrape_logs(expires_at, hostname);
CREATE INDEX IF NOT EXISTS idx_scrape_logs_correlation_id ON scrape_logs(correlation_id, hostname) WHERE correlation_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_scrape_logs_session_id ON scrape_logs(session_id, hostname) WHERE session_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_scrape_logs_error_code ON scrape_logs(error_code, hostname) WHERE error_code IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_scrape_logs_status_code ON scrape_logs(status_code, hostname) WHERE status_code IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_scrape_logs_client_ip ON scrape_logs(client_ip, hostname) WHERE client_ip IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_scrape_logs_structured_data ON scrape_logs USING GIN (structured_data);
CREATE INDEX IF NOT EXISTS idx_scrape_logs_agent_level_time ON scrape_logs(agent_id, log_level, logged_at DESC, hostname);

-- Audit logs indexes with location and client_id support
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_expires_at ON audit_logs(expires_at);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_agent_id ON audit_logs(agent_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_job_id ON audit_logs(job_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_client_id ON audit_logs(client_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_client ON audit_logs(user_id, client_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_resource ON audit_logs(resource, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_severity ON audit_logs(severity, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_log_type ON audit_logs(log_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_ip_address ON audit_logs(ip_address, created_at DESC) WHERE ip_address IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_audit_logs_location_country ON audit_logs(location_country, created_at DESC) WHERE location_country IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_audit_logs_location_full ON audit_logs(location_full, created_at DESC) WHERE location_full IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_audit_logs_log_type_severity ON audit_logs(log_type, severity, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_log_type ON audit_logs(user_id, log_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action_resource ON audit_logs(action, resource, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_details ON audit_logs USING GIN (details);
CREATE INDEX IF NOT EXISTS idx_audit_logs_security_events ON audit_logs(created_at DESC, severity) WHERE log_type = 'security';
CREATE INDEX IF NOT EXISTS idx_audit_logs_compliance_events ON audit_logs(created_at DESC, action) WHERE log_type = 'compliance';

-- Create views after all tables and indexes
CREATE OR REPLACE VIEW recent_critical_events AS
SELECT 
    'audit' as source,
    id,
    action as event_type,
    resource,
    user_id,
    details,
    ip_address,
    severity,
    created_at
FROM audit_logs 
WHERE severity IN ('critical', 'error') 
    AND created_at >= NOW() - INTERVAL '24 hours'
UNION ALL
SELECT 
    'threat' as source,
    id,
    threat_type as event_type,
    'Security' as resource,
    user_id,
    details,
    source_ip as ip_address,
    severity,
    detected_at as created_at
FROM threat_detections 
WHERE status = 'active'
    AND detected_at >= NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC;

-- Consolidated all functions and triggers
-- Create functions last (after all tables exist)
CREATE OR REPLACE FUNCTION cleanup_expired_audit_logs()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
    deleted_metrics INTEGER;
    deleted_logs INTEGER;
BEGIN
    DELETE FROM audit_logs WHERE expires_at < NOW();
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    
    DELETE FROM security_events WHERE expires_at < NOW();
    
    DELETE FROM scrape_metrics WHERE expires_at < NOW();
    GET DIAGNOSTICS deleted_metrics = ROW_COUNT;
    
    DELETE FROM scrape_logs WHERE expires_at < NOW();
    GET DIAGNOSTICS deleted_logs = ROW_COUNT;
    
    INSERT INTO audit_logs (action, resource, details, severity)
    VALUES (
        'cleanup_expired_logs',
        'System Maintenance',
        jsonb_build_object(
            'deleted_audit_logs', deleted_count, 
            'deleted_scrape_metrics', deleted_metrics,
            'deleted_scrape_logs', deleted_logs
        ),
        'info'
    );
    
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION calculate_compliance_score()
RETURNS DECIMAL(5,2) AS $$
DECLARE
    score DECIMAL(5,2) := 0;
    failed_logins_24h INTEGER;
    active_threats INTEGER;
    recent_critical_events INTEGER;
BEGIN
    SELECT COUNT(*) INTO failed_logins_24h
    FROM audit_logs 
    WHERE action = 'failed_login' 
        AND created_at > NOW() - INTERVAL '24 hours';
    
    score := score - LEAST(failed_logins_24h * 2, 10);
    
    SELECT COUNT(*) INTO active_threats
    FROM threat_detections 
    WHERE status = 'active';
    
    score := score - LEAST(active_threats * 5, 20);
    
    SELECT COUNT(*) INTO recent_critical_events
    FROM audit_logs 
    WHERE severity IN ('critical', 'error') 
        AND created_at > NOW() - INTERVAL '24 hours';
    
    score := score - LEAST(recent_critical_events * 3, 15);
    
    score := 100 + score;
    score := GREATEST(0, LEAST(100, score));
    
    RETURN score;
END;
$$ LANGUAGE plpgsql;

-- Add encryption functions for sensitive configuration data
CREATE OR REPLACE FUNCTION encrypt_sensitive_data(data TEXT, key_name TEXT DEFAULT 'default')
RETURNS TEXT AS $$
BEGIN
  -- In production, use proper encryption with pgcrypto extension
  -- For now, simple base64 encoding as placeholder
  RETURN encode(data::bytea, 'base64');
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION decrypt_sensitive_data(encrypted_data TEXT, key_name TEXT DEFAULT 'default')
RETURNS TEXT AS $$
BEGIN
  -- In production, use proper decryption with pgcrypto extension
  -- For now, simple base64 decoding as placeholder
  RETURN convert_from(decode(encrypted_data, 'base64'), 'UTF8');
END;
$$ LANGUAGE plpgsql;

-- Add trigger to automatically encrypt sensitive notification channel data
CREATE OR REPLACE FUNCTION encrypt_notification_channel_config()
RETURNS TRIGGER AS $$
BEGIN
  -- Encrypt sensitive fields based on channel type
  IF NEW.type = 'email' THEN
    IF NEW.configuration ? 'password' THEN
      NEW.configuration = jsonb_set(
        NEW.configuration,
        '{password}',
        to_jsonb(encrypt_sensitive_data(NEW.configuration->>'password'))
      );
    END IF;
    IF NEW.configuration ? 'client_secret' THEN
      NEW.configuration = jsonb_set(
        NEW.configuration,
        '{client_secret}',
        to_jsonb(encrypt_sensitive_data(NEW.configuration->>'client_secret'))
      );
    END IF;
  ELSIF NEW.type = 'slack' THEN
    IF NEW.configuration ? 'webhook_url' THEN
      NEW.configuration = jsonb_set(
        NEW.configuration,
        '{webhook_url}',
        to_jsonb(encrypt_sensitive_data(NEW.configuration->>'webhook_url'))
      );
    END IF;
    IF NEW.configuration ? 'bot_token' THEN
      NEW.configuration = jsonb_set(
        NEW.configuration,
        '{bot_token}',
        to_jsonb(encrypt_sensitive_data(NEW.configuration->>'bot_token'))
      );
    END IF;
  ELSIF NEW.type = 'webhook' THEN
    IF NEW.configuration ? 'url' THEN
      NEW.configuration = jsonb_set(
        NEW.configuration,
        '{url}',
        to_jsonb(encrypt_sensitive_data(NEW.configuration->>'url'))
      );
    END IF;
    IF NEW.configuration ? 'auth_token' THEN
      NEW.configuration = jsonb_set(
        NEW.configuration,
        '{auth_token}',
        to_jsonb(encrypt_sensitive_data(NEW.configuration->>'auth_token'))
      );
    END IF;
  ELSIF NEW.type = 'microsoft' THEN
    IF NEW.configuration ? 'client_secret' THEN
      NEW.configuration = jsonb_set(
        NEW.configuration,
        '{client_secret}',
        to_jsonb(encrypt_sensitive_data(NEW.configuration->>'client_secret'))
      );
    END IF;
    IF NEW.configuration ? 'refresh_token' THEN
      NEW.configuration = jsonb_set(
        NEW.configuration,
        '{refresh_token}',
        to_jsonb(encrypt_sensitive_data(NEW.configuration->>'refresh_token'))
      );
    END IF;
  ELSIF NEW.type = 'discord' THEN
    IF NEW.configuration ? 'bot_token' THEN
      NEW.configuration = jsonb_set(
        NEW.configuration,
        '{bot_token}',
        to_jsonb(encrypt_sensitive_data(NEW.configuration->>'bot_token'))
      );
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER encrypt_notification_config_trigger
  BEFORE INSERT OR UPDATE ON notification_channels
  FOR EACH ROW EXECUTE FUNCTION encrypt_notification_channel_config();

-- Consolidated default data insertions
-- Insert default roles
INSERT INTO roles (name, description, permissions, is_active) VALUES
  ('ADMIN', 'Full system administrator access', '{"all": true, "users": ["create", "read", "update", "delete"], "groups": ["create", "read", "update", "delete"], "roles": ["create", "read", "update", "delete"], "clients": ["create", "read", "update", "delete"], "agents": ["create", "read", "update", "delete"], "jobs": ["create", "read", "update", "delete"]}', true),
  ('USER', 'Standard user access', '{"users": ["read"], "groups": ["read"], "clients": ["read"], "agents": ["read"], "jobs": ["read", "create"]}', true)
ON CONFLICT (name) DO NOTHING;

-- Insert default groups
INSERT INTO groups (name, description, role, clients, is_active) VALUES
  ('G-ADMIN', 'Administrator group with full system access', 'admin', 'ALL', true),
  ('G-USER', 'Standard user group with limited access', 'user', 'ALL', true)
ON CONFLICT (name) DO NOTHING;

-- Insert default configurations
INSERT INTO app_config (config_key, config_value, is_encrypted, description) VALUES
  ('app_name', '"SSH Tunnel Management Platform"', false, 'Application name displayed in the interface'),
  ('app_description', '"DevOps platform for managing SSH tunnels and automation"', false, 'Application description for branding'),
  ('timezone', '"UTC"', false, 'Default timezone for the application'),
  ('date_format', '"YYYY-MM-DD"', false, 'Default date format'),
  ('time_format', '"24h"', false, 'Default time format (12h or 24h)'),
  ('default_language', '"en"', false, 'Default application language'),
  ('maintenance_mode', 'false', false, 'Enable/disable maintenance mode'),
  ('registration_enabled', 'true', false, 'Allow new user registration'),
  ('max_users_per_client', '50', false, 'Maximum users allowed per client'),
  ('session_timeout', '30', false, 'Session timeout in minutes'),
  ('max_login_attempts', '5', false, 'Maximum failed login attempts before lockout'),
  ('lockout_duration', '15', false, 'Account lockout duration in minutes'),
  ('security_enforce_https', 'true', false, 'Enforce HTTPS connections'),
  ('security_require_strong_passwords', 'true', false, 'Require strong password policy'),
  ('security_enable_two_factor', 'false', false, 'Enable two-factor authentication'),
  ('security_password_min_length', '8', false, 'Minimum password length requirement'),
  ('security_password_expiry', '90', false, 'Password expiry in days (0 = never)'),
  ('security_audit_logging', 'true', false, 'Enable comprehensive audit logging'),
  ('security_ip_whitelist', '""', false, 'Comma-separated list of allowed IP addresses'),
  ('security_max_file_upload_size', '10', false, 'Maximum file upload size in MB'),
  ('security_allowed_file_types', '"jpg,jpeg,png,pdf,doc,docx,txt"', false, 'Allowed file extensions for uploads'),
  ('notifications_enable_email', 'true', false, 'Enable email notifications'),
  ('notifications_enable_slack', 'false', false, 'Enable Slack notifications'),
  ('notifications_enable_webhook', 'false', false, 'Enable webhook notifications'),
  ('notifications_notify_job_failure', 'true', false, 'Send notifications on job failures'),
  ('notifications_notify_agent_disconnect', 'true', false, 'Send notifications on agent disconnections'),
  ('notifications_notify_system_errors', 'true', false, 'Send notifications on system errors'),
  ('notifications_digest_frequency', '"daily"', false, 'Notification digest frequency'),
  ('notifications_quiet_hours_start', '"22:00"', false, 'Quiet hours start time'),
  ('notifications_quiet_hours_end', '"08:00"', false, 'Quiet hours end time'),
  ('email_provider', '"none"', false, 'Email service provider (none, smtp, gmail, outlook)'),
  ('email_from_email', '""', false, 'Default sender email address'),
  ('email_from_name', '"SSH Tunnel Platform"', false, 'Default sender name'),
  ('email_host', '""', false, 'SMTP server hostname'),
  ('email_port', '"587"', false, 'SMTP server port'),
  ('email_username', '""', false, 'SMTP username'),
  ('email_password', '""', true, 'SMTP password (encrypted)'),
  ('email_client_id', '""', true, 'OAuth client ID (encrypted)'),
  ('email_client_secret', '""', true, 'OAuth client secret (encrypted)'),
  ('email_refresh_token', '""', true, 'OAuth refresh token (encrypted)'),
  ('log_types_enabled', '["security", "compliance", "application", "performance", "system"]', false, 'Enabled log types for monitoring'),
  ('log_type_security_enabled', 'true', false, 'Enable security monitoring logs'),
  ('log_type_compliance_enabled', 'true', false, 'Enable compliance monitoring logs'),
  ('log_type_application_enabled', 'true', false, 'Enable application monitoring logs'),
  ('log_type_performance_enabled', 'true', false, 'Enable performance monitoring logs'),
  ('log_type_system_enabled', 'true', false, 'Enable system monitoring logs'),
  ('scrape_metrics_retention', '7', false, 'Scrape metrics retention in days'),
  ('scrape_logs_retention', '30', false, 'Scrape logs retention in days'),
  ('audit_logs_retention', '90', false, 'Audit logs retention in days'),
  ('retention_cleanup_enabled', 'true', false, 'Enable automatic retention cleanup'),
  ('retention_cleanup_schedule', '"0 2 * * *"', false, 'Cron schedule for retention cleanup (daily at 2 AM)'),
  ('agent_features_available', '["scrape_nodelogs", "scrape_nodemetrics", "scrape_dockerlogs", "scrape_dockermetrics"]', false, 'Available agent features for JAR configuration'),
  ('agent_features_default', '[]', false, 'Default enabled features for new agents (empty = all disabled)'),
  ('agent_features_scrape_nodelogs_enabled', 'true', false, 'Enable node logs scraping feature'),
  ('agent_features_scrape_nodemetrics_enabled', 'true', false, 'Enable node metrics scraping feature'),
  ('agent_features_scrape_dockerlogs_enabled', 'true', false, 'Enable Docker logs scraping feature'),
  ('agent_features_scrape_dockermetrics_enabled', 'true', false, 'Enable Docker metrics scraping feature'),
  ('agent_heartbeat_interval', '15', false, 'Agent heartbeat interval in minutes'),
  ('agent_heartbeat_timeout', '5', false, 'Agent heartbeat timeout in minutes'),
  ('agent_jar_update_on_heartbeat', 'true', false, 'Update agent JAR features on heartbeat'),
  ('available_resourcetypes', '["Authentication", "Job Management", "Agent Management", "User Management", "System Settings", "Client Management", "Request Management", "Notification Management"]', false, 'Available resource types for audit log filtering'),
  ('available_logtypes', '[{"value": "security", "label": "Security Monitoring"}, {"value": "compliance", "label": "Compliance Monitoring"}, {"value": "application", "label": "Application Monitoring"}, {"value": "performance", "label": "Performance Monitoring"}, {"value": "system", "label": "System Logging"}]', false, 'Available log types for audit log filtering with display labels'),
  ('is_active', 'true', false, 'Configuration entry is active and should be used')
ON CONFLICT (config_key) DO NOTHING;


-- Migration to add security tokens to agents table
-- Add this to your migration script or run manually

ALTER TABLE agents ADD COLUMN IF NOT EXISTS auth_token VARCHAR(255) UNIQUE;
ALTER TABLE agents ADD COLUMN IF NOT EXISTS download_token VARCHAR(255) UNIQUE;
ALTER TABLE agents ADD COLUMN IF NOT EXISTS token_expires_at TIMESTAMP WITH TIME ZONE;

-- Create function to generate secure tokens
CREATE OR REPLACE FUNCTION generate_agent_token() RETURNS VARCHAR(255) AS $$
DECLARE
    token_length INTEGER := 64;
    chars TEXT := 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    result TEXT := '';
    i INTEGER := 0;
BEGIN
    FOR i IN 1..token_length LOOP
        result := result || substr(chars, floor(random() * length(chars) + 1)::INTEGER, 1);
    END LOOP;
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Create function to regenerate tokens for existing agents
CREATE OR REPLACE FUNCTION regenerate_agent_tokens() RETURNS VOID AS $$
DECLARE
    agent_record RECORD;
BEGIN
    FOR agent_record IN SELECT agent_id FROM agents WHERE auth_token IS NULL OR download_token IS NULL LOOP
        UPDATE agents 
        SET 
            auth_token = generate_agent_token(),
            download_token = generate_agent_token(),
            token_expires_at = NOW() + INTERVAL '1 year',
            updated_at = NOW()
        WHERE agent_id = agent_record.agent_id;
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Regenerate tokens for existing agents
SELECT regenerate_agent_tokens();

-- Add constraints to ensure tokens are always present for new agents
ALTER TABLE agents ALTER COLUMN auth_token SET DEFAULT generate_agent_token();
ALTER TABLE agents ALTER COLUMN download_token SET DEFAULT generate_agent_token();
ALTER TABLE agents ALTER COLUMN token_expires_at SET DEFAULT (NOW() + INTERVAL '1 year');

-- Create index for faster token lookups
CREATE INDEX IF NOT EXISTS idx_agents_auth_token ON agents(auth_token);
CREATE INDEX IF NOT EXISTS idx_agents_download_token ON agents(download_token);
CREATE INDEX IF NOT EXISTS idx_agents_token_expiry ON agents(token_expires_at);


-- Create agent_heartbeats table
CREATE TABLE agent_heartbeats (
    id BIGSERIAL PRIMARY KEY,
    agent_uuid VARCHAR(255) NOT NULL,
    client_uuid VARCHAR(255) NOT NULL,
    agent_name VARCHAR(255) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    timestamp BIGINT NOT NULL,
    system_info JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    -- Add constraint to ensure one record per agent (upsert behavior)
    CONSTRAINT unique_agent_heartbeat UNIQUE (agent_uuid)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_agent_heartbeats_uuid ON agent_heartbeats(agent_uuid);
CREATE INDEX IF NOT EXISTS idx_agent_heartbeats_status ON agent_heartbeats(status);

-- Create security audit table for tracking authentication events
CREATE TABLE IF NOT EXISTS agent_security_audit (
    id SERIAL PRIMARY KEY,
    agent_uuid VARCHAR(255),
    event_type VARCHAR(100) NOT NULL,
    client_ip VARCHAR(45),
    user_agent TEXT,
    details JSONB,
    success BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_agent_security_audit_agent_uuid ON agent_security_audit(agent_uuid);
CREATE INDEX IF NOT EXISTS idx_agent_security_audit_event_type ON agent_security_audit(event_type);
CREATE INDEX IF NOT EXISTS idx_agent_security_audit_created_at ON agent_security_audit(created_at);
CREATE INDEX IF NOT EXISTS idx_agent_security_audit_success ON agent_security_audit(success);

-- Add comments for documentation
COMMENT ON TABLE agent_security_audit IS 'Security audit trail for agent authentication events';
COMMENT ON COLUMN agent_security_audit.agent_uuid IS 'UUID of the agent involved in the security event';
COMMENT ON COLUMN agent_security_audit.event_type IS 'Type of security event (e.g., AUTH_SUCCESS, AUTH_FAILED, AUTH_MISSING_TOKEN)';
COMMENT ON COLUMN agent_security_audit.client_ip IS 'IP address of the client making the request';
COMMENT ON COLUMN agent_security_audit.user_agent IS 'User agent string from the request';
COMMENT ON COLUMN agent_security_audit.details IS 'Additional details about the security event in JSON format';
COMMENT ON COLUMN agent_security_audit.success IS 'Whether the security event was successful or not';
COMMENT ON COLUMN agent_security_audit.created_at IS 'Timestamp when the security event occurred';


-- Create function to log security events
CREATE OR REPLACE FUNCTION log_agent_security_event(
  p_agent_uuid UUID,
  p_event_type VARCHAR(50),
  p_client_ip VARCHAR(45),
  p_user_agent TEXT DEFAULT NULL,
  p_error_details TEXT DEFAULT NULL,
  p_endpoint VARCHAR(255) DEFAULT NULL,
  p_request_headers JSONB DEFAULT '{}'::jsonb
) RETURNS VOID AS $$
BEGIN
  INSERT INTO agent_security_audit (
    agent_uuid, event_type, client_ip, user_agent, 
    error_details, endpoint, request_headers, created_at
  ) VALUES (
    p_agent_uuid, p_event_type, p_client_ip, p_user_agent,
    p_error_details, p_endpoint, p_request_headers, NOW()
  );
END;
$$ LANGUAGE plpgsql;

-- Create function to clean up old security audit logs (optional)
CREATE OR REPLACE FUNCTION cleanup_agent_security_audit(retention_days INTEGER DEFAULT 90) RETURNS INTEGER AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM agent_security_audit 
  WHERE created_at < NOW() - INTERVAL '1 day' * retention_days;
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- Add partitioning for large scale deployments (optional)
-- Uncomment if you expect high volume of heartbeats/metrics

/*
-- Partition agent_metrics by month for better performance
CREATE TABLE agent_metrics_template (LIKE agent_metrics INCLUDING ALL);

-- Create monthly partitions function
CREATE OR REPLACE FUNCTION create_monthly_partition(table_name TEXT, start_date DATE) 
RETURNS VOID AS $$
DECLARE
    partition_name TEXT;
    start_month TEXT;
    end_month TEXT;
BEGIN
    start_month := to_char(start_date, 'YYYY_MM');
    end_month := to_char(start_date + INTERVAL '1 month', 'YYYY_MM');
    partition_name := table_name || '_' || start_month;
    
    EXECUTE format('CREATE TABLE %I PARTITION OF %I 
                    FOR VALUES FROM (%L) TO (%L)', 
                   partition_name, table_name, start_date, start_date + INTERVAL '1 month');
                   
    EXECUTE format('CREATE INDEX %I ON %I (agent_uuid, collected_at DESC)', 
                   'idx_' || partition_name || '_uuid_collected', partition_name);
END;
$$ LANGUAGE plpgsql;
*/

-- Insert configuration for secure heartbeat settings
INSERT INTO app_config (config_key, config_value, is_encrypted, description, created_at, updated_at) VALUES
  ('agent_security_enabled', 'true', false, 'Enable secure agent authentication', NOW(), NOW()),
  ('agent_token_expiry_days', '365', false, 'Agent authentication token expiry in days', NOW(), NOW()),
  ('agent_heartbeat_security_level', 'HIGH', false, 'Security level for agent heartbeat endpoints', NOW(), NOW()),
  ('agent_metrics_security_enabled', 'true', false, 'Enable secure metrics collection', NOW(), NOW()),
  ('agent_download_token_required', 'true', false, 'Require download token for JAR downloads', NOW(), NOW())
ON CONFLICT (config_key) DO UPDATE SET
  config_value = EXCLUDED.config_value,
  description = EXCLUDED.description,
  updated_at = NOW();

-- Update environment variable documentation
COMMENT ON TABLE agents IS 'Agent management with secure authentication tokens';
COMMENT ON COLUMN agents.auth_token IS 'Secure authentication token for agent communication';
COMMENT ON COLUMN agents.download_token IS 'Secure token required for JAR file downloads';
COMMENT ON COLUMN agents.token_expires_at IS 'Expiration timestamp for authentication tokens';

COMMENT ON TABLE agent_heartbeats IS 'Secure agent heartbeat tracking with authentication';
COMMENT ON TABLE agent_metrics IS 'Secure agent metrics collection with token validation';
COMMENT ON TABLE agent_security_audit IS 'Security audit trail for agent authentication events';


-- Update WebSocket configuration in database
UPDATE app_config 
SET config_value = 'true' 
WHERE config_key = 'websocket_enabled';

UPDATE app_config 
SET config_value = 'ws://localhost:3001/ws' 
WHERE config_key = 'websocket_url';

-- Verify the configuration
SELECT config_key, config_value 
FROM app_config 
WHERE config_key IN ('websocket_enabled', 'websocket_url');

-- Database schema updates for SSH connection support

-- Add SSH connection fields to agents table
ALTER TABLE agents ADD COLUMN IF NOT EXISTS ssh_host VARCHAR(255) DEFAULT 'localhost';
ALTER TABLE agents ADD COLUMN IF NOT EXISTS ssh_port INTEGER DEFAULT 22;
ALTER TABLE agents ADD COLUMN IF NOT EXISTS ssh_username VARCHAR(100) DEFAULT 'devops';
ALTER TABLE agents ADD COLUMN IF NOT EXISTS ssh_key_path VARCHAR(500);
ALTER TABLE agents ADD COLUMN IF NOT EXISTS tunnel_port INTEGER;
ALTER TABLE agents ADD COLUMN IF NOT EXISTS reverse_tunnel_active BOOLEAN DEFAULT FALSE;

-- Update heartbeats table to include tunnel status
ALTER TABLE heartbeats ADD COLUMN IF NOT EXISTS reverse_tunnel_status VARCHAR(50) DEFAULT 'disconnected';
ALTER TABLE heartbeats ADD COLUMN IF NOT EXISTS tunnel_local_port INTEGER;
ALTER TABLE heartbeats ADD COLUMN IF NOT EXISTS tunnel_remote_port INTEGER;

-- Create tunnel_connections table to track active reverse tunnels
CREATE TABLE IF NOT EXISTS tunnel_connections (
    id SERIAL PRIMARY KEY,
    agent_id VARCHAR(255) NOT NULL,
    agent_name VARCHAR(255) NOT NULL,
    tunnel_type VARCHAR(50) DEFAULT 'ssh',
    local_host VARCHAR(255) DEFAULT 'localhost',
    local_port INTEGER NOT NULL,
    remote_host VARCHAR(255),
    remote_port INTEGER,
    ssh_username VARCHAR(100),
    status VARCHAR(50) DEFAULT 'connecting',
    established_at TIMESTAMP DEFAULT NOW(),
    last_activity TIMESTAMP DEFAULT NOW(),
    reconnect_count INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    
    FOREIGN KEY (agent_id) REFERENCES agents(agent_id) ON DELETE CASCADE,
    UNIQUE(agent_id, local_port)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_tunnel_connections_agent_id ON tunnel_connections(agent_id);
CREATE INDEX IF NOT EXISTS idx_tunnel_connections_status ON tunnel_connections(status);
CREATE INDEX IF NOT EXISTS idx_tunnel_connections_last_activity ON tunnel_connections(last_activity);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_schedules_job_id ON schedules(job_id);
CREATE INDEX IF NOT EXISTS idx_schedules_agent_id ON schedules(agent_id);
CREATE INDEX IF NOT EXISTS idx_schedules_is_active ON schedules(is_active);
CREATE INDEX IF NOT EXISTS idx_schedules_next_run ON schedules(next_run);

-- Create terminal_sessions table to track active terminal sessions
CREATE TABLE IF NOT EXISTS terminal_sessions (
    id SERIAL PRIMARY KEY,
    session_id VARCHAR(255) UNIQUE NOT NULL,
    agent_id VARCHAR(255) NOT NULL,
    agent_name VARCHAR(255) NOT NULL,
    user_id VARCHAR(255),
    websocket_connection_id VARCHAR(255),
    ssh_connection_active BOOLEAN DEFAULT FALSE,
    started_at TIMESTAMP DEFAULT NOW(),
    ended_at TIMESTAMP,
    last_activity TIMESTAMP DEFAULT NOW(),
    commands_executed INTEGER DEFAULT 0,
    status VARCHAR(50) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    
    FOREIGN KEY (agent_id) REFERENCES agents(agent_id) ON DELETE CASCADE
);

-- Create indexes for terminal sessions
CREATE INDEX IF NOT EXISTS idx_terminal_sessions_agent_id ON terminal_sessions(agent_id);
CREATE INDEX IF NOT EXISTS idx_terminal_sessions_session_id ON terminal_sessions(session_id);
CREATE INDEX IF NOT EXISTS idx_terminal_sessions_status ON terminal_sessions(status);
CREATE INDEX IF NOT EXISTS idx_terminal_sessions_user_id ON terminal_sessions(user_id);

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_agent_heartbeats_client_uuid ON agent_heartbeats(client_uuid);
CREATE INDEX IF NOT EXISTS idx_agent_heartbeats_version ON agent_heartbeats(version);

-- Add comments to document the new columns
COMMENT ON COLUMN agent_heartbeats.client_uuid IS 'UUID of the client that owns this agent';
COMMENT ON COLUMN agent_heartbeats.version IS 'Version of the agent software';
COMMENT ON COLUMN agent_heartbeats.java_version IS 'Java version running the agent';
COMMENT ON COLUMN agent_heartbeats.os_name IS 'Operating system name';
COMMENT ON COLUMN agent_heartbeats.os_version IS 'Operating system version';
COMMENT ON COLUMN agent_heartbeats.raw_data IS 'Full heartbeat data as received from agent';

-- Function to clean up old tunnel connections (older than 1 hour)
CREATE OR REPLACE FUNCTION cleanup_old_tunnel_connections()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM tunnel_connections 
    WHERE last_activity < NOW() - INTERVAL '1 hour'
    AND status NOT IN ('connected', 'connecting');
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- Function to clean up old terminal sessions (older than 24 hours)
CREATE OR REPLACE FUNCTION cleanup_old_terminal_sessions()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    -- Update active sessions that haven't had activity for more than 2 hours
    UPDATE terminal_sessions 
    SET status = 'timeout', ended_at = NOW()
    WHERE status = 'active' 
    AND last_activity < NOW() - INTERVAL '2 hours';
    
    -- Delete old completed/timeout sessions
    DELETE FROM terminal_sessions 
    WHERE ended_at IS NOT NULL 
    AND ended_at < NOW() - INTERVAL '24 hours';
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- Function to get agent connection status with tunnel information
CREATE OR REPLACE FUNCTION get_agent_connection_status(p_agent_id VARCHAR(255))
RETURNS TABLE (
    agent_id VARCHAR(255),
    agent_name VARCHAR(255),
    heartbeat_status VARCHAR(50),
    last_seen TIMESTAMP,
    tunnel_status VARCHAR(50),
    tunnel_port INTEGER,
    ssh_host VARCHAR(255),
    ssh_port INTEGER,
    ssh_username VARCHAR(100),
    minutes_since_last_seen INTEGER
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        a.agent_id,
        a.agent_name,
        CASE 
            WHEN h.last_seen IS NULL THEN 'never_connected'::VARCHAR(50)
            WHEN EXTRACT(EPOCH FROM (NOW() - h.last_seen)) / 60 < 2 THEN 'online'::VARCHAR(50)
            WHEN EXTRACT(EPOCH FROM (NOW() - h.last_seen)) / 60 < 10 THEN 'warning'::VARCHAR(50)
            ELSE 'offline'::VARCHAR(50)
        END as heartbeat_status,
        h.last_seen,
        COALESCE(tc.status, 'no_tunnel')::VARCHAR(50) as tunnel_status,
        tc.local_port as tunnel_port,
        a.ssh_host,
        a.ssh_port,
        a.ssh_username,
        CASE 
            WHEN h.last_seen IS NULL THEN NULL
            ELSE EXTRACT(EPOCH FROM (NOW() - h.last_seen))::INTEGER / 60
        END as minutes_since_last_seen
    FROM agents a
    LEFT JOIN (
        SELECT DISTINCT ON (agent_uuid) 
            agent_uuid, agent_name, last_seen
        FROM heartbeats 
        ORDER BY agent_uuid, created_at DESC
    ) h ON a.agent_id = h.agent_uuid
    LEFT JOIN tunnel_connections tc ON a.agent_id = tc.agent_id AND tc.status = 'connected'
    WHERE a.agent_id = p_agent_id;
END;
$$ LANGUAGE plpgsql;

-- Add configuration entries for SSH and tunnel settings
INSERT INTO app_config (config_key, config_value, is_sensitive, description, created_at, updated_at) VALUES
    ('ssh_private_key_path', '/opt/thbdevops/id_rsa', false, 'Path to SSH private key for agent connections', NOW(), NOW()),
    ('ssh_public_key_path', '/opt/thbdevops/id_rsa.pub', false, 'Path to SSH public key for agent connections', NOW(), NOW()),
    ('ssh_default_username', 'devops', false, 'Default SSH username for agent connections', NOW(), NOW()),
    ('ssh_default_port', '22', false, 'Default SSH port for agent connections', NOW(), NOW()),
    ('tunnel_base_port', '8000', false, 'Base port number for reverse tunnels', NOW(), NOW()),
    ('tunnel_timeout_minutes', '60', false, 'Tunnel connection timeout in minutes', NOW(), NOW()),
    ('terminal_session_timeout_hours', '2', false, 'Terminal session timeout in hours', NOW(), NOW()),
    ('max_concurrent_terminal_sessions', '10', false, 'Maximum concurrent terminal sessions per agent', NOW(), NOW())
ON CONFLICT (config_key) DO UPDATE SET
    config_value = EXCLUDED.config_value,
    updated_at = NOW();

-- Create trigger to automatically update tunnel connection timestamps
CREATE OR REPLACE FUNCTION update_tunnel_activity()
RETURNS TRIGGER AS $$
BEGIN
    NEW.last_activity = NOW();
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_tunnel_activity
    BEFORE UPDATE ON tunnel_connections
    FOR EACH ROW
    EXECUTE FUNCTION update_tunnel_activity();

-- Create trigger to automatically update terminal session timestamps  
CREATE OR REPLACE FUNCTION update_terminal_session_activity()
RETURNS TRIGGER AS $$
BEGIN
    NEW.last_activity = NOW();
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_terminal_session_activity
    BEFORE UPDATE ON terminal_sessions
    FOR EACH ROW
    EXECUTE FUNCTION update_terminal_session_activity();

COMMENT ON TABLE tunnel_connections IS 'Tracks active reverse tunnel connections from agents';
COMMENT ON TABLE terminal_sessions IS 'Tracks active terminal sessions through agent tunnels';
COMMENT ON FUNCTION get_agent_connection_status(VARCHAR) IS 'Returns comprehensive connection status for an agent including tunnel information';
COMMENT ON FUNCTION cleanup_old_tunnel_connections() IS 'Cleanup function for inactive tunnel connections';
COMMENT ON FUNCTION cleanup_old_terminal_sessions() IS 'Cleanup function for old terminal sessions';

-- Indexes for optimal performance based on UI queries
CREATE INDEX IF NOT EXISTS idx_agents_status ON agents(status);
CREATE INDEX IF NOT EXISTS idx_agents_client_uuid ON agents(client_uuid);
CREATE INDEX IF NOT EXISTS idx_agents_agent_id ON agents(agent_id);
CREATE INDEX IF NOT EXISTS idx_agents_hostname ON agents(hostname);
CREATE INDEX IF NOT EXISTS idx_agents_last_seen ON agents(last_seen DESC);
CREATE INDEX IF NOT EXISTS idx_agents_environment ON agents USING GIN(environment);
CREATE INDEX IF NOT EXISTS idx_agents_features ON agents USING GIN(agent_features);
CREATE INDEX IF NOT EXISTS idx_agents_parameters ON agents USING GIN(parameters);

-- Trigger to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_agents_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER trigger_agents_updated_at
    BEFORE UPDATE ON agents
    FOR EACH ROW
    EXECUTE FUNCTION update_agents_updated_at();

-- Comments for documentation
COMMENT ON TABLE agents IS 'Agent management and configuration table for monitoring agents';
COMMENT ON COLUMN agents.agent_id IS 'UUID identifier used for external communication and JAR generation';
COMMENT ON COLUMN agents.agent_name IS 'Human-readable name displayed in UI';
COMMENT ON COLUMN agents.environment IS 'Array of deployment environments (production, staging, etc.)';
COMMENT ON COLUMN agents.parameters IS 'JSONB field for flexible agent configuration';
COMMENT ON COLUMN agents.agent_features IS 'Array of enabled features for dynamic JAR configuration';
COMMENT ON COLUMN agents.feature_scrape_logs IS 'Enable log scraping feature in generated JAR';
COMMENT ON COLUMN agents.feature_scrape_dockerlogs IS 'Enable Docker log scraping feature';
COMMENT ON COLUMN agents.feature_scrape_metrics IS 'Enable system metrics collection';
COMMENT ON COLUMN agents.feature_scrape_dockermetrics IS 'Enable Docker metrics collection';

-- Create a trigger to automatically update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_schedules_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_schedules_updated_at ON schedules;
CREATE TRIGGER update_schedules_updated_at
    BEFORE UPDATE ON schedules
    FOR EACH ROW
    EXECUTE FUNCTION update_schedules_updated_at();


-- =================================================================
-- Agent Status View - Comprehensive monitoring view
-- =================================================================

-- Create the corrected agent_status_view using feature_config JSONB column
CREATE OR REPLACE VIEW agent_status_view AS
SELECT 
    -- Basic agent information
    a.id,
    a.agent_id,
    a.agent_name,
    a.hostname,
    a.ip_address,
    a.port,
    COALESCE(a.status, 'UNKNOWN') as status,
    a.version,
    a.os,
    a.cpu,
    a.memory,
    a.disk,
    a.description,
    a.last_seen,
    
    -- Client information with proper join
    a.client_uuid,
    c.client_id,
    c.name as client_name,
    
    -- Latest heartbeat data (with safety checks)
    h.status as heartbeat_status,
    h.cpu_usage,
    h.memory_usage,
    h.tunnel_status,
    h.last_seen as heartbeat_last_seen,
    
    -- Online status calculation based on last_seen within 3 minutes
    CASE 
        WHEN a.last_seen IS NOT NULL AND a.last_seen > NOW() - INTERVAL '3 minutes' THEN true
        WHEN h.last_seen IS NOT NULL AND h.last_seen > NOW() - INTERVAL '3 minutes' THEN true
        ELSE false
    END as is_online,
    
    -- Health status based on recency of last_seen
    CASE
        WHEN COALESCE(h.last_seen, a.last_seen) > NOW() - INTERVAL '3 minutes' THEN 'healthy'
        WHEN COALESCE(h.last_seen, a.last_seen) > NOW() - INTERVAL '10 minutes' THEN 'warning'
        WHEN COALESCE(h.last_seen, a.last_seen) IS NOT NULL THEN 'stale'
        ELSE 'unknown'
    END as health_status,
    
    -- Minutes since last seen (useful for monitoring)
    CASE 
        WHEN COALESCE(h.last_seen, a.last_seen) IS NOT NULL 
        THEN EXTRACT(EPOCH FROM (NOW() - COALESCE(h.last_seen, a.last_seen))) / 60
        ELSE NULL
    END as minutes_since_last_seen,
    
    -- Feature configuration extracted from JSONB feature_config column
    -- Extract individual feature flags from the JSONB structure
    COALESCE(
        (a.feature_config->'features'->'scrape_logs'->>'enabled')::boolean, 
        false
    ) as feature_scrape_logs,
    
    COALESCE(
        (a.feature_config->'features'->'scrape_dockerlogs'->>'enabled')::boolean, 
        false
    ) as feature_scrape_dockerlogs,
    
    COALESCE(
        (a.feature_config->'features'->'scrape_metrics'->>'enabled')::boolean, 
        false
    ) as feature_scrape_metrics,
    
    COALESCE(
        (a.feature_config->'features'->'scrape_dockermetrics'->>'enabled')::boolean, 
        false
    ) as feature_scrape_dockermetrics,
    
    -- Full feature_config for advanced queries
    a.feature_config,
    a.feature_config_updated_at,
    
    -- Environment information (ensure it's an array)
    COALESCE(a.environment, '{}') as environments,
    
    -- Additional fields
    a.parameters,
    a.agent_features,
    
    -- Authentication tokens (if they exist)
    a.auth_token,
    a.download_token,
    a.token_expires_at,
    
    -- Timestamps
    a.created_at,
    a.updated_at
FROM agents a
LEFT JOIN clients c ON a.client_uuid = c.client_id
LEFT JOIN LATERAL (
    SELECT DISTINCT ON (agent_uuid, agent_name) 
        status,
        cpu_usage,
        memory_usage,
        tunnel_status,
        last_seen
    FROM agent_heartbeats h2
    WHERE (h2.agent_uuid = a.agent_id OR h2.agent_name = a.agent_name)
    ORDER BY agent_uuid, agent_name, created_at DESC
) h ON true;

-- Create essential indexes for performance
CREATE INDEX IF NOT EXISTS idx_agents_status ON agents(status);
CREATE INDEX IF NOT EXISTS idx_agents_client_uuid ON agents(client_uuid);
CREATE INDEX IF NOT EXISTS idx_agents_agent_id ON agents(agent_id);
CREATE INDEX IF NOT EXISTS idx_agents_hostname ON agents(hostname);
CREATE INDEX IF NOT EXISTS idx_agents_last_seen ON agents(last_seen DESC);
CREATE INDEX IF NOT EXISTS idx_agents_feature_config ON agents USING GIN(feature_config);
CREATE INDEX IF NOT EXISTS idx_agents_environment ON agents USING GIN(environment);

-- Index on clients table
CREATE INDEX IF NOT EXISTS idx_clients_client_id ON clients(client_id);
CREATE INDEX IF NOT EXISTS idx_clients_name ON clients(name);

-- Indexes on agent_heartbeats table
CREATE INDEX IF NOT EXISTS idx_agent_heartbeats_agent_uuid ON agent_heartbeats(agent_uuid);
CREATE INDEX IF NOT EXISTS idx_agent_heartbeats_agent_name ON agent_heartbeats(agent_name);
CREATE INDEX IF NOT EXISTS idx_agent_heartbeats_created_at ON agent_heartbeats(created_at DESC);

-- Comments for documentation
COMMENT ON VIEW agent_status_view IS 'Comprehensive agent monitoring view with feature configuration extracted from JSONB';

-- Usage examples:

-- Get all agents with their online status (3-minute window)
-- SELECT agent_name, status, is_online, health_status, minutes_since_last_seen FROM agent_status_view;

-- Get only online agents (last seen within 3 minutes)
-- SELECT * FROM agent_status_view WHERE is_online = true;

-- Get agents by health status
-- SELECT agent_name, health_status, minutes_since_last_seen 
-- FROM agent_status_view 
-- WHERE health_status = 'healthy';

-- Count agents by online status
-- SELECT is_online, COUNT(*) as agent_count
-- FROM agent_status_view 
-- GROUP BY is_online;

-- Get stale agents (not seen for more than 10 minutes)
-- SELECT agent_name, minutes_since_last_seen, last_seen
-- FROM agent_status_view 
-- WHERE health_status IN ('stale', 'unknown')
-- ORDER BY minutes_since_last_seen DESC NULLS LAST;

-- Get agents with client information
-- SELECT agent_name, client_name, is_online, health_status 
-- FROM agent_status_view WHERE client_name IS NOT NULL;

-- Get agents by environment (works with TEXT[] array)
-- SELECT * FROM agent_status_view WHERE 'production' = ANY(environments);

-- Get agents with specific features enabled from JSONB config
-- SELECT agent_name, feature_scrape_logs, feature_scrape_metrics 
-- FROM agent_status_view WHERE feature_scrape_logs = true;

-- Get agents for specific client
-- SELECT * FROM agent_status_view WHERE client_id = 'your-client-uuid';

-- Count agents by status (case insensitive)
-- SELECT LOWER(status) as status, COUNT(*) as count
-- FROM agent_status_view 
-- GROUP BY LOWER(status);

-- Get agents with multiple environments
-- SELECT agent_name, environments
-- FROM agent_status_view 
-- WHERE array_length(environments, 1) > 1;

-- Query agents with complex feature configurations using JSONB operators
-- SELECT agent_name, feature_config->'features' as enabled_features
-- FROM agent_status_view 
-- WHERE feature_config->'global_config'->>'log_level' = 'DEBUG';

-- Find agents with specific feature enabled using JSONB path queries
-- SELECT agent_name 
-- FROM agent_status_view 
-- WHERE feature_config @@ '$.features.scrape_logs.enabled == true';

CREATE OR REPLACE VIEW job_executions AS
SELECT 
  -- Generate a unique ID for each execution record
  ROW_NUMBER() OVER (ORDER BY al.created_at DESC) as id,
  
  -- Job information
  j.id as job_id,
  j.job_name,
  j.agent_id,
  j.client_uuid,
  
  -- Execution details from audit logs
  al.details->>'status' as status,
  al.action,
  
  -- Extract timing information
  CASE 
    WHEN al.details->>'started_at' IS NOT NULL 
    THEN (al.details->>'started_at')::timestamp with time zone
    ELSE al.created_at 
  END as started_at,
  
  CASE 
    WHEN al.details->>'completed_at' IS NOT NULL 
    THEN (al.details->>'completed_at')::timestamp with time zone
    ELSE NULL
  END as completed_at,
  
  -- Execution results
  al.details->>'output' as output,
  al.details->>'error_output' as error_output,
  
  CASE 
    WHEN al.details->>'exit_code' IS NOT NULL AND al.details->>'exit_code' ~ '^-?[0-9]+$'
    THEN (al.details->>'exit_code')::integer
    ELSE NULL
  END as exit_code,
  
  -- Duration in seconds
  CASE 
    WHEN al.details->>'duration' IS NOT NULL AND al.details->>'duration' ~ '^[0-9]+$'
    THEN (al.details->>'duration')::integer
    ELSE NULL
  END as execution_time,
  
  -- Alternative duration field name
  CASE 
    WHEN al.details->>'duration' IS NOT NULL AND al.details->>'duration' ~ '^[0-9]+$'
    THEN (al.details->>'duration')::integer
    ELSE NULL
  END as duration,
  
  -- Timestamps
  al.created_at,
  al.created_at as updated_at

FROM audit_logs al
INNER JOIN jobs j ON al.job_id = j.id
WHERE al.action IN ('job_executed', 'job_completed', 'job_failed', 'job_started')
  AND al.log_type = 'application'
  AND j.id IS NOT NULL;

-- Create indexes on the underlying audit_logs table to improve view performance
CREATE INDEX IF NOT EXISTS idx_audit_logs_job_executions 
ON audit_logs (job_id, action, created_at DESC) 
WHERE action IN ('job_executed', 'job_completed', 'job_failed', 'job_started') 
  AND log_type = 'application';

-- =================================================================
-- CORRECTED Agent Status View - Works with actual database schema
-- =================================================================

-- Drop the incorrect view first
DROP VIEW IF EXISTS agent_status_view;

-- Drop the existing view if it exists
DROP VIEW IF EXISTS agent_status_view CASCADE;

-- Create the corrected agent_status_view
CREATE OR REPLACE VIEW agent_status_view AS
SELECT 
    -- Basic agent information
    a.id,
    a.agent_id,
    a.agent_name,
    a.hostname,
    a.ip_address,
    a.port,
    COALESCE(a.status, 'UNKNOWN') as status,
    a.version,
    a.os,
    a.cpu,
    a.memory,
    a.disk,
    a.description,
    a.last_seen,
    
    -- Client information with proper join
    a.client_uuid,
    COALESCE(c.client_id, a.client_uuid) as client_id,
    c.name as client_name,
    
    -- Latest heartbeat data (with safety checks)
    h.status as heartbeat_status,
    h.cpu_usage,
    h.memory_usage,
    h.tunnel_status,
    h.last_seen as heartbeat_last_seen,
    
    -- Feature configuration (with defaults)
    COALESCE(a.feature_scrape_logs, false) as feature_scrape_logs,
    COALESCE(a.feature_scrape_dockerlogs, false) as feature_scrape_dockerlogs,
    COALESCE(a.feature_scrape_metrics, false) as feature_scrape_metrics,
    COALESCE(a.feature_scrape_dockermetrics, false) as feature_scrape_dockermetrics,
    a.feature_config_updated_at,
    
    -- Environment information (ensure it's an array)
    COALESCE(a.environment, '{}') as environments,
    
    -- Timestamps
    a.created_at,
    a.updated_at
FROM agents a
LEFT JOIN clients c ON a.client_uuid = c.client_id
LEFT JOIN LATERAL (
    SELECT DISTINCT ON (agent_uuid, agent_name) 
        status,
        cpu_usage,
        memory_usage,
        tunnel_status,
        last_seen
    FROM agent_heartbeats h2
    WHERE (h2.agent_uuid = a.agent_id OR h2.agent_name = a.agent_name)
    ORDER BY agent_uuid, agent_name, created_at DESC
) h ON true;

-- =================================================================
-- Create essential indexes for performance
-- =================================================================

-- Indexes on agents table
CREATE INDEX IF NOT EXISTS idx_agents_status ON agents(status);
CREATE INDEX IF NOT EXISTS idx_agents_client_uuid ON agents(client_uuid);
CREATE INDEX IF NOT EXISTS idx_agents_agent_id ON agents(agent_id);
CREATE INDEX IF NOT EXISTS idx_agents_hostname ON agents(hostname);
CREATE INDEX IF NOT EXISTS idx_agents_last_seen ON agents(last_seen DESC);
CREATE INDEX IF NOT EXISTS idx_agents_environment ON agents USING GIN(environment);

-- Indexes on clients table
CREATE INDEX IF NOT EXISTS idx_clients_client_id ON clients(client_id);
CREATE INDEX IF NOT EXISTS idx_clients_name ON clients(name);

-- Indexes on agent_heartbeats table
CREATE INDEX IF NOT EXISTS idx_agent_heartbeats_agent_uuid ON agent_heartbeats(agent_uuid);
CREATE INDEX IF NOT EXISTS idx_agent_heartbeats_agent_name ON agent_heartbeats(agent_name);
CREATE INDEX IF NOT EXISTS idx_agent_heartbeats_created_at ON agent_heartbeats(created_at DESC);


-- =================================================================
-- Usage Examples with the corrected view
-- =================================================================

-- Get all agents with their status
-- SELECT * FROM agent_status_view;

-- Get online agents only (case insensitive)
-- SELECT * FROM agent_status_view WHERE LOWER(agent_status) = 'online';

-- Get agents with client information
-- SELECT agent_name, client_name, agent_status, heartbeat_status 
-- FROM agent_status_view WHERE client_name IS NOT NULL;

-- Get agents by environment (works with TEXT[] array)
-- SELECT * FROM agent_status_view WHERE 'production' = ANY(environments);

-- Get agents with specific features enabled
-- SELECT agent_name, environments, feature_scrape_logs, feature_scrape_metrics 
-- FROM agent_status_view WHERE feature_scrape_logs = true;

-- Get agents for specific client
-- SELECT * FROM agent_status_view WHERE client_id = 'your-client-uuid';

-- Count agents by status (case insensitive)
-- SELECT LOWER(agent_status) as status, COUNT(*) as count
-- FROM agent_status_view 
-- GROUP BY LOWER(agent_status);

-- Get agents with multiple environments
-- SELECT agent_name, environments
-- FROM agent_status_view 
-- WHERE array_length(environments, 1) > 1;

-- Add security token columns to agents table
ALTER TABLE agents ADD COLUMN IF NOT EXISTS auth_token VARCHAR(255) UNIQUE;
ALTER TABLE agents ADD COLUMN IF NOT EXISTS download_token VARCHAR(255) UNIQUE;
ALTER TABLE agents ADD COLUMN IF NOT EXISTS token_expires_at TIMESTAMP WITH TIME ZONE;

-- Create function to generate secure tokens (64 character random string)
CREATE OR REPLACE FUNCTION generate_agent_token() RETURNS VARCHAR(255) AS $$
DECLARE
    token_length INTEGER := 64;
    chars TEXT := 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    result TEXT := '';
    i INTEGER := 0;
BEGIN
    FOR i IN 1..token_length LOOP
        result := result || substr(chars, floor(random() * length(chars) + 1)::INTEGER, 1);
    END LOOP;
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Create function to regenerate tokens for existing agents
CREATE OR REPLACE FUNCTION regenerate_agent_tokens() RETURNS VOID AS $$
DECLARE
    agent_record RECORD;
BEGIN
    FOR agent_record IN SELECT agent_id FROM agents WHERE auth_token IS NULL OR download_token IS NULL LOOP
        UPDATE agents 
        SET 
            auth_token = generate_agent_token(),
            download_token = generate_agent_token(),
            token_expires_at = NOW() + INTERVAL '1 year',
            updated_at = NOW()
        WHERE agent_id = agent_record.agent_id;
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Generate tokens for all existing agents that don't have them
SELECT regenerate_agent_tokens();

-- Set defaults for new agents
ALTER TABLE agents ALTER COLUMN auth_token SET DEFAULT generate_agent_token();
ALTER TABLE agents ALTER COLUMN download_token SET DEFAULT generate_agent_token();
ALTER TABLE agents ALTER COLUMN token_expires_at SET DEFAULT (NOW() + INTERVAL '1 year');

-- Create indexes for better performance on token lookups
CREATE INDEX IF NOT EXISTS idx_agents_auth_token ON agents(auth_token);
CREATE INDEX IF NOT EXISTS idx_agents_download_token ON agents(download_token);
CREATE INDEX IF NOT EXISTS idx_agents_token_expiry ON agents(token_expires_at);

-- Add security configuration entries
INSERT INTO app_config (config_key, config_value, is_encrypted, description, created_at, updated_at) VALUES
  ('agent_security_enabled', 'true', false, 'Enable secure agent authentication', NOW(), NOW()),
  ('agent_token_expiry_days', '365', false, 'Agent authentication token expiry in days', NOW(), NOW()),
  ('agent_heartbeat_security_level', 'HIGH', false, 'Security level for agent heartbeat endpoints', NOW(), NOW()),
  ('agent_metrics_security_enabled', 'true', false, 'Enable secure metrics collection', NOW(), NOW()),
  ('agent_download_token_required', 'true', false, 'Require download token for JAR downloads', NOW(), NOW())
ON CONFLICT (config_key) DO UPDATE SET
  config_value = EXCLUDED.config_value,
  description = EXCLUDED.description,
  updated_at = NOW();

-- Add table and column comments for documentation
COMMENT ON COLUMN agents.auth_token IS 'Secure authentication token for agent communication';
COMMENT ON COLUMN agents.download_token IS 'Secure token required for JAR file downloads';
COMMENT ON COLUMN agents.token_expires_at IS 'Expiration timestamp for authentication tokens';


-- Step 1: Add security token columns if they don't exist
ALTER TABLE agents ADD COLUMN IF NOT EXISTS auth_token VARCHAR(255) UNIQUE;
ALTER TABLE agents ADD COLUMN IF NOT EXISTS download_token VARCHAR(255) UNIQUE;
ALTER TABLE agents ADD COLUMN IF NOT EXISTS token_expires_at TIMESTAMP WITH TIME ZONE;

-- Step 2: Create function to generate secure tokens (64-character random string)
CREATE OR REPLACE FUNCTION generate_agent_token() RETURNS VARCHAR(255) AS $$
DECLARE
    token_length INTEGER := 64;
    chars TEXT := 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    result TEXT := '';
    i INTEGER := 0;
BEGIN
    FOR i IN 1..token_length LOOP
        result := result || substr(chars, floor(random() * length(chars) + 1)::INTEGER, 1);
    END LOOP;
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Step 3: Create function to regenerate tokens for existing agents
CREATE OR REPLACE FUNCTION regenerate_agent_tokens() RETURNS INTEGER AS $$
DECLARE
    agent_record RECORD;
    updated_count INTEGER := 0;
BEGIN
    -- Update agents that are missing tokens
    FOR agent_record IN 
        SELECT agent_id 
        FROM agents 
        WHERE auth_token IS NULL 
           OR download_token IS NULL 
           OR token_expires_at IS NULL
    LOOP
        UPDATE agents 
        SET 
            auth_token = COALESCE(auth_token, generate_agent_token()),
            download_token = COALESCE(download_token, generate_agent_token()),
            token_expires_at = COALESCE(token_expires_at, NOW() + INTERVAL '1 year'),
            updated_at = NOW()
        WHERE agent_id = agent_record.agent_id;
        
        updated_count := updated_count + 1;
    END LOOP;
    
    RETURN updated_count;
END;
$$ LANGUAGE plpgsql;

-- Step 4: Generate tokens for all existing agents that don't have them
SELECT regenerate_agent_tokens() AS agents_updated;

-- Step 5: Set defaults for new agents
ALTER TABLE agents ALTER COLUMN auth_token SET DEFAULT generate_agent_token();
ALTER TABLE agents ALTER COLUMN download_token SET DEFAULT generate_agent_token();
ALTER TABLE agents ALTER COLUMN token_expires_at SET DEFAULT (NOW() + INTERVAL '1 year');

-- Step 6: Create indexes for better performance on token lookups
CREATE INDEX IF NOT EXISTS idx_agents_auth_token ON agents(auth_token);
CREATE INDEX IF NOT EXISTS idx_agents_download_token ON agents(download_token);
CREATE INDEX IF NOT EXISTS idx_agents_token_expiry ON agents(token_expires_at);

-- Step 7: Add configuration entries for security settings
INSERT INTO app_config (config_key, config_value, is_encrypted, description, created_at, updated_at) VALUES
  ('agent_security_enabled', 'true', false, 'Enable secure agent authentication', NOW(), NOW()),
  ('agent_token_expiry_days', '365', false, 'Agent authentication token expiry in days', NOW(), NOW()),
  ('agent_heartbeat_security_level', 'HIGH', false, 'Security level for agent heartbeat endpoints', NOW(), NOW()),
  ('agent_metrics_security_enabled', 'true', false, 'Enable secure metrics collection', NOW(), NOW()),
  ('agent_download_token_required', 'true', false, 'Require download token for JAR downloads', NOW(), NOW())
ON CONFLICT (config_key) DO UPDATE SET
  config_value = EXCLUDED.config_value,
  description = EXCLUDED.description,
  updated_at = NOW();

-- Step 8: Add helpful comments for documentation
COMMENT ON COLUMN agents.auth_token IS 'Secure authentication token for agent communication (64-char random string)';
COMMENT ON COLUMN agents.download_token IS 'Secure token required for JAR file downloads (64-char random string)';
COMMENT ON COLUMN agents.token_expires_at IS 'Expiration timestamp for authentication tokens (default: 1 year from creation)';

-- Function to get user activity statistics
CREATE OR REPLACE FUNCTION get_user_activity_stats()
RETURNS TABLE (
    total_users INTEGER,
    active_users INTEGER,
    inactive_users INTEGER,
    never_logged_in INTEGER,
    inactive_30_days INTEGER,
    inactive_90_days INTEGER
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COUNT(*)::INTEGER as total_users,
        COUNT(CASE 
            WHEN u.last_login IS NOT NULL 
            AND u.last_login >= NOW() - INTERVAL '30 days' 
            AND u.usertype != 'SYSTEM' 
            THEN 1 
        END)::INTEGER as active_users,
        COUNT(CASE 
            WHEN (u.last_login IS NULL OR u.last_login < NOW() - INTERVAL '30 days') 
            AND u.usertype != 'SYSTEM' 
            THEN 1 
        END)::INTEGER as inactive_users,
        COUNT(CASE 
            WHEN u.last_login IS NULL 
            AND u.usertype != 'SYSTEM' 
            THEN 1 
        END)::INTEGER as never_logged_in,
        COUNT(CASE 
            WHEN u.last_login IS NOT NULL 
            AND u.last_login < NOW() - INTERVAL '30 days' 
            AND u.usertype != 'SYSTEM' 
            THEN 1 
        END)::INTEGER as inactive_30_days,
        COUNT(CASE 
            WHEN u.last_login IS NOT NULL 
            AND u.last_login < NOW() - INTERVAL '90 days' 
            AND u.usertype != 'SYSTEM' 
            THEN 1 
        END)::INTEGER as inactive_90_days
    FROM users u;
END;
$$ LANGUAGE plpgsql;

-- Function to update user activity status
CREATE OR REPLACE FUNCTION update_user_last_login(user_id INTEGER)
RETURNS BOOLEAN AS $$
DECLARE
    updated_rows INTEGER;
BEGIN
    UPDATE users 
    SET 
        last_login = NOW(),
        updated_at = NOW()
    WHERE id = user_id;
    
    GET DIAGNOSTICS updated_rows = ROW_COUNT;
    
    RETURN updated_rows > 0;
END;
$$ LANGUAGE plpgsql;

-- Function to identify users for cleanup (inactive for specified days)
CREATE OR REPLACE FUNCTION get_inactive_users(inactive_days INTEGER DEFAULT 90)
RETURNS TABLE (
    user_id INTEGER,
    email VARCHAR,
    name VARCHAR,
    last_login TIMESTAMP WITH TIME ZONE,
    days_inactive INTEGER,
    usertype VARCHAR,
    created_at TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        u.id,
        u.email,
        u.name,
        u.last_login,
        CASE 
            WHEN u.last_login IS NULL THEN 
                EXTRACT(DAY FROM NOW() - u.created_at)::INTEGER
            ELSE 
                EXTRACT(DAY FROM NOW() - u.last_login)::INTEGER
        END as days_inactive,
        u.usertype,
        u.created_at
    FROM users u
    WHERE 
        u.usertype != 'SYSTEM'  -- Don't include system users
        AND (
            u.last_login IS NULL  -- Never logged in
            OR u.last_login < NOW() - INTERVAL '1 day' * inactive_days  -- Inactive for specified days
        )
    ORDER BY 
        CASE 
            WHEN u.last_login IS NULL THEN u.created_at
            ELSE u.last_login
        END ASC;
END;
$$ LANGUAGE plpgsql;

-- View for easy user activity monitoring
CREATE OR REPLACE VIEW user_activity_summary AS
SELECT 
    u.id,
    u.email,
    u.name,
    u.role,
    u.usertype as user_type,
    u.last_login,
    u.created_at,
    u.updated_at,
    CASE 
        WHEN u.usertype = 'SYSTEM' THEN false
        WHEN u.last_login IS NULL THEN false
        WHEN u.last_login < NOW() - INTERVAL '90 days' THEN false
        ELSE true
    END as is_active,
    CASE 
        WHEN u.last_login IS NULL THEN 'Never logged in'
        WHEN u.last_login < NOW() - INTERVAL '90 days' THEN 'Inactive (90+ days)'
        WHEN u.last_login < NOW() - INTERVAL '30 days' THEN 'Inactive (30+ days)'
        WHEN u.last_login < NOW() - INTERVAL '7 days' THEN 'Inactive (7+ days)'
        ELSE 'Active'
    END as activity_status,
    CASE 
        WHEN u.last_login IS NULL THEN 
            EXTRACT(DAY FROM NOW() - u.created_at)::INTEGER
        ELSE 
            EXTRACT(DAY FROM NOW() - u.last_login)::INTEGER
    END as days_since_activity
FROM users u
ORDER BY u.last_login DESC NULLS LAST;


CREATE INDEX IF NOT EXISTS idx_app_notifications_is_read ON app_notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_app_notifications_user_read ON app_notifications(user_id, is_read);

- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_app_notifications_user_id ON app_notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_app_notifications_request_id ON app_notifications(request_id);
CREATE INDEX IF NOT EXISTS idx_app_notifications_is_read ON app_notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_app_notifications_created_at ON app_notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_app_notifications_expires_at ON app_notifications(expires_at);

-- Create composite index for user notifications query
CREATE INDEX IF NOT EXISTS idx_app_notifications_user_unread ON app_notifications(user_id, is_read, created_at DESC);
-- Update the type constraint to match documentation
ALTER TABLE app_notifications 
DROP CONSTRAINT IF EXISTS app_notifications_type_check;

ALTER TABLE app_notifications 
ADD CONSTRAINT app_notifications_type_check 
CHECK (type IN ('info', 'warning', 'error', 'success', 'request_assigned', 'request_started', 'request_progress', 'request_completed', 'job_failed', 'agent_offline', 'system_alert'));
-- Create indexes for better performance if they don't exist
CREATE INDEX IF NOT EXISTS idx_audit_logs_details ON audit_logs USING GIN (details);
CREATE INDEX IF NOT EXISTS idx_audit_logs_location_country ON audit_logs(location_country);
CREATE INDEX IF NOT EXISTS idx_audit_logs_client_id ON audit_logs(client_id, created_at DESC);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_agent_heartbeats_agent_id_created ON agent_heartbeats(agent_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_agent_heartbeats_status ON agent_heartbeats(status);
CREATE INDEX IF NOT EXISTS idx_agent_heartbeats_created_at ON agent_heartbeats(created_at DESC);


-- Fixed Security Analytics Views - PostgreSQL Compatible
-- These views fix the ROUND() function errors and ensure PostgreSQL compatibility

-- 1. Security Event Trends View (hourly aggregation)
CREATE OR REPLACE VIEW security_event_trends AS
SELECT 
    DATE_TRUNC('hour', created_at) as time_bucket,
    COUNT(*) as total_events,
    COUNT(CASE WHEN severity = 'critical' THEN 1 END) as critical_events,
    COUNT(CASE WHEN severity = 'error' THEN 1 END) as high_events,
    COUNT(CASE WHEN severity = 'warning' THEN 1 END) as medium_events,
    COUNT(CASE WHEN severity = 'info' THEN 1 END) as low_events,
    COUNT(CASE WHEN action ILIKE '%block%' OR action ILIKE '%deny%' THEN 1 END) as blocked_events,
    COUNT(DISTINCT ip_address) as unique_ips,
    COUNT(DISTINCT user_id) as unique_users,
    STRING_AGG(DISTINCT action, ', ') as event_types
FROM audit_logs
WHERE log_type = 'security' 
    AND created_at >= NOW() - INTERVAL '7 days'
GROUP BY DATE_TRUNC('hour', created_at)
ORDER BY time_bucket DESC;

-- 2. Attack Vector Classification View
CREATE OR REPLACE VIEW attack_vector_analysis AS
SELECT 
    CASE 
        WHEN action ILIKE '%login%' AND action ILIKE '%failed%' THEN 'Brute Force'
        WHEN action ILIKE '%phish%' OR resource ILIKE '%email%' THEN 'Phishing'
        WHEN action ILIKE '%malware%' OR action ILIKE '%virus%' THEN 'Malware'
        WHEN action ILIKE '%ddos%' OR action ILIKE '%flood%' THEN 'DDoS'
        WHEN action ILIKE '%injection%' OR action ILIKE '%sql%' THEN 'SQL Injection'
        WHEN action ILIKE '%xss%' OR action ILIKE '%script%' THEN 'XSS'
        WHEN action ILIKE '%csrf%' OR action ILIKE '%forgery%' THEN 'CSRF'
        WHEN action ILIKE '%privilege%' OR action ILIKE '%escalat%' THEN 'Privilege Escalation'
        WHEN action ILIKE '%data%' AND action ILIKE '%exfil%' THEN 'Data Exfiltration'
        WHEN action ILIKE '%unauthorized%' OR action ILIKE '%access%' THEN 'Unauthorized Access'
        ELSE 'Other'
    END as attack_vector,
    COUNT(*) as total_attempts,
    COUNT(CASE WHEN severity = 'critical' THEN 1 END) as critical_attempts,
    COUNT(CASE WHEN action ILIKE '%block%' OR action ILIKE '%deny%' THEN 1 END) as blocked_attempts,
    COUNT(DISTINCT ip_address) as unique_sources,
    COUNT(DISTINCT user_id) as affected_users,
    MIN(created_at) as first_seen,
    MAX(created_at) as last_seen,
    CAST(
        COUNT(CASE WHEN action ILIKE '%block%' OR action ILIKE '%deny%' THEN 1 END) * 100.0 / 
        NULLIF(COUNT(*), 0) AS DECIMAL(5,2)
    ) as block_rate_percent,
    STRING_AGG(DISTINCT resource, ', ') as targeted_resources
FROM audit_logs
WHERE log_type = 'security' 
    AND created_at >= NOW() - INTERVAL '7 days'
GROUP BY attack_vector
HAVING COUNT(*) >= 1
ORDER BY total_attempts DESC;

-- 3. Geographic Threat Intelligence View
CREATE OR REPLACE VIEW geographic_threat_analysis AS
WITH country_stats AS (
    SELECT 
        COALESCE(location_country, 'Unknown') as country,
        COUNT(*) as total_threats,
        COUNT(CASE WHEN severity = 'critical' THEN 1 END) as critical_threats,
        COUNT(CASE WHEN action ILIKE '%block%' OR action ILIKE '%deny%' THEN 1 END) as blocked_threats,
        COUNT(DISTINCT ip_address) as unique_ips,
        COUNT(DISTINCT user_id) as affected_users,
        STRING_AGG(DISTINCT action, ', ') as attack_types,
        MIN(created_at) as first_seen,
        MAX(created_at) as last_seen,
        CAST(
            COUNT(CASE WHEN action ILIKE '%block%' OR action ILIKE '%deny%' THEN 1 END) * 100.0 / 
            NULLIF(COUNT(*), 0) AS DECIMAL(5,2)
        ) as success_block_rate
    FROM audit_logs
    WHERE log_type = 'security' 
        AND ip_address IS NOT NULL
        AND created_at >= NOW() - INTERVAL '7 days'
    GROUP BY location_country
)
SELECT 
    country,
    total_threats,
    critical_threats,
    blocked_threats,
    unique_ips,
    affected_users,
    attack_types,
    first_seen,
    last_seen,
    success_block_rate,
    CASE 
        WHEN critical_threats >= 10 THEN 'High Risk'
        WHEN total_threats >= 50 THEN 'Medium Risk'
        WHEN total_threats >= 10 THEN 'Low Risk'
        ELSE 'Monitoring'
    END as risk_level,
    RANK() OVER (ORDER BY total_threats DESC) as threat_rank
FROM country_stats
ORDER BY total_threats DESC;

-- 4. User Behavior Risk Analysis View (Fixed ROUND issues)
CREATE OR REPLACE VIEW user_risk_analysis AS
WITH user_activity AS (
    SELECT 
        u.id as user_id,
        u.email as user_email,
        u.name as user_name,
        u.role as user_role,
        COUNT(al.id) as total_activities,
        COUNT(CASE WHEN al.severity = 'critical' THEN 1 END) as critical_activities,
        COUNT(CASE WHEN al.severity = 'error' THEN 1 END) as error_activities,
        COUNT(CASE WHEN al.action ILIKE '%failed%' THEN 1 END) as failed_activities,
        COUNT(DISTINCT al.ip_address) as unique_ips,
        COUNT(DISTINCT al.resource) as accessed_resources,
        MIN(al.created_at) as first_activity,
        MAX(al.created_at) as last_activity,
        -- Risk score calculation
        (
            COUNT(CASE WHEN al.severity = 'critical' THEN 1 END) * 20 +
            COUNT(CASE WHEN al.severity = 'error' THEN 1 END) * 10 +
            COUNT(CASE WHEN al.severity = 'warning' THEN 1 END) * 5 +
            COUNT(CASE WHEN al.action ILIKE '%failed%' THEN 1 END) * 3 +
            CASE WHEN COUNT(DISTINCT al.ip_address) > 5 THEN 15 ELSE 0 END +
            CASE WHEN u.role = 'ADMIN' AND COUNT(al.id) > 100 THEN 10 ELSE 0 END
        )::DECIMAL / GREATEST(COUNT(al.id), 1) as base_risk_score
    FROM users u
    LEFT JOIN audit_logs al ON u.id = al.user_id
    WHERE al.created_at >= NOW() - INTERVAL '7 days' OR al.created_at IS NULL
    GROUP BY u.id, u.email, u.name, u.role
),
risk_categorization AS (
    SELECT 
        *,
        GREATEST(0, LEAST(100, base_risk_score)) as normalized_risk_score,
        CASE 
            WHEN base_risk_score >= 50 THEN 'Critical Risk'
            WHEN base_risk_score >= 30 THEN 'High Risk'
            WHEN base_risk_score >= 15 THEN 'Medium Risk'
            WHEN base_risk_score >= 5 THEN 'Low Risk'
            ELSE 'Normal'
        END as risk_category,
        CASE 
            WHEN last_activity >= NOW() - INTERVAL '5 minutes' THEN 'Active'
            WHEN last_activity >= NOW() - INTERVAL '1 hour' THEN 'Recent'
            WHEN last_activity >= NOW() - INTERVAL '24 hours' THEN 'Today'
            WHEN last_activity IS NOT NULL THEN 'Inactive'
            ELSE 'No Activity'
        END as activity_status
    FROM user_activity
    WHERE total_activities > 0
)
SELECT 
    user_id,
    user_email,
    user_name,
    user_role,
    total_activities,
    critical_activities,
    error_activities,
    failed_activities,
    unique_ips,
    accessed_resources,
    first_activity,
    last_activity,
    CAST(normalized_risk_score AS DECIMAL(5,2)) as risk_score,
    risk_category,
    activity_status,
    RANK() OVER (ORDER BY normalized_risk_score DESC) as risk_rank
FROM risk_categorization
ORDER BY normalized_risk_score DESC, total_activities DESC;

-- 5. Security Posture Dashboard View (Fixed ROUND and calculation issues)
CREATE OR REPLACE VIEW security_posture_dashboard AS
WITH daily_metrics AS (
    SELECT 
        DATE(created_at) as metric_date,
        COUNT(*) as total_events,
        COUNT(CASE WHEN severity = 'critical' THEN 1 END) as critical_events,
        COUNT(CASE WHEN severity = 'error' THEN 1 END) as error_events,
        COUNT(CASE WHEN severity = 'warning' THEN 1 END) as warning_events,
        COUNT(CASE WHEN action ILIKE '%block%' OR action ILIKE '%deny%' THEN 1 END) as blocked_events,
        COUNT(CASE WHEN action ILIKE '%patch%' OR action ILIKE '%update%' THEN 1 END) as patches_applied,
        COUNT(DISTINCT ip_address) as unique_threat_ips,
        COUNT(DISTINCT user_id) as active_users,
        -- Calculate daily posture score (0-100)
        GREATEST(0, 
            100 - (
                COUNT(CASE WHEN severity = 'critical' THEN 1 END) * 15 +
                COUNT(CASE WHEN severity = 'error' THEN 1 END) * 8 +
                COUNT(CASE WHEN severity = 'warning' THEN 1 END) * 3
            )::DECIMAL / GREATEST(COUNT(*), 1) * 5
        ) as daily_posture_score
    FROM audit_logs
    WHERE log_type = 'security' 
        AND created_at >= NOW() - INTERVAL '30 days'
    GROUP BY DATE(created_at)
),
trend_analysis AS (
    SELECT 
        *,
        LAG(daily_posture_score) OVER (ORDER BY metric_date) as prev_posture_score,
        LAG(critical_events) OVER (ORDER BY metric_date) as prev_critical_events,
        LAG(blocked_events) OVER (ORDER BY metric_date) as prev_blocked_events,
        AVG(daily_posture_score) OVER (
            ORDER BY metric_date 
            ROWS BETWEEN 6 PRECEDING AND CURRENT ROW
        ) as seven_day_avg_score
    FROM daily_metrics
)
SELECT 
    metric_date,
    total_events,
    critical_events,
    error_events,
    warning_events,
    blocked_events,
    patches_applied,
    unique_threat_ips,
    active_users,
    CAST(daily_posture_score AS DECIMAL(5,1)) as posture_score,
    CAST(seven_day_avg_score AS DECIMAL(5,1)) as seven_day_avg_score,
    CASE 
        WHEN prev_posture_score IS NOT NULL THEN
            CAST(daily_posture_score - prev_posture_score AS DECIMAL(5,1))
        ELSE 0
    END as posture_change,
    CASE 
        WHEN daily_posture_score >= 90 THEN 'Excellent'
        WHEN daily_posture_score >= 80 THEN 'Good'
        WHEN daily_posture_score >= 70 THEN 'Fair'
        WHEN daily_posture_score >= 60 THEN 'Poor'
        ELSE 'Critical'
    END as security_status,
    CASE 
        WHEN blocked_events::DECIMAL / NULLIF(total_events, 0) >= 0.8 THEN 'High'
        WHEN blocked_events::DECIMAL / NULLIF(total_events, 0) >= 0.6 THEN 'Medium'
        WHEN blocked_events::DECIMAL / NULLIF(total_events, 0) >= 0.4 THEN 'Low'
        ELSE 'Very Low'
    END as defense_effectiveness,
    CAST(blocked_events::DECIMAL / NULLIF(total_events, 0) * 100 AS DECIMAL(5,1)) as block_rate_percent
FROM trend_analysis
ORDER BY metric_date DESC;

-- 6. Threat Intelligence Correlation View (Fixed calculation issues)
CREATE OR REPLACE VIEW threat_intelligence_correlation AS
WITH threat_patterns AS (
    SELECT 
        ip_address,
        COUNT(*) as attack_frequency,
        COUNT(DISTINCT action) as attack_diversity,
        COUNT(DISTINCT resource) as target_diversity,
        STRING_AGG(DISTINCT action, ', ' ORDER BY action) as attack_methods,
        STRING_AGG(DISTINCT resource, ', ' ORDER BY resource) as targeted_resources,
        STRING_AGG(DISTINCT severity, ', ' ORDER BY severity DESC) as severity_levels,
        MIN(created_at) as first_seen,
        MAX(created_at) as last_seen,
        EXTRACT(EPOCH FROM (MAX(created_at) - MIN(created_at))) / 3600 as attack_duration_hours,
        location_country,
        COUNT(CASE WHEN severity = 'critical' THEN 1 END) as critical_attacks,
        -- Calculate threat score
        (
            COUNT(*) * 2 +
            COUNT(DISTINCT action) * 5 +
            COUNT(DISTINCT resource) * 3 +
            COUNT(CASE WHEN severity = 'critical' THEN 1 END) * 10
        ) as threat_score
    FROM audit_logs
    WHERE log_type = 'security' 
        AND ip_address IS NOT NULL
        AND created_at >= NOW() - INTERVAL '7 days'
    GROUP BY ip_address, location_country
    HAVING COUNT(*) >= 3  -- Only IPs with multiple attempts
),
correlation_analysis AS (
    SELECT 
        tp.*,
        CASE 
            WHEN attack_frequency >= 50 AND attack_diversity >= 5 THEN 'Advanced Persistent Threat'
            WHEN attack_frequency >= 20 AND critical_attacks >= 5 THEN 'High Severity Attacker'
            WHEN attack_diversity >= 8 THEN 'Multi-Vector Attacker'
            WHEN attack_frequency >= 30 THEN 'High Volume Attacker'
            WHEN critical_attacks >= 3 THEN 'Critical Threat'
            WHEN attack_frequency >= 10 THEN 'Moderate Threat'
            ELSE 'Low Priority'
        END as threat_classification,
        CASE 
            WHEN threat_score >= 200 THEN 'Immediate Action Required'
            WHEN threat_score >= 100 THEN 'High Priority'
            WHEN threat_score >= 50 THEN 'Medium Priority'
            ELSE 'Monitor'
        END as response_priority,
        ROW_NUMBER() OVER (ORDER BY threat_score DESC, attack_frequency DESC) as threat_rank
    FROM threat_patterns
)
SELECT 
    ip_address,
    location_country,
    attack_frequency,
    attack_diversity,
    target_diversity,
    attack_methods,
    targeted_resources,
    severity_levels,
    first_seen,
    last_seen,
    CAST(attack_duration_hours AS DECIMAL(8,2)) as attack_duration_hours,
    critical_attacks,
    threat_score,
    threat_classification,
    response_priority,
    threat_rank,
    CASE 
        WHEN last_seen >= NOW() - INTERVAL '1 hour' THEN 'Active'
        WHEN last_seen >= NOW() - INTERVAL '24 hours' THEN 'Recent'
        ELSE 'Historical'
    END as threat_status
FROM correlation_analysis
ORDER BY threat_score DESC, attack_frequency DESC;

-- 7. Compliance Monitoring View (Fixed calculation and ROUND issues)
CREATE OR REPLACE VIEW compliance_monitoring AS
WITH compliance_events AS (
    SELECT 
        DATE(created_at) as compliance_date,
        COUNT(*) as total_events,
        COUNT(CASE WHEN action ILIKE '%login%' THEN 1 END) as authentication_events,
        COUNT(CASE WHEN action ILIKE '%access%' THEN 1 END) as access_events,
        COUNT(CASE WHEN action ILIKE '%data%' THEN 1 END) as data_events,
        COUNT(CASE WHEN action ILIKE '%config%' OR action ILIKE '%setting%' THEN 1 END) as configuration_events,
        COUNT(CASE WHEN severity IN ('critical', 'error') THEN 1 END) as violation_events,
        COUNT(CASE WHEN action ILIKE '%encrypt%' OR action ILIKE '%decrypt%' THEN 1 END) as encryption_events,
        COUNT(CASE WHEN action ILIKE '%backup%' THEN 1 END) as backup_events,
        COUNT(CASE WHEN action ILIKE '%audit%' OR action ILIKE '%log%' THEN 1 END) as audit_events,
        -- Compliance score calculation (0-100)
        GREATEST(0, 
            100 - (
                COUNT(CASE WHEN severity = 'critical' THEN 1 END) * 20 +
                COUNT(CASE WHEN severity = 'error' THEN 1 END) * 10 +
                COUNT(CASE WHEN action ILIKE '%unauthoriz%' THEN 1 END) * 15 +
                COUNT(CASE WHEN action ILIKE '%fail%' AND action ILIKE '%backup%' THEN 1 END) * 25
            )::DECIMAL / GREATEST(COUNT(*), 1) * 10
        ) as daily_compliance_score
    FROM audit_logs
    WHERE log_type IN ('security', 'compliance') 
        AND created_at >= NOW() - INTERVAL '90 days'
    GROUP BY DATE(created_at)
),
compliance_trends AS (
    SELECT 
        *,
        AVG(daily_compliance_score) OVER (
            ORDER BY compliance_date 
            ROWS BETWEEN 6 PRECEDING AND CURRENT ROW
        ) as seven_day_avg_compliance,
        AVG(daily_compliance_score) OVER (
            ORDER BY compliance_date 
            ROWS BETWEEN 29 PRECEDING AND CURRENT ROW
        ) as thirty_day_avg_compliance,
        LAG(daily_compliance_score) OVER (ORDER BY compliance_date) as prev_day_score
    FROM compliance_events
)
SELECT 
    compliance_date,
    total_events,
    authentication_events,
    access_events,
    data_events,
    configuration_events,
    violation_events,
    encryption_events,
    backup_events,
    audit_events,
    CAST(daily_compliance_score AS DECIMAL(5,1)) as compliance_score,
    CAST(seven_day_avg_compliance AS DECIMAL(5,1)) as seven_day_avg,
    CAST(thirty_day_avg_compliance AS DECIMAL(5,1)) as thirty_day_avg,
    CASE 
        WHEN prev_day_score IS NOT NULL THEN
            CAST(daily_compliance_score - prev_day_score AS DECIMAL(5,1))
        ELSE 0
    END as daily_change,
    CASE 
        WHEN daily_compliance_score >= 95 THEN 'Excellent'
        WHEN daily_compliance_score >= 90 THEN 'Good'
        WHEN daily_compliance_score >= 85 THEN 'Acceptable'
        WHEN daily_compliance_score >= 80 THEN 'Needs Improvement'
        ELSE 'Non-Compliant'
    END as compliance_status,
    -- Regulatory framework scores (mock calculation)
    CAST(LEAST(100, daily_compliance_score + (authentication_events::DECIMAL / NULLIF(total_events, 0)) * 10) AS DECIMAL(5,1)) as gdpr_score,
    CAST(LEAST(100, daily_compliance_score + (audit_events::DECIMAL / NULLIF(total_events, 0)) * 15) AS DECIMAL(5,1)) as sox_score,
    CAST(LEAST(100, daily_compliance_score + (encryption_events::DECIMAL / NULLIF(total_events, 0)) * 20) AS DECIMAL(5,1)) as iso27001_score,
    CAST(LEAST(100, daily_compliance_score + (data_events::DECIMAL / NULLIF(total_events, 0)) * 12) AS DECIMAL(5,1)) as pci_score
FROM compliance_trends
ORDER BY compliance_date DESC;

-- 8. Real-time Security Alerting View (Fixed calculation issues)
CREATE OR REPLACE VIEW real_time_security_alerts AS
WITH active_threats AS (
    SELECT 
        id,
        action as alert_type,
        severity,
        resource as affected_resource,
        ip_address as source_ip,
        user_id as affected_user,
        location_country,
        created_at as alert_time,
        EXTRACT(EPOCH FROM (NOW() - created_at)) / 60 as age_minutes,
        details,
        -- Alert priority calculation
        CASE 
            WHEN severity = 'critical' THEN 100
            WHEN severity = 'error' THEN 75
            WHEN severity = 'warning' THEN 50
            ELSE 25
        END +
        CASE 
            WHEN action ILIKE '%breach%' OR action ILIKE '%compromise%' THEN 50
            WHEN action ILIKE '%malware%' OR action ILIKE '%virus%' THEN 40
            WHEN action ILIKE '%ddos%' OR action ILIKE '%flood%' THEN 35
            WHEN action ILIKE '%injection%' THEN 30
            WHEN action ILIKE '%brute%' OR action ILIKE '%force%' THEN 25
            ELSE 0
        END as priority_score
    FROM recent_critical_events
    WHERE created_at >= NOW() - INTERVAL '4 hours'
),
alert_categorization AS (
    SELECT 
        *,
        CASE 
            WHEN priority_score >= 150 THEN 'P0 - Critical'
            WHEN priority_score >= 120 THEN 'P1 - High'
            WHEN priority_score >= 80 THEN 'P2 - Medium'
            ELSE 'P3 - Low'
        END as alert_priority,
        CASE 
            WHEN severity = 'critical' AND age_minutes > 5 THEN 'Overdue'
            WHEN severity = 'error' AND age_minutes > 15 THEN 'Overdue'
            WHEN severity = 'warning' AND age_minutes > 60 THEN 'Overdue'
            WHEN age_minutes <= 5 THEN 'New'
            ELSE 'Active'
        END as alert_status,
        CASE 
            WHEN priority_score >= 150 THEN 'Immediate escalation required'
            WHEN priority_score >= 120 THEN 'Security team notification'
            WHEN priority_score >= 80 THEN 'Standard monitoring'
            ELSE 'Log and monitor'
        END as recommended_action
    FROM active_threats
)
SELECT 
    id as alert_id,
    alert_type,
    severity,
    affected_resource,
    source_ip,
    affected_user,
    location_country,
    alert_time,
    CAST(age_minutes AS DECIMAL(8,1)) as age_minutes,
    priority_score,
    alert_priority,
    alert_status,
    recommended_action,
    details,
    ROW_NUMBER() OVER (ORDER BY priority_score DESC, age_minutes ASC) as alert_rank,
    CASE 
        WHEN source_ip IN (
            SELECT ip_address 
            FROM threat_intelligence_correlation 
            WHERE threat_classification LIKE '%Advanced%' 
               OR response_priority = 'Immediate Action Required'
        ) THEN 'Known Threat Actor'
        ELSE 'Unknown Source'
    END as threat_actor_status
FROM alert_categorization
ORDER BY priority_score DESC, age_minutes ASC;

-- 9. Network Security Zones Analysis View (Fixed IP range checks and calculations)
CREATE OR REPLACE VIEW network_security_zones AS
WITH zone_classification AS (
    SELECT 
        ip_address,
        CASE 
            WHEN ip_address IS NULL THEN 'Unknown'
            WHEN ip_address::text ~ '^10\.' THEN 'Internal Network'
            WHEN ip_address::text ~ '^172\.(1[6-9]|2[0-9]|3[01])\.' THEN 'Internal Network'  
            WHEN ip_address::text ~ '^192\.168\.' THEN 'Internal Network'
            WHEN ip_address::text ~ '^127\.' THEN 'Localhost'
            WHEN resource ILIKE '%dmz%' OR resource ILIKE '%external%' THEN 'DMZ'
            WHEN resource ILIKE '%admin%' OR resource ILIKE '%mgmt%' THEN 'Management Zone'
            WHEN resource ILIKE '%secure%' OR resource ILIKE '%vault%' THEN 'Secure Zone'
            ELSE 'External/Internet'
        END as network_zone,
        COUNT(*) as total_events,
        COUNT(CASE WHEN severity = 'critical' THEN 1 END) as critical_events,
        COUNT(CASE WHEN severity = 'error' THEN 1 END) as error_events,
        COUNT(CASE WHEN action ILIKE '%block%' THEN 1 END) as blocked_events,
        COUNT(DISTINCT action) as unique_attack_types,
        COUNT(DISTINCT resource) as affected_resources,
        MIN(created_at) as first_activity,
        MAX(created_at) as last_activity,
        location_country
    FROM audit_logs
    WHERE log_type = 'security' 
        AND created_at >= NOW() - INTERVAL '24 hours'
    GROUP BY ip_address, 
             CASE 
                WHEN ip_address IS NULL THEN 'Unknown'
                WHEN ip_address::text ~ '^10\.' THEN 'Internal Network'
                WHEN ip_address::text ~ '^172\.(1[6-9]|2[0-9]|3[01])\.' THEN 'Internal Network'  
                WHEN ip_address::text ~ '^192\.168\.' THEN 'Internal Network'
                WHEN ip_address::text ~ '^127\.' THEN 'Localhost'
                WHEN resource ILIKE '%dmz%' OR resource ILIKE '%external%' THEN 'DMZ'
                WHEN resource ILIKE '%admin%' OR resource ILIKE '%mgmt%' THEN 'Management Zone'
                WHEN resource ILIKE '%secure%' OR resource ILIKE '%vault%' THEN 'Secure Zone'
                ELSE 'External/Internet'
             END,
             location_country
),
zone_aggregation AS (
    SELECT 
        network_zone,
        COUNT(DISTINCT ip_address) as unique_ips,
        SUM(total_events) as zone_total_events,
        SUM(critical_events) as zone_critical_events,
        SUM(error_events) as zone_error_events,
        SUM(blocked_events) as zone_blocked_events,
        AVG(unique_attack_types::DECIMAL) as avg_attack_diversity,
        SUM(affected_resources) as total_affected_resources,
        MIN(first_activity) as zone_first_activity,
        MAX(last_activity) as zone_last_activity,
        STRING_AGG(DISTINCT location_country, ', ') as countries,
        -- Zone risk calculation
        (
            SUM(critical_events) * 10 +
            SUM(error_events) * 5 +
            SUM(total_events) * 1 +
            COUNT(DISTINCT ip_address) * 2
        ) as zone_risk_score
    FROM zone_classification
    GROUP BY network_zone
)
SELECT 
    network_zone,
    unique_ips,
    zone_total_events,
    zone_critical_events,
    zone_error_events,
    zone_blocked_events,
    CAST(avg_attack_diversity AS DECIMAL(5,1)) as avg_attack_diversity,
    total_affected_resources,
    zone_first_activity,
    zone_last_activity,
    countries,
    zone_risk_score,
    CASE 
        WHEN zone_risk_score >= 500 THEN 'Critical Risk Zone'
        WHEN zone_risk_score >= 200 THEN 'High Risk Zone'
        WHEN zone_risk_score >= 100 THEN 'Medium Risk Zone'
        WHEN zone_risk_score >= 50 THEN 'Low Risk Zone'
        ELSE 'Minimal Risk Zone'
    END as risk_classification,
    CAST(zone_blocked_events::DECIMAL / NULLIF(zone_total_events, 0) * 100 AS DECIMAL(5,1)) as block_effectiveness_percent,
    ROW_NUMBER() OVER (ORDER BY zone_risk_score DESC) as risk_rank
FROM zone_aggregation
ORDER BY zone_risk_score DESC;

-- 10. Security Metrics Summary View (Fixed calculation issues)
CREATE OR REPLACE VIEW security_metrics_summary AS
WITH current_metrics AS (
    SELECT 
        COUNT(*) as total_security_events_24h,
        COUNT(CASE WHEN severity = 'critical' THEN 1 END) as critical_events_24h,
        COUNT(CASE WHEN severity = 'error' THEN 1 END) as error_events_24h,
        COUNT(CASE WHEN action ILIKE '%login%' AND action ILIKE '%failed%' THEN 1 END) as failed_logins_24h,
        COUNT(CASE WHEN action ILIKE '%login%' AND action NOT ILIKE '%failed%' THEN 1 END) as successful_logins_24h,
        COUNT(CASE WHEN action ILIKE '%block%' OR action ILIKE '%deny%' THEN 1 END) as blocked_attacks_24h,
        COUNT(DISTINCT ip_address) as unique_threat_ips_24h,
        COUNT(DISTINCT user_id) as active_users_24h
    FROM audit_logs
    WHERE log_type = 'security' 
        AND created_at >= NOW() - INTERVAL '24 hours'
),
previous_metrics AS (
    SELECT 
        COUNT(*) as total_security_events_prev_24h,
        COUNT(CASE WHEN severity = 'critical' THEN 1 END) as critical_events_prev_24h,
        COUNT(CASE WHEN action ILIKE '%block%' OR action ILIKE '%deny%' THEN 1 END) as blocked_attacks_prev_24h
    FROM audit_logs
    WHERE log_type = 'security' 
        AND created_at >= NOW() - INTERVAL '48 hours'
        AND created_at < NOW() - INTERVAL '24 hours'
),
active_threats AS (
    SELECT COUNT(*) as active_threat_count
    FROM recent_critical_events
    WHERE severity IN ('critical', 'error')
        AND created_at >= NOW() - INTERVAL '1 hour'
),
compliance_score AS (
    SELECT 
        CAST(AVG(compliance_score) AS DECIMAL(5,1)) as current_compliance_score
    FROM compliance_monitoring
    WHERE compliance_date >= CURRENT_DATE - INTERVAL '7 days'
),
system_uptime AS (
    SELECT 
        CAST(
            100 - (
                COUNT(CASE WHEN action ILIKE '%down%' OR action ILIKE '%offline%' THEN 1 END)::DECIMAL / 
                NULLIF(COUNT(*), 0) * 100
            ) AS DECIMAL(5,2)
        ) as availability_percentage
    FROM audit_logs
    WHERE created_at >= NOW() - INTERVAL '24 hours'
)
SELECT 
    cm.total_security_events_24h,
    cm.critical_events_24h,
    cm.error_events_24h,
    cm.failed_logins_24h,
    cm.successful_logins_24h,
    cm.blocked_attacks_24h,
    cm.unique_threat_ips_24h,
    cm.active_users_24h,
    at.active_threat_count,
    COALESCE(cs.current_compliance_score, 85.0) as current_compliance_score,
    COALESCE(su.availability_percentage, 99.5) as availability_percentage,
    -- Trend calculations
    CASE 
        WHEN pm.total_security_events_prev_24h > 0 THEN
            CAST(
                (cm.total_security_events_24h - pm.total_security_events_prev_24h)::DECIMAL / 
                pm.total_security_events_prev_24h * 100 AS DECIMAL(6,1)
            )
        ELSE 0
    END as total_events_trend_percent,
    CASE 
        WHEN pm.critical_events_prev_24h > 0 THEN
            CAST(
                (cm.critical_events_24h - pm.critical_events_prev_24h)::DECIMAL / 
                pm.critical_events_prev_24h * 100 AS DECIMAL(6,1)
            )
        ELSE 0
    END as critical_events_trend_percent,
    CASE 
        WHEN pm.blocked_attacks_prev_24h > 0 THEN
            CAST(
                (cm.blocked_attacks_24h - pm.blocked_attacks_prev_24h)::DECIMAL / 
                pm.blocked_attacks_prev_24h * 100 AS DECIMAL(6,1)
            )
        ELSE 0
    END as blocked_attacks_trend_percent,
    -- Overall security health score (0-100)
    CAST(
        GREATEST(0, 
            100 - 
            (cm.critical_events_24h * 5) - 
            (cm.error_events_24h * 2) - 
            (at.active_threat_count * 3) +
            (LEAST(cm.blocked_attacks_24h, 20) * 0.5) +
            (COALESCE(cs.current_compliance_score, 85.0) * 0.1)
        ) AS DECIMAL(5,1)
    ) as overall_security_score,
    CURRENT_TIMESTAMP as last_updated
FROM current_metrics cm
CROSS JOIN previous_metrics pm
CROSS JOIN active_threats at
CROSS JOIN compliance_score cs
CROSS JOIN system_uptime su;


-- Create helper function to get enabled features for an agent
CREATE OR REPLACE FUNCTION get_enabled_features(agent_uuid UUID)
RETURNS TABLE(feature_name TEXT, feature_config JSONB) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    (feature->>'name')::TEXT as feature_name,
    (feature->'config')::JSONB as feature_config
  FROM agents,
       jsonb_array_elements(agents.feature_config->'features') AS feature
  WHERE agents.agent_id = agent_uuid
    AND (feature->>'enabled')::BOOLEAN = true;
END;
$$ LANGUAGE plpgsql;

-- Create helper function to get feature statistics
CREATE OR REPLACE FUNCTION get_feature_stats()
RETURNS TABLE(
  total_agents BIGINT,
  avg_features_per_agent NUMERIC,
  most_used_feature TEXT,
  feature_usage JSONB
) AS $$
BEGIN
  RETURN QUERY
  WITH feature_counts AS (
    SELECT 
      (feature->>'name')::TEXT as feature_name,
      COUNT(*) as usage_count
    FROM agents,
         jsonb_array_elements(agents.feature_config->'features') AS feature
    WHERE (feature->>'enabled')::BOOLEAN = true
    GROUP BY feature->>'name'
  ),
  agent_stats AS (
    SELECT 
      COUNT(*) as total_agents,
      COALESCE(AVG(jsonb_array_length(
        COALESCE(
          jsonb_path_query_array(feature_config, '$.features[*] ? (@.enabled == true)'),
          '[]'::jsonb
        )
      )), 0) as avg_features
    FROM agents
    WHERE feature_config IS NOT NULL
  )
  SELECT 
    COALESCE(agent_stats.total_agents, 0),
    COALESCE(agent_stats.avg_features, 0),
    COALESCE((SELECT feature_name FROM feature_counts ORDER BY usage_count DESC LIMIT 1), 'none'),
    COALESCE(jsonb_object_agg(fc.feature_name, fc.usage_count), '{}'::jsonb) as feature_usage
  FROM agent_stats
  LEFT JOIN feature_counts fc ON TRUE
  GROUP BY agent_stats.total_agents, agent_stats.avg_features;
END;
$$ LANGUAGE plpgsql;