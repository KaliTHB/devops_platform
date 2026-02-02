# Interactive Terminal with Reverse Tunnel Setup Guide

## Overview
This guide will help you set up the Interactive Terminal feature that works with reverse SSH tunnels from remote agents. The system allows you to access terminal sessions on remote agents even when they're behind firewalls or NAT, as long as they have outbound internet access.

## Architecture
```
Remote Agent (Behind Firewall) --> SSH Reverse Tunnel --> Public Server --> WebSocket Terminal --> User Browser
```

## Prerequisites

### Server Requirements
- Node.js 18+ with npm
- PostgreSQL 14+
- SSH server running on port 22 (or configured port)
- Outbound HTTPS/WebSocket access for browser clients

### Agent Requirements  
- Java 8+ runtime
- Outbound SSH access (port 22 or configured)
- Network connectivity to your public server

## Step 1: Install Dependencies

```bash
# Install required Node.js packages
npm install ws ssh2 pg concurrently @types/ssh2 @types/pg
```

## Step 2: Database Setup

Run the database schema updates:

```bash
# Apply schema updates (use the SQL from database_ssh_schema artifact)
psql "$DATABASE_URL" -f database_ssh_schema.sql
```

## Step 3: SSH Key Generation

### Generate SSH Key Pair for Agent Authentication

```bash
# Create directory for SSH keys
sudo mkdir -p /opt/thbdevops
sudo chmod 750 /opt/thbdevops

# Generate SSH key pair
sudo ssh-keygen -t rsa -b 4096 -f /opt/thbdevops/id_rsa -N ""
sudo chmod 600 /opt/thbdevops/id_rsa
sudo chmod 644 /opt/thbdevops/id_rsa.pub

# Add public key to authorized_keys for the devops user
sudo useradd -m -s /bin/bash devops
sudo mkdir -p /home/devops/.ssh
sudo cp /opt/thbdevops/id_rsa.pub /home/devops/.ssh/authorized_keys
sudo chmod 700 /home/devops/.ssh
sudo chmod 600 /home/devops/.ssh/authorized_keys
sudo chown -R devops:devops /home/devops/.ssh
```

### Configure SSH Server (if needed)

Edit `/etc/ssh/sshd_config`:

```bash
# Allow reverse tunnels
GatewayPorts yes
AllowTcpForwarding yes

# Security settings
PubkeyAuthentication yes
PasswordAuthentication no
PermitRootLogin no

# Restart SSH service
sudo systemctl restart sshd
```

## Step 4: Environment Configuration

### Update your `.env.local` file:

```env
# WebSocket Configuration
NEXT_PUBLIC_WEBSOCKET_ENABLED=true
NEXT_PUBLIC_WEBSOCKET_URL=ws://localhost:3001/ws
NEXT_PUBLIC_ALLOW_DEV_WS=true

# Database Configuration
DATABASE_URL=postgresql://user:password@localhost:5432/devops_platform

# SSH Configuration
SSH_PRIVATE_KEY_PATH=/opt/thbdevops/id_rsa
SSH_PUBLIC_KEY_PATH=/opt/thbdevops/id_rsa.pub
SSH_DEFAULT_USERNAME=devops
SSH_DEFAULT_PORT=22

# Server Configuration (replace with your public server details)
SSH_HOST=your-public-server.com
SSH_PORT=22
SSH_USER=devops
```

## Step 5: Update WebSocket Hook

Fix the development environment restriction in `lib/websocket.ts`:

```typescript
// Replace the shouldConnect condition with:
const shouldConnect =
  websocketEnabled &&
  typeof window !== "undefined" &&
  websocketUrl &&
  (process.env.NODE_ENV !== "development" || process.env.NEXT_PUBLIC_ALLOW_DEV_WS === "true");
```

## Step 6: Start the Services

### Option A: Run everything together
```bash
npm run dev:full
```

### Option B: Run services separately

Terminal 1 (Next.js app):
```bash
npm run dev
```

Terminal 2 (WebSocket server):
```bash
npm run websocket
```

## Step 7: Agent Configuration

### Download and Configure Agent JAR

1. Navigate to Agents → Create Agent
2. Fill in agent details and features
3. Click "Create Agent & Generate JAR"
4. Download the generated `thbdevops-agent-{name}.jar`

### Deploy Agent on Remote Machine

```bash
# Copy JAR to remote machine
scp thbdevops-agent-{name}.jar user@remote-machine:/opt/

# On remote machine, run the agent
java -jar /opt/thbdevops-agent-{name}.jar \
  -Dssh.host=your-public-server.com \
  -Dssh.port=22 \
  -Dssh.user=devops \
  -Dprivate.key.path=/path/to/private/key \
  -Dlocal.port=22 \
  -Dremote.port=8080

# Or run with systemd service (recommended for production)
```

### Create Systemd Service (Recommended)

Create `/etc/systemd/system/thbdevops-agent.service`:

```ini
[Unit]
Description=THB DevOps Agent
After=network.target

[Service]
Type=simple
User=thbdevops
WorkingDirectory=/opt/thbdevops
ExecStart=/usr/bin/java -jar thbdevops-agent.jar
Restart=always
RestartSec=10
Environment=JAVA_OPTS="-Xmx256m"

[Install]
WantedBy=multi-user.target
```

```bash
# Enable and start the service
sudo systemctl daemon-reload
sudo systemctl enable thbdevops-agent
sudo systemctl start thbdevops-agent
sudo systemctl status thbdevops-agent
```

## Step 8: Testing the Setup

### 1. Verify Agent Connection
- Check agent status in the web dashboard
- Agent should show as "Online" within 15 minutes

### 2. Test Terminal Access
- Navigate to Agents → {Agent Name} → Terminal
- Click "Start Session"
- If agent is online, terminal should connect
- If agent is offline, you'll see appropriate error message

### 3. Verify SSH Tunnel
```bash
# On server, check for active SSH connections
sudo ss -tulnp | grep :8080

# Check reverse tunnel in agent logs
sudo journalctl -u thbdevops-agent -f
```

## Troubleshooting

### Common Issues

#### 1. Agent Shows as Offline
- **Check heartbeat**: Agent should send heartbeat every 15 minutes
- **Verify connectivity**: Agent needs outbound access to server
- **Check logs**: Look at agent logs for connection errors

#### 2. Terminal Connection Fails
- **SSH key permissions**: Ensure private key has correct permissions (600)
- **SSH server config**: Verify GatewayPorts and tunneling are enabled
- **Firewall**: Check that SSH port (22) is open
- **User permissions**: Ensure devops user can be accessed

#### 3. WebSocket Connection Issues
- **Port conflicts**: Ensure port 3001 is available
- **Environment variables**: Verify WebSocket is enabled
- **Browser console**: Check for WebSocket connection errors

### Debug Commands

```bash
# Check WebSocket server logs
node websocket-tunnel-server.js

# Test SSH connection manually
ssh -i /opt/thbdevops/id_rsa devops@your-server.com

# Test reverse tunnel manually
ssh -i /opt/thbdevops/id_rsa -R 8080:localhost:22 devops@your-server.com

# Check active SSH connections
sudo ss -tulnp | grep ssh

# Monitor agent logs
tail -f /var/log/thbdevops-agent.log
```

### Log Locations
- **WebSocket Server**: Console output or PM2/systemd logs
- **Agent Logs**: `/var/log/thbdevops-agent.log` or systemd journal
- **SSH Logs**: `/var/log/auth.log` or `/var/log/secure`
- **Database Logs**: PostgreSQL logs for connection issues

## Security Considerations

### Production Deployment
1. **Use strong SSH keys**: 4096-bit RSA or ED25519 keys
2. **Limit SSH access**: Configure SSH to only allow specific users
3. **Network segmentation**: Use VPN or private networks when possible
4. **Regular key rotation**: Rotate SSH keys periodically
5. **Monitoring**: Monitor for unauthorized access attempts
6. **Firewall rules**: Limit access to only required ports

### SSH Hardening
```bash
# In /etc/ssh/sshd_config
Protocol 2
PermitRootLogin no
PasswordAuthentication no
PubkeyAuthentication yes
MaxAuthTries 3
ClientAliveInterval 300
ClientAliveCountMax 2
```

## Monitoring and Maintenance

### Regular Maintenance Tasks
1. **Clean up old tunnel connections**: Automatic via database functions
2. **Monitor agent heartbeats**: Set up alerts for offline agents
3. **SSH key rotation**: Regular key updates for security
4. **Log rotation**: Manage log file sizes
5. **Database maintenance**: Regular cleanup of old session data

### Health Checks
```bash
# Check agent status
curl -s http://localhost:3000/api/agents/{agent-id}/status

# Check WebSocket server
curl -s http://localhost:3001/health

# Check database connectivity
psql "$DATABASE_URL" -c "SELECT COUNT(*) FROM agents;"
```

This setup provides a robust, secure terminal access system that works through reverse SSH tunnels, allowing you to manage remote agents regardless of their network configuration.