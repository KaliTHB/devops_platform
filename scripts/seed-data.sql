-- SSH Tunnel Management Platform - Sample Data
-- Consolidated seed data script for development and testing

-- Adding default groups for admin and user access control
-- Insert default groups
INSERT INTO groups (name, description, role, clients, is_active, created_by) VALUES
  ('G-ADMIN', 'Administrator group with full system access', 'admin', 'ALL', true, 1),
  ('G-USER', 'Standard user group with limited access', 'user', 'ALL', true, 1)
ON CONFLICT (name) DO NOTHING;

-- Insert sample clients first
INSERT INTO clients (name, description, contact_email) VALUES
  ('Acme Corporation', 'Main enterprise client', 'contact@acme.com'),
  ('TechStart Inc', 'Startup technology company', 'admin@techstart.com'),
  ('Global Systems', 'International systems integrator', 'support@globalsys.com')
ON CONFLICT DO NOTHING;

-- Insert sample users with encrypted passwords and proper client assignments
INSERT INTO users (email, name, password, password_salt, role, clients) VALUES
  ('admin@devops.com', 'System Administrator', 'pbkdf2_sha256$260000$salt123$hashedpassword123', 'salt123', 'ADMIN', 'ALL'),
  ('manager@devops.com', 'DevOps Manager', 'pbkdf2_sha256$260000$salt789$hashedpassword789', 'salt789', 'ADMIN', 'ALL')
ON CONFLICT (email) DO NOTHING;

-- Insert user with specific client assignments using client UUIDs
INSERT INTO users (email, name, password, password_salt, role, clients) 
SELECT 
  'user@devops.com', 
  'DevOps Engineer', 
  'pbkdf2_sha256$260000$salt456$hashedpassword456', 
  'salt456', 
  'USER', 
  string_agg(c.client_id::text, ',')
FROM clients c 
WHERE c.name IN ('Acme Corporation', 'TechStart Inc')
ON CONFLICT (email) DO UPDATE SET 
  clients = EXCLUDED.clients;

-- Adding group membership for default users
-- Insert group memberships for default users
INSERT INTO group_members (group_id, user_id, added_by) 
SELECT g.id, u.id, 1
FROM groups g, users u 
WHERE g.name = 'G-ADMIN' AND u.email = 'admin@devops.com'
ON CONFLICT (group_id, user_id) DO NOTHING;

INSERT INTO group_members (group_id, user_id, added_by) 
SELECT g.id, u.id, 1
FROM groups g, users u 
WHERE g.name = 'G-ADMIN' AND u.email = 'manager@devops.com'
ON CONFLICT (group_id, user_id) DO NOTHING;

INSERT INTO group_members (group_id, user_id, added_by) 
SELECT g.id, u.id, 1
FROM groups g, users u 
WHERE g.name = 'G-USER' AND u.email = 'user@devops.com'
ON CONFLICT (group_id, user_id) DO NOTHING;

-- Insert sample agents (using client UUIDs from the clients table)
INSERT INTO agents (agent_name, description, hostname, ip_address, status, os, cpu, memory, environment, client_uuid, parameters) 
SELECT 
  'Production Web Server 1', 
  'Main production web server', 
  'prod-web-01', 
  '10.0.1.10', 
  'ONLINE', 
  'Ubuntu 22.04', 
  'Intel Xeon E5-2686 v4', 
  '16GB', 
  ARRAY['production', 'web'], 
  c.client_id, 
  '{"monitoring": true, "backup": "daily"}'::jsonb
FROM clients c WHERE c.name = 'Acme Corporation'
ON CONFLICT (hostname) DO NOTHING;

INSERT INTO agents (agent_name, description, hostname, ip_address, status, os, cpu, memory, environment, client_uuid, parameters) 
SELECT 
  'Production Web Server 2', 
  'Secondary production web server', 
  'prod-web-02', 
  '10.0.1.11', 
  'ONLINE', 
  'Ubuntu 22.04', 
  'Intel Xeon E5-2686 v4', 
  '16GB', 
  ARRAY['production', 'web'], 
  c.client_id, 
  '{"monitoring": true, "backup": "daily"}'::jsonb
FROM clients c WHERE c.name = 'Acme Corporation'
ON CONFLICT (hostname) DO NOTHING;

INSERT INTO agents (agent_name, description, hostname, ip_address, status, os, cpu, memory, environment, client_uuid, parameters) 
SELECT 
  'Staging Server', 
  'Staging environment server', 
  'staging-01', 
  '10.0.2.10', 
  'OFFLINE', 
  'Ubuntu 20.04', 
  'Intel Xeon E5-2676 v3', 
  '8GB', 
  ARRAY['staging'], 
  c.client_id, 
  '{"monitoring": false, "backup": "weekly"}'::jsonb
FROM clients c WHERE c.name = 'TechStart Inc'
ON CONFLICT (hostname) DO NOTHING;

INSERT INTO agents (agent_name, description, hostname, ip_address, status, os, cpu, memory, environment, client_uuid, parameters) 
SELECT 
  'Development Server', 
  'Development environment server', 
  'dev-01', 
  '10.0.3.10', 
  'MAINTENANCE', 
  'Ubuntu 22.04', 
  'Intel Xeon E5-2676 v3', 
  '8GB', 
  ARRAY['development'], 
  c.client_id, 
  '{"monitoring": false, "backup": "none"}'::jsonb
FROM clients c WHERE c.name = 'Global Systems'
ON CONFLICT (hostname) DO NOTHING;

-- Insert sample jobs (using agent UUIDs and client UUIDs)
INSERT INTO jobs (job_name, description, command, status, priority, agent_id, client_uuid, created_by) 
SELECT 
  'System Health Check', 
  'Check system health and resources', 
  'bash /opt/scripts/health_check.sh', 
  'COMPLETED', 
  'HIGH', 
  a.agent_id, 
  a.client_uuid,
  u.id
FROM agents a, users u 
WHERE a.hostname = 'prod-web-01' AND u.email = 'admin@devops.com'
ON CONFLICT DO NOTHING;

INSERT INTO jobs (job_name, description, command, status, priority, agent_id, client_uuid, created_by) 
SELECT 
  'Log Rotation', 
  'Rotate application logs', 
  'logrotate /etc/logrotate.conf', 
  'PENDING', 
  'MEDIUM', 
  a.agent_id, 
  a.client_uuid,
  u.id
FROM agents a, users u 
WHERE a.hostname = 'prod-web-01' AND u.email = 'admin@devops.com'
ON CONFLICT DO NOTHING;

INSERT INTO jobs (job_name, description, command, status, priority, agent_id, client_uuid, created_by) 
SELECT 
  'Database Backup', 
  'Backup production database', 
  'pg_dump production_db > /backups/db_$(date +%Y%m%d).sql', 
  'RUNNING', 
  'CRITICAL', 
  a.agent_id, 
  a.client_uuid,
  u.id
FROM agents a, users u 
WHERE a.hostname = 'prod-web-02' AND u.email = 'admin@devops.com'
ON CONFLICT DO NOTHING;

INSERT INTO jobs (job_name, description, command, status, priority, agent_id, client_uuid, created_by) 
SELECT 
  'Security Scan', 
  'Run security vulnerability scan', 
  'nmap -sV localhost', 
  'FAILED', 
  'HIGH', 
  a.agent_id, 
  a.client_uuid,
  u.id
FROM agents a, users u 
WHERE a.hostname = 'staging-01' AND u.email = 'user@devops.com'
ON CONFLICT DO NOTHING;

-- Insert sample schedules (using agent UUIDs and job IDs)
INSERT INTO schedules (name, description, cron_pattern, is_active, job_id, agent_id) 
SELECT 
  'Daily Health Check', 
  'Run health check every day at 6 AM', 
  '0 6 * * *', 
  true, 
  j.id, 
  a.agent_id
FROM jobs j, agents a 
WHERE j.job_name = 'System Health Check' AND a.hostname = 'prod-web-01'
ON CONFLICT DO NOTHING;

INSERT INTO schedules (name, description, cron_pattern, is_active, job_id, agent_id) 
SELECT 
  'Weekly Log Rotation', 
  'Rotate logs every Sunday at midnight', 
  '0 0 * * 0', 
  true, 
  j.id, 
  a.agent_id
FROM jobs j, agents a 
WHERE j.job_name = 'Log Rotation' AND a.hostname = 'prod-web-01'
ON CONFLICT DO NOTHING;

INSERT INTO schedules (name, description, cron_pattern, is_active, job_id, agent_id) 
SELECT 
  'Daily Database Backup', 
  'Backup database every day at 2 AM', 
  '0 2 * * *', 
  true, 
  j.id, 
  a.agent_id
FROM jobs j, agents a 
WHERE j.job_name = 'Database Backup' AND a.hostname = 'prod-web-02'
ON CONFLICT DO NOTHING;

-- Insert sample requests
INSERT INTO requests (title, description, status, priority, requested_by, assigned_to) VALUES
  ('Deploy New Feature', 'Deploy user authentication feature to production', 'in_progress', 'high', 2, 1),
  ('Server Maintenance', 'Schedule maintenance window for prod-web-02', 'pending', 'medium', 2, 1),
  ('Security Update', 'Apply latest security patches to all servers', 'completed', 'critical', 1, 1)
ON CONFLICT DO NOTHING;

-- Insert sample notification channels
INSERT INTO notification_channels (name, type, description, is_active, configuration, created_by) VALUES
  ('Production Slack Alerts', 'slack', 'Slack webhook for production environment alerts', true, '{"url": "https://hooks.slack.com/services/T00000000/B00000000/XXXXXXXXXXXXXXXXXXXXXXXX", "channel": "#production-alerts"}', 1),
  ('Admin Gmail Notifications', 'email', 'Gmail notifications for system administrators', true, '{"email": "admin@devops.com", "smtp_server": "smtp.gmail.com", "smtp_port": 587}', 1),
  ('DevOps Team Outlook', 'email', 'Outlook notifications for DevOps team', true, '{"email": "devops@company.com", "smtp_server": "smtp.office365.com", "smtp_port": 587}', 1),
  ('Critical Alerts Webhook', 'webhook', 'Custom webhook for critical system alerts', true, '{"url": "https://api.company.com/webhooks/alerts", "method": "POST", "headers": {"Authorization": "Bearer token123"}}', 1),
  ('Development Team Email', 'email', 'General email notifications for development team', false, '{"email": "dev-team@company.com", "smtp_server": "mail.company.com", "smtp_port": 25}', 1)
ON CONFLICT DO NOTHING;

-- Insert sample job notification channel relationships
INSERT INTO job_notification_channels (job_id, notification_channel_id, event_types) 
SELECT j.id, nc.id, ARRAY['completed', 'failed']
FROM jobs j, notification_channels nc 
WHERE j.job_name = 'System Health Check' AND nc.name = 'Production Slack Alerts'
ON CONFLICT DO NOTHING;

INSERT INTO job_notification_channels (job_id, notification_channel_id, event_types) 
SELECT j.id, nc.id, ARRAY['failed']
FROM jobs j, notification_channels nc 
WHERE j.job_name = 'Log Rotation' AND nc.name = 'Admin Gmail Notifications'
ON CONFLICT DO NOTHING;

INSERT INTO job_notification_channels (job_id, notification_channel_id, event_types) 
SELECT j.id, nc.id, ARRAY['completed', 'failed']
FROM jobs j, notification_channels nc 
WHERE j.job_name = 'Database Backup' AND nc.name = 'Production Slack Alerts'
ON CONFLICT DO NOTHING;

INSERT INTO job_notification_channels (job_id, notification_channel_id, event_types) 
SELECT j.id, nc.id, ARRAY['failed']
FROM jobs j, notification_channels nc 
WHERE j.job_name = 'Database Backup' AND nc.name = 'DevOps Team Outlook'
ON CONFLICT DO NOTHING;

INSERT INTO job_notification_channels (job_id, notification_channel_id, event_types) 
SELECT j.id, nc.id, ARRAY['completed', 'failed']
FROM jobs j, notification_channels nc 
WHERE j.job_name = 'Security Scan' AND nc.name = 'Critical Alerts Webhook'
ON CONFLICT DO NOTHING;
