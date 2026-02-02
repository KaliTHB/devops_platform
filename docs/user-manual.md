# DevOps Platform User Manual

## Table of Contents

1. [Getting Started](#getting-started)
2. [Initial Setup](#initial-setup)
3. [Login and Authentication](#login-and-authentication)
4. [Dashboard Overview](#dashboard-overview)
5. [Agent Management](#agent-management)
6. [Job Scheduling](#job-scheduling)
7. [Request Management](#request-management)
8. [Settings and Configuration](#settings-and-configuration)
9. [Security Center](#security-center)
10. [Troubleshooting](#troubleshooting)

---

## Getting Started

### System Requirements
- Modern web browser (Chrome, Firefox, Safari, Edge)
- Network access to the DevOps Platform server
- Valid user credentials

### Accessing the Platform
1. Open your web browser
2. Navigate to your DevOps Platform URL
3. You will be redirected to the login page if not authenticated

![Homepage](img/homepage-screenshot.png)

---

## Initial Setup

### First-Time Setup Process

When accessing the platform for the first time, you'll be guided through the setup process:

![Setup Page](img/setup-page-screenshot.png)

#### Step 1: Environment Check
The system validates required environment variables:
- POSTGRES_HOST
- POSTGRES_USER  
- POSTGRES_PASSWORD
- POSTGRES_DATABASE

#### Step 2: Database Bootstrap
- Initializes database tables and functions
- Sets up security configurations
- Creates system defaults

#### Step 3: Admin Account Creation
- Generates secure encrypted admin credentials
- Creates default admin user: `admin@devops.com`
- Provides secure password for first login

### Exporting Setup Credentials
After setup completion:
1. Click **"Export Credentials"** button
2. Save the JSON file securely
3. Change the default password after first login

---

## Login and Authentication

### Standard Login Process

![Login Page](img/login-page-screenshot.png)

#### Username/Password Login
1. Enter your username in the **Username** field
2. Enter your password in the **Password** field
3. Click **"Sign In"** button

#### Microsoft AD Login
1. Enter your domain credentials
2. Click **"Login with Microsoft AD"** button
3. System will authenticate against Active Directory

### Security Features
- Password encryption using PBKDF2 with salt
- Session management and timeout
- Secure authentication tokens

---

## Dashboard Overview

The dashboard provides a comprehensive view of your infrastructure:

![Dashboard](img/dashboard-screenshot.png)

### Key Components

#### 1. Statistics Cards
- **Total Agents**: Number of registered agents
- **Active Agents**: Currently online agents
- **Total Jobs**: All scheduled jobs
- **Running Jobs**: Currently executing jobs
- **Total Requests**: All system requests
- **Pending Requests**: Awaiting approval

#### 2. Agent Status Grid
- Visual representation of all agents
- Color-coded status indicators:
  - 🟢 Green: Online and healthy
  - 🟡 Yellow: Warning or degraded
  - 🔴 Red: Offline or error
  - ⚪ Gray: Unknown status

#### 3. Recent Jobs List
- Latest job executions
- Status and duration information
- Quick access to job details

#### 4. Activity Feed
- Real-time system activities
- Audit log entries
- User actions and system events

---

## Agent Management

### Viewing Agents

![Agents List](img/agents-list-screenshot.png)

#### Agents List Page
1. Navigate to **Agents** from the sidebar
2. View all registered agents with:
   - Agent name and hostname
   - Status and last seen time
   - System information (OS, CPU, Memory)
   - Enabled features

#### Filtering Agents
Use the filter bar to:
- Filter by status (Active, Inactive, Error)
- Search by name or hostname
- Filter by client/environment

### Creating a New Agent

![Create Agent](img/create-agent-screenshot.png)

#### Step-by-Step Process
1. Click **"Add Agent"** button
2. Fill in the agent form:
   - **Agent Name**: Unique identifier
   - **Hostname**: Server hostname or IP
   - **Client**: Environment (production, staging, etc.)
   - **Description**: Optional description
3. Configure features:
   - **Scrape Logs**: Enable log collection
   - **Scrape Metrics**: Enable metrics collection
   - **Docker Logs**: Enable Docker log collection
   - **Docker Metrics**: Enable Docker metrics collection
4. Click **"Create Agent"**

#### JAR File Generation
After creation:
1. System generates custom JAR file
2. Download link provided
3. Installation instructions displayed
4. Deploy JAR to target server

### Viewing Agent Details

![Agent Details](img/agent-details-screenshot.png)

#### Agent Information Panel
- Basic information (name, hostname, IP)
- System specifications (OS, CPU, Memory, Disk)
- Status and uptime information
- Feature configuration

#### Agent Metrics
- Real-time performance graphs
- CPU, Memory, and Disk usage
- Network statistics
- Historical data trends

#### Agent Jobs
- Jobs assigned to this agent
- Execution history
- Performance metrics

### Updating Agent Configuration

#### Modifying Agent Settings
1. Navigate to agent details page
2. Click **"Edit"** button
3. Update configuration:
   - Change agent name or description
   - Enable/disable features
   - Modify client assignment
4. Click **"Save Changes"**

#### Feature Management
- Toggle features on/off
- Changes take effect on next heartbeat
- No agent restart required

### Deleting an Agent

#### Removal Process
1. Navigate to agent details page
2. Click **"Delete Agent"** button
3. Confirm deletion in modal dialog
4. Agent is removed from system
5. Historical data is retained per retention policy

---

## Job Scheduling

### Viewing Jobs

![Jobs List](img/jobs-list-screenshot.png)

#### Jobs Overview
- All scheduled and completed jobs
- Status indicators and execution times
- Agent assignments and priorities
- Quick action buttons

#### Job Filtering
- Filter by status (Active, Completed, Failed)
- Filter by agent
- Search by job name
- Filter by job type

### Creating a New Job

![Create Job](img/create-job-screenshot.png)

#### Job Configuration Form
1. Click **"Create Job"** button
2. Fill in basic information:
   - **Job Name**: Descriptive name
   - **Description**: Purpose and details
   - **Job Type**: Category (backup, maintenance, etc.)
3. Configure execution:
   - **Target Agent**: Select agent to run job
   - **Command/Script**: Command to execute
   - **Working Directory**: Execution directory
4. Set scheduling:
   - **Schedule Type**: One-time or recurring
   - **Cron Expression**: For recurring jobs
   - **Timezone**: Execution timezone
5. Configure options:
   - **Timeout**: Maximum execution time
   - **Retry Count**: Number of retry attempts
   - **Priority**: Job priority level

#### Advanced Settings
- **Environment Variables**: Custom variables
- **Notifications**: Success/failure alerts
- **Dependencies**: Job dependencies
- **Conditions**: Execution conditions

### Viewing Job Details

![Job Details](img/job-details-screenshot.png)

#### Job Information Panel
- Basic job configuration
- Schedule and timing information
- Agent assignment and status
- Last execution results

#### Execution History
- Historical job runs
- Success/failure rates
- Execution times and performance
- Error logs and output

#### Job Logs
- Real-time execution logs
- Output and error streams
- Downloadable log files
- Log filtering and search

### Editing Jobs

#### Updating Job Configuration
1. Navigate to job details page
2. Click **"Edit Job"** button
3. Modify configuration as needed
4. Click **"Save Changes"**

#### Schedule Modifications
- Update cron expressions
- Change timezone settings
- Enable/disable scheduling
- Modify retry and timeout settings

### Managing Job Execution

#### Manual Execution
1. Select job from list
2. Click **"Run Now"** button
3. Confirm execution
4. Monitor progress in real-time

#### Bulk Operations
- Select multiple jobs using checkboxes
- Use **"Run Selected"** for batch execution
- Export job configurations
- Bulk enable/disable operations

### Deleting Jobs

#### Job Removal
1. Navigate to job details page
2. Click **"Delete Job"** button
3. Confirm deletion
4. Job and execution history removed

---

## Request Management

### Viewing Requests

![Requests List](img/requests-list-screenshot.png)

#### Request Overview
- All system requests and tickets
- Status and priority indicators
- Assignee and requester information
- Due dates and creation times

#### Request Filtering
- Filter by status (Pending, Approved, Rejected, Completed)
- Filter by priority (Low, Medium, High, Critical)
- Filter by category/type
- Search by title or description
- Filter by assignee

### Creating a New Request

![Create Request](img/create-request-screenshot.png)

#### Request Form
1. Click **"New Request"** button
2. Fill in request details:
   - **Title**: Clear, descriptive title
   - **Description**: Detailed request description
   - **Category**: Request type (deployment, infrastructure, etc.)
   - **Priority**: Urgency level
3. Set assignment:
   - **Assignee**: Person responsible
   - **Due Date**: Target completion date
4. Add additional information:
   - **Tags**: Categorization tags
   - **Attachments**: Supporting files
   - **Business Justification**: Why this request is needed

#### Request Categories
- **Deployment**: Application deployments
- **Infrastructure**: Server and network changes
- **Security**: Security-related requests
- **Access**: User access and permissions
- **Maintenance**: System maintenance tasks
- **General**: Other requests

### Managing Request Lifecycle

#### Request Status Flow
1. **Pending**: Awaiting review
2. **In Review**: Being evaluated
3. **Approved**: Approved for implementation
4. **In Progress**: Being worked on
5. **Completed**: Successfully finished
6. **Rejected**: Not approved

#### Updating Request Status
1. Navigate to request details
2. Click **"Update Status"** button
3. Select new status
4. Add comments/notes
5. Click **"Update"**

#### Request Approval Process
1. Review request details
2. Click **"Approve"** or **"Reject"**
3. Add approval comments
4. Set any conditions or requirements
5. Submit decision

### Request Notifications

#### Automatic Notifications
Users receive notifications for:
- Request assignment
- Status changes
- Approval/rejection
- Comments and updates
- Due date reminders

#### Notification Settings
- Configure notification preferences
- Enable/disable email notifications
- Set notification frequency
- Customize notification types

---

## Settings and Configuration

### System Settings

![Settings Page](img/settings-page-screenshot.png)

#### General Settings Tab
- **System Name**: Platform display name
- **Timezone**: Default system timezone
- **Date Format**: Date display format
- **Session Timeout**: User session duration
- **Maintenance Mode**: Enable/disable maintenance mode

#### Security Settings Tab
- **Password Policy**: Minimum requirements
- **Session Security**: Timeout and encryption
- **API Access**: API key management
- **Audit Logging**: Security event logging

#### Notification Settings Tab
- **Email Configuration**: SMTP settings
- **Slack Integration**: Webhook configuration
- **Webhook Endpoints**: Custom webhook URLs
- **Notification Templates**: Message templates

### Data Retention Settings

![Retention Settings](img/retention-settings-screenshot.png)

#### Retention Configuration
- **Common Retention Period**: Applies to all logging tables
- **Available Options**:
  - 7D (7 days)
  - 15D (15 days)
  - 1M (1 month)
  - 3M (3 months)

#### Automatic Cleanup
- **Scheduled Cleanup**: Daily at 2:00 AM
- **Manual Cleanup**: On-demand cleanup
- **Cleanup Statistics**: Records deleted and performance

#### Affected Tables
- **audit_logs**: Security and system events
- **scrape_logs**: Agent log collection
- **scrape_metrics**: Performance metrics

### User Management

#### User Accounts
- View all user accounts
- Create new users
- Modify user permissions
- Disable/enable accounts

#### Role Management
- **Admin**: Full system access
- **User**: Limited access to assigned resources
- **Viewer**: Read-only access

---

## Security Center

### Security Dashboard

![Security Dashboard](img/security-dashboard-screenshot.png)

#### Security Metrics
- **Login Attempts**: Successful and failed logins
- **Threat Detection**: Suspicious activities
- **Compliance Score**: Overall security rating
- **Security Alerts**: Active security issues

#### Real-time Monitoring
- Live security event feed
- Threat detection alerts
- Compliance violations
- System health indicators

### Audit Logs

![Audit Logs](img/audit-logs-screenshot.png)

#### Log Categories
- **Security**: Authentication and authorization events
- **Compliance**: Regulatory compliance events
- **Application**: Application-level events
- **Performance**: Performance-related events
- **System**: System-level events

#### Log Filtering
- Filter by log type
- Filter by severity (Info, Warning, Critical, Error)
- Filter by user or IP address
- Date range filtering
- Search by keywords

#### Log Export
- Export filtered logs to CSV/JSON
- Scheduled export reports
- Custom export formats
- Compliance reporting

### System Health Monitoring

#### Health Indicators
- **Database Performance**: Query times and connections
- **Agent Connectivity**: Agent status and heartbeats
- **System Resources**: CPU, memory, disk usage
- **Network Performance**: Latency and throughput

#### Alerting
- Configure health thresholds
- Set up alert notifications
- Escalation procedures
- Automated responses

---

## Troubleshooting

### Common Issues

#### Login Problems
**Issue**: Cannot log in with correct credentials
**Solutions**:
1. Verify username and password
2. Check if account is locked
3. Clear browser cache and cookies
4. Try different browser
5. Contact administrator

#### Agent Connection Issues
**Issue**: Agent shows as offline
**Solutions**:
1. Check agent service status
2. Verify network connectivity
3. Check firewall settings
4. Review agent logs
5. Restart agent service

#### Job Execution Failures
**Issue**: Jobs failing to execute
**Solutions**:
1. Check agent availability
2. Verify command syntax
3. Check file permissions
4. Review job logs
5. Validate script dependencies

### Getting Help

#### Support Resources
- **Documentation**: Complete user guides
- **FAQ**: Frequently asked questions
- **Video Tutorials**: Step-by-step guides
- **Community Forum**: User discussions

#### Contacting Support
- **Email**: support@devops-platform.com
- **Help Desk**: Submit support tickets
- **Emergency**: 24/7 critical issue support
- **Training**: User training sessions

### System Maintenance

#### Regular Maintenance Tasks
- **Database Cleanup**: Remove old logs and data
- **Security Updates**: Apply security patches
- **Performance Monitoring**: Monitor system performance
- **Backup Verification**: Verify backup integrity

#### Maintenance Windows
- **Scheduled Maintenance**: Planned downtime
- **Emergency Maintenance**: Unplanned fixes
- **Notification**: Advance notice to users
- **Status Updates**: Real-time status information

---

## Appendix

### Keyboard Shortcuts
- **Ctrl+/** : Open search
- **Ctrl+D** : Dashboard
- **Ctrl+A** : Agents
- **Ctrl+J** : Jobs
- **Ctrl+R** : Requests
- **Ctrl+S** : Settings

### API Reference
For developers and integrations, see the complete API documentation at `/docs/api-reference.md`

### Security Best Practices
- Change default passwords immediately
- Use strong, unique passwords
- Enable two-factor authentication when available
- Regularly review user access
- Monitor audit logs for suspicious activity
- Keep the platform updated

### Data Backup and Recovery
- **Automated Backups**: Daily database backups
- **Backup Retention**: 30-day retention policy
- **Recovery Procedures**: Step-by-step recovery guide
- **Disaster Recovery**: Business continuity planning

---

*This manual is for DevOps Platform v1.0. For the latest updates and features, please refer to the online documentation.*
