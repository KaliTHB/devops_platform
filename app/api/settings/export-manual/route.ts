import { type NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  try {
    console.log("[v0] User manual PDF export requested")

    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>DevOps Platform User Manual</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
        }
        h1 {
            color: #2563eb;
            border-bottom: 3px solid #2563eb;
            padding-bottom: 10px;
        }
        h2 {
            color: #1e40af;
            margin-top: 30px;
            margin-bottom: 15px;
        }
        h3 {
            color: #1e3a8a;
            margin-top: 25px;
            margin-bottom: 10px;
        }
        .toc {
            background: #f8fafc;
            padding: 20px;
            border-radius: 8px;
            margin: 20px 0;
        }
        .toc ol {
            margin: 0;
            padding-left: 20px;
        }
        .step-list {
            background: #f1f5f9;
            padding: 15px;
            border-radius: 6px;
            margin: 10px 0;
        }
        .step-list ol {
            margin: 0;
            padding-left: 20px;
        }
        .warning {
            background: #fef3c7;
            border-left: 4px solid #f59e0b;
            padding: 15px;
            margin: 15px 0;
        }
        .info {
            background: #dbeafe;
            border-left: 4px solid #3b82f6;
            padding: 15px;
            margin: 15px 0;
        }
        .footer {
            margin-top: 50px;
            padding-top: 20px;
            border-top: 1px solid #e5e7eb;
            font-size: 0.9em;
            color: #6b7280;
        }
        @media print {
            body { margin: 0; padding: 15px; }
            h1, h2 { page-break-after: avoid; }
            .step-list, .warning, .info { page-break-inside: avoid; }
        }
    </style>
</head>
<body>
    <h1>DevOps Platform User Manual</h1>
    
    <div class="toc">
        <h2>Table of Contents</h2>
        <ol>
            <li>Getting Started</li>
            <li>Dashboard Overview</li>
            <li>Agent Management</li>
            <li>Job Scheduling</li>
            <li>Request Management</li>
            <li>Security & Settings</li>
            <li>Notifications</li>
            <li>Troubleshooting</li>
        </ol>
    </div>

    <h2>1. Getting Started</h2>
    
    <h3>Initial Setup</h3>
    <div class="step-list">
        <ol>
            <li>Access the platform at your designated URL</li>
            <li>Complete the initial bootstrap setup process</li>
            <li>Create your admin account with secure credentials</li>
            <li>Configure basic system settings and preferences</li>
            <li>Set up notification channels and retention policies</li>
        </ol>
    </div>

    <div class="warning">
        <strong>Important:</strong> This platform is currently in development mode. Do not use in production environments without proper testing and security review.
    </div>

    <h3>Login Process</h3>
    <div class="step-list">
        <ol>
            <li>Navigate to the login page</li>
            <li>Enter your username and password</li>
            <li>Click "Sign In" to access the dashboard</li>
            <li>If authentication fails, check credentials and try again</li>
        </ol>
    </div>

    <h2>2. Dashboard Overview</h2>
    
    <p>The dashboard provides a comprehensive view of your DevOps platform with real-time monitoring capabilities:</p>
    
    <ul>
        <li><strong>System Statistics:</strong> View total agents, active jobs, and pending requests</li>
        <li><strong>Recent Activity:</strong> Monitor latest system events and audit logs</li>
        <li><strong>Agent Status Grid:</strong> Check health and connectivity of all registered agents</li>
        <li><strong>Quick Actions:</strong> Access frequently used features and shortcuts</li>
        <li><strong>Performance Metrics:</strong> System health indicators and resource usage</li>
    </ul>

    <h2>3. Agent Management</h2>
    
    <h3>Creating Agents</h3>
    <div class="step-list">
        <ol>
            <li>Navigate to <strong>Agents → Create Agent</strong></li>
            <li>Fill in agent details (name, hostname, client assignment)</li>
            <li>Select features to enable:
                <ul>
                    <li>Log Scraping (scrape_logs)</li>
                    <li>Metrics Collection (scrape_metrics)</li>
                    <li>Docker Log Monitoring (scrape_dockerlogs)</li>
                    <li>Docker Metrics (scrape_dockermetrics)</li>
                </ul>
            </li>
            <li>Click "Create Agent" to generate configuration</li>
            <li>Download the generated JAR file</li>
            <li>Deploy to target system using provided installation commands</li>
        </ol>
    </div>

    <h3>Managing Agents</h3>
    <ul>
        <li><strong>Status Monitoring:</strong> View real-time agent status and last heartbeat</li>
        <li><strong>Configuration Updates:</strong> Modify agent features and settings</li>
        <li><strong>Performance Metrics:</strong> Monitor CPU, memory, and network usage</li>
        <li><strong>Log Access:</strong> View agent logs and troubleshooting information</li>
        <li><strong>Heartbeat Monitoring:</strong> Track agent connectivity (15-minute intervals)</li>
    </ul>

    <div class="info">
        <strong>Note:</strong> Agents automatically update their configuration on the next heartbeat cycle. No manual restart required for most configuration changes.
    </div>

    <h2>4. Job Scheduling</h2>
    
    <h3>Creating Jobs</h3>
    <div class="step-list">
        <ol>
            <li>Go to <strong>Jobs → Create Job</strong></li>
            <li>Define job parameters:
                <ul>
                    <li>Job name and description</li>
                    <li>Job type (backup, maintenance, deployment, etc.)</li>
                    <li>Target agent selection</li>
                    <li>Script or command to execute</li>
                </ul>
            </li>
            <li>Set schedule using cron expressions (e.g., "0 2 * * *" for daily at 2 AM)</li>
            <li>Configure timeout and retry settings</li>
            <li>Set up notification channels for success/failure alerts</li>
            <li>Save and activate the job</li>
        </ol>
    </div>

    <h3>Job Management</h3>
    <ul>
        <li><strong>Execution Monitoring:</strong> Track job status and progress in real-time</li>
        <li><strong>History & Logs:</strong> View detailed execution history and output logs</li>
        <li><strong>Schedule Modification:</strong> Update cron schedules and job parameters</li>
        <li><strong>Error Handling:</strong> Automatic retry logic and failure notifications</li>
        <li><strong>Performance Analytics:</strong> Execution time trends and resource usage</li>
    </ul>

    <h2>5. Request Management</h2>
    
    <h3>Creating Requests</h3>
    <div class="step-list">
        <ol>
            <li>Navigate to <strong>Requests → Create Request</strong></li>
            <li>Fill in request details:
                <ul>
                    <li>Title and comprehensive description</li>
                    <li>Request type (change, installation, maintenance, etc.)</li>
                    <li>Priority level (low, medium, high, critical)</li>
                    <li>Business justification and impact assessment</li>
                </ul>
            </li>
            <li>Set due date and estimated completion time</li>
            <li>Assign to appropriate user or team</li>
            <li>Add relevant tags and attachments</li>
            <li>Submit for approval workflow</li>
        </ol>
    </div>

    <h3>Request Workflow</h3>
    <ul>
        <li><strong>Status Tracking:</strong> Monitor request progress through approval stages</li>
        <li><strong>Collaboration:</strong> Add comments, updates, and status changes</li>
        <li><strong>Approval Process:</strong> Multi-stage approval with conditions and requirements</li>
        <li><strong>Notifications:</strong> Automatic alerts for status changes and assignments</li>
        <li><strong>Audit Trail:</strong> Complete history of all request activities</li>
    </ul>

    <h2>6. Security & Settings</h2>
    
    <h3>Security Features</h3>
    <ul>
        <li><strong>Authentication:</strong> Secure login with session management</li>
        <li><strong>Authorization:</strong> Role-based access control (ADMIN, USER)</li>
        <li><strong>Audit Logging:</strong> Comprehensive activity tracking with log types</li>
        <li><strong>Data Encryption:</strong> Sensitive configuration data encryption</li>
        <li><strong>Security Monitoring:</strong> Failed login detection and alerting</li>
    </ul>

    <h3>System Settings</h3>
    <div class="step-list">
        <ol>
            <li><strong>Retention Policies:</strong> Configure data lifecycle management
                <ul>
                    <li>7D (7 days) - Short-term data</li>
                    <li>15D (15 days) - Medium-term data</li>
                    <li>1M (1 month) - Standard retention</li>
                    <li>3M (3 months) - Long-term retention</li>
                </ul>
            </li>
            <li><strong>Notification Channels:</strong> Set up email, Slack, and webhook integrations</li>
            <li><strong>System Preferences:</strong> Timezone, date formats, and UI settings</li>
            <li><strong>Maintenance Mode:</strong> System-wide maintenance controls</li>
        </ol>
    </div>

    <h2>7. Notifications</h2>
    
    <h3>Notification Types</h3>
    <ul>
        <li><strong>Request Lifecycle:</strong> Assignment, progress, completion notifications</li>
        <li><strong>Job Events:</strong> Execution start, success, failure alerts</li>
        <li><strong>Agent Status:</strong> Connectivity and health notifications</li>
        <li><strong>Security Alerts:</strong> Authentication failures and security events</li>
        <li><strong>System Announcements:</strong> Maintenance and platform updates</li>
    </ul>

    <h3>Managing Notifications</h3>
    <div class="step-list">
        <ol>
            <li>Access notification bell in the top navigation</li>
            <li>View unread notification count and recent alerts</li>
            <li>Mark individual notifications as read</li>
            <li>Use "Mark All as Read" for bulk operations</li>
            <li>Configure notification preferences in user settings</li>
        </ol>
    </div>

    <h2>8. Troubleshooting</h2>
    
    <h3>Common Issues</h3>
    
    <h4>Agent Connection Problems</h4>
    <ul>
        <li>Verify network connectivity between agent and server</li>
        <li>Check firewall rules and port accessibility</li>
        <li>Validate agent configuration and server URL</li>
        <li>Review agent logs for connection errors</li>
    </ul>

    <h4>Job Execution Failures</h4>
    <ul>
        <li>Check agent system resources (CPU, memory, disk space)</li>
        <li>Verify script permissions and dependencies</li>
        <li>Review job logs for specific error messages</li>
        <li>Validate cron schedule syntax and timing</li>
    </ul>

    <h4>Authentication Issues</h4>
    <ul>
        <li>Verify username and password accuracy</li>
        <li>Check for account lockouts due to failed attempts</li>
        <li>Ensure session hasn't expired</li>
        <li>Clear browser cache and cookies if needed</li>
    </ul>

    <h4>Performance Concerns</h4>
    <ul>
        <li>Monitor database performance and connection pooling</li>
        <li>Check system resource usage on server</li>
        <li>Review retention policies and data cleanup</li>
        <li>Optimize query performance with proper indexing</li>
    </ul>

    <h3>Getting Help</h3>
    <ul>
        <li><strong>System Logs:</strong> Check audit logs in Security section</li>
        <li><strong>Debug Information:</strong> Enable debug logging for detailed troubleshooting</li>
        <li><strong>Database Health:</strong> Monitor connection status and query performance</li>
        <li><strong>Support:</strong> Contact system administrator with specific error details</li>
    </ul>

    <div class="info">
        <strong>Development Notice:</strong> This platform is currently in development. Features may change, and some functionality may be incomplete. Regular backups and testing are recommended.
    </div>

    <div class="footer">
        <p><strong>Generated on:</strong> ${new Date().toLocaleString()}</p>
        <p><strong>Platform Version:</strong> 1.0.0-dev</p>
        <p><strong>Document Version:</strong> 1.0</p>
        <p><strong>Last Updated:</strong> ${new Date().toISOString().split("T")[0]}</p>
    </div>
</body>
</html>`

    console.log("[v0] Generating PDF user manual response")

    return new NextResponse(htmlContent, {
      status: 200,
      headers: {
        "Content-Type": "text/html",
        "Content-Disposition": 'inline; filename="DevOps-Platform-User-Manual.html"',
        "Cache-Control": "no-cache",
      },
    })
  } catch (error) {
    console.error("[v0] Error exporting user manual:", error)
    return NextResponse.json({ success: false, error: "Failed to export user manual" }, { status: 500 })
  }
}
