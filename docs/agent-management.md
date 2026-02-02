# Agent Management System

## Overview
Comprehensive agent management system for registering, monitoring, and managing DevOps agents with JAR file generation and feature-based configuration.

## Agent Features System

### Available Features
Agents can be configured with specific features that control JAR functionality:

- **scrape_nodelogs**: Enable node log scraping
- **scrape_nodemetrics**: Enable node metrics collection
- **scrape_dockerlogs**: Enable Docker container log scraping
- **scrape_dockermetrics**: Enable Docker container metrics collection

### Feature Configuration
- **Default State**: New agents have all features disabled by default
- **Dynamic Control**: Features can be enabled/disabled through heartbeat updates
- **JAR Integration**: Features control specific Java classes in the agent JAR
- **Update Frequency**: Feature changes applied every 15 minutes via heartbeat

## Agent Registration

### Manual Registration
1. Navigate to **Agents** → **Create Agent**
2. Fill in agent details (name, hostname, IP address)
3. Select client assignment
4. Configure initial features (optional)
5. Generate and download JAR file

### Automatic Registration
- Agents can self-register using API endpoints
- Requires valid client credentials
- Automatic hostname and IP detection

## Agent Monitoring

### Real-time Status
- **Online/Offline Status**: Live connection monitoring
- **Last Seen**: Timestamp of last heartbeat
- **System Information**: OS, CPU, memory, disk usage
- **Feature Status**: Current enabled features

### Metrics Collection
- **System Metrics**: CPU, memory, disk, network usage
- **Application Metrics**: Response times, database connections
- **Custom Metrics**: Agent-specific performance indicators
- **Retention**: Configurable data retention periods

## JAR File Management

### Generation Process
1. Agent configuration determines enabled features
2. JAR built with corresponding Java classes
3. Configuration file embedded with feature flags
4. Signed JAR ready for deployment

### Feature Classes
- `NodeLogScraper.class`: Node log collection
- `NodeMetricsScraper.class`: Node metrics gathering
- `DockerLogScraper.class`: Docker log extraction
- `DockerMetricsScraper.class`: Docker metrics collection

### Deployment
- Download JAR from agent details page
- Deploy to target system
- Configure connection parameters
- Start agent service

## Heartbeat System

### Frequency
- **Interval**: Every 15 minutes
- **Timeout**: 5-minute connection timeout
- **Retry Logic**: 3 retry attempts with exponential backoff

### Heartbeat Data
- Agent status and health information
- System resource utilization
- Feature configuration updates
- Error reporting and diagnostics

### Feature Updates
- Heartbeat triggers feature configuration check
- JAR classes enabled/disabled based on current settings
- No restart required for feature changes
- Immediate effect on data collection
