# =====================================================
# Example agent.service file (systemd service)
# =====================================================
# File: /etc/systemd/system/thbdevops-agent.service

[Unit]
Description=THB DevOps Agent
After=network.target
StartLimitIntervalSec=0

[Service]
Type=simple
Restart=always
RestartSec=5
User=thbdevops
WorkingDirectory=/opt/thbdevops
Environment=JAVA_HOME=/usr/lib/jvm/java-11-openjdk-amd64

# The --config parameter controls which features are enabled at runtime
ExecStart=/usr/bin/java -jar /opt/thbdevops/thbdevops-agent.jar --config /opt/thbdevops/agent.properties

# Logging
StandardOutput=journal
StandardError=journal
SyslogIdentifier=thbdevops-agent

# Security
NoNewPrivileges=yes
PrivateTmp=yes
ProtectSystem=strict
ProtectHome=yes
ReadWritePaths=/opt/thbdevops/logs /var/log/thbdevops

[Install]
WantedBy=multi-user.target

# =====================================================
# Example agent.properties file (runtime configuration)
# =====================================================
# File: /opt/thbdevops/agent.properties

# THB DevOps Agent Configuration
# Generated: 2025-01-24T10:30:00Z
# Build System: Enhanced Template System
# Feature Control: Runtime via agent.properties

# Agent Identity
agent.uuid=550e8400-e29b-41d4-a716-446655440000
agent.name=Production-Server-01
client.id=client-550e8400

# Server Configuration
server.url=https://monitoring.company.com
heartbeat.url=https://monitoring.company.com/api/heartbeat
metrics.url=https://monitoring.company.com/api/metrics
logs.url=https://monitoring.company.com/api/logs

# Environment Configuration
environments=production,staging

# Feature Configuration - ALL FEATURES AVAILABLE IN JAR
# Enable/disable features by setting to true/false
# Features will only run if explicitly enabled here

# Node Log Scraping - ENABLED
feature.scrape_nodelogs.enabled=true
feature.scrape_nodelogs.logPaths=/var/log/app,/opt/app/logs
feature.scrape_nodelogs.scrapeInterval=300

# Node Metrics Collection - ENABLED  
feature.scrape_nodemetrics.enabled=true
feature.scrape_nodemetrics.metricsInterval=60
feature.scrape_nodemetrics.metricsEndpoint=/metrics

# Docker Log Scraping - DISABLED
feature.scrape_dockerlogs.enabled=false
feature.scrape_dockerlogs.dockerHost=unix:///var/run/docker.sock
feature.scrape_dockerlogs.containerFilters=app-*,web-*

# Docker Metrics Collection - DISABLED
feature.scrape_dockermetrics.enabled=false
feature.scrape_dockermetrics.dockerHost=unix:///var/run/docker.sock
feature.scrape_dockermetrics.metricsPort=9100

# Global Features List (comma-separated enabled features)
features.enabled=scrape_nodelogs,scrape_nodemetrics
features.available=scrape_nodelogs,scrape_nodemetrics,scrape_dockerlogs,scrape_dockermetrics

# Feature-specific Configuration Parameters
feature.scrape_nodelogs.logFormat=json
feature.scrape_nodelogs.maxFileSize=100MB
feature.scrape_nodelogs.retentionDays=7

feature.scrape_nodemetrics.includeCPU=true
feature.scrape_nodemetrics.includeMemory=true
feature.scrape_nodemetrics.includeDisk=true
feature.scrape_nodemetrics.includeNetwork=true

# Heartbeat Configuration
heartbeat.interval.minutes=5
heartbeat.retry.attempts=3
heartbeat.retry.delay.seconds=30
heartbeat.timeout.seconds=60

# Logging Configuration
logging.level=INFO
logging.file.enabled=true
logging.file.path=/opt/thbdevops/logs/agent.log
logging.file.maxSize=10MB
logging.file.maxHistory=5
logging.console.enabled=true

# Build Information
build.time=2025-01-24T10:30:00Z
build.version=1.0.0
build.system=enhanced-template-system
runtime.control=true

# =====================================================
# Management Commands
# =====================================================

# Install and enable the service
sudo systemctl enable thbdevops-agent.service
sudo systemctl start thbdevops-agent.service

# Check status
sudo systemctl status thbdevops-agent.service

# View logs
sudo journalctl -u thbdevops-agent.service -f

# Reload configuration (restart service to pick up agent.properties changes)
sudo systemctl restart thbdevops-agent.service

# Disable specific feature at runtime (edit agent.properties)
# Change: feature.scrape_dockerlogs.enabled=false
# Then: sudo systemctl restart thbdevops-agent.service

# =====================================================
# Runtime Feature Control Examples
# =====================================================

# Example 1: Enable only log scraping
features.enabled=scrape_nodelogs
feature.scrape_nodelogs.enabled=true
feature.scrape_nodemetrics.enabled=false
feature.scrape_dockerlogs.enabled=false
feature.scrape_dockermetrics.enabled=false

# Example 2: Enable all features
features.enabled=scrape_nodelogs,scrape_nodemetrics,scrape_dockerlogs,scrape_dockermetrics
feature.scrape_nodelogs.enabled=true
feature.scrape_nodemetrics.enabled=true
feature.scrape_dockerlogs.enabled=true
feature.scrape_dockermetrics.enabled=true

# Example 3: Docker-only monitoring
features.enabled=scrape_dockerlogs,scrape_dockermetrics
feature.scrape_nodelogs.enabled=false
feature.scrape_nodemetrics.enabled=false
feature.scrape_dockerlogs.enabled=true
feature.scrape_dockermetrics.enabled=true