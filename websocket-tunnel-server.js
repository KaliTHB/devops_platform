// websocket-tunnel-server.js
const WebSocket = require('ws');
const { Client } = require('ssh2');
const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

// Database connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://user:password@localhost:5432/devops_platform'
});

class TunnelManager {
  constructor() {
    this.activeTunnels = new Map(); // agentId -> tunnel info
    this.activeSessions = new Map(); // sessionId -> session info
  }

  // Check agent status from database
  async getAgentStatus(agentId) {
    try {
      const query = `
        SELECT h.*, a.agent_name, a.ssh_host, a.ssh_port, a.ssh_username 
        FROM heartbeats h
        JOIN agents a ON h.agent_uuid = a.agent_id
        WHERE h.agent_uuid = $1
        ORDER BY h.created_at DESC
        LIMIT 1
      `;
      
      const result = await pool.query(query, [agentId]);
      
      if (result.rows.length === 0) {
        return { status: 'offline', lastSeen: null, agent: null };
      }

      const heartbeat = result.rows[0];
      const now = new Date();
      const lastSeen = new Date(heartbeat.last_seen);
      const minutesSinceLastSeen = (now.getTime() - lastSeen.getTime()) / (1000 * 60);

      let status;
      if (minutesSinceLastSeen < 2) {
        status = 'online';
      } else if (minutesSinceLastSeen < 10) {
        status = 'warning';
      } else {
        status = 'offline';
      }

      return {
        status,
        lastSeen,
        agent: {
          id: agentId,
          name: heartbeat.agent_name,
          sshHost: heartbeat.ssh_host,
          sshPort: heartbeat.ssh_port,
          sshUsername: heartbeat.ssh_username,
          tunnelStatus: heartbeat.tunnel_status
        }
      };
    } catch (error) {
      console.error('Error getting agent status:', error);
      return { status: 'error', lastSeen: null, agent: null };
    }
  }

  // Get tunnel connection info for an agent
  getTunnelInfo(agentId) {
    return this.activeTunnels.get(agentId);
  }

  // Register a reverse tunnel connection
  registerTunnel(agentId, tunnelInfo) {
    this.activeTunnels.set(agentId, {
      ...tunnelInfo,
      connectedAt: new Date(),
      lastActivity: new Date()
    });
    console.log(`Tunnel registered for agent ${agentId}: ${tunnelInfo.localHost}:${tunnelInfo.localPort}`);
  }

  // Remove tunnel registration
  unregisterTunnel(agentId) {
    const removed = this.activeTunnels.delete(agentId);
    if (removed) {
      console.log(`Tunnel unregistered for agent ${agentId}`);
    }
    return removed;
  }
}

class TerminalSession {
  constructor(ws, agentId, tunnelManager) {
    this.ws = ws;
    this.agentId = agentId;
    this.tunnelManager = tunnelManager;
    this.sshClient = null;
    this.sshStream = null;
    this.isActive = false;
    this.sessionId = `${agentId}-${Date.now()}`;
    this.agentStatus = null;
  }

  async start() {
    if (this.isActive) return;

    try {
      // Check agent status first
      this.agentStatus = await this.tunnelManager.getAgentStatus(this.agentId);
      
      if (this.agentStatus.status === 'offline') {
        this.sendMessage('session_error', {
          error: `Agent is offline. Last seen: ${this.agentStatus.lastSeen ? 
            new Date(this.agentStatus.lastSeen).toLocaleString() : 'Never'}`,
          agentStatus: 'offline'
        });
        return;
      }

      if (this.agentStatus.status === 'error') {
        this.sendMessage('session_error', {
          error: 'Failed to check agent status',
          agentStatus: 'error'
        });
        return;
      }

      // Check if we have tunnel information
      const tunnelInfo = this.tunnelManager.getTunnelInfo(this.agentId);
      
      if (!tunnelInfo && this.agentStatus.agent) {
        // Try to establish new SSH connection through reverse tunnel
        await this.establishSSHConnection();
      } else if (tunnelInfo) {
        // Use existing tunnel
        await this.connectThroughTunnel(tunnelInfo);
      } else {
        this.sendMessage('session_error', {
          error: 'No tunnel information available for agent',
          agentStatus: this.agentStatus.status
        });
        return;
      }

    } catch (error) {
      console.error(`Failed to start terminal session for agent ${this.agentId}:`, error);
      this.sendMessage('session_error', {
        error: `Failed to start terminal session: ${error.message}`,
        agentStatus: 'error'
      });
    }
  }

  async establishSSHConnection() {
    return new Promise((resolve, reject) => {
      this.sshClient = new Client();
      
      const agent = this.agentStatus.agent;
      const sshConfig = {
        host: agent.sshHost || 'localhost',
        port: agent.sshPort || 22,
        username: agent.sshUsername || 'devops',
        // Try different authentication methods
        tryKeyboard: true,
        // Add private key path if available
        privateKey: this.getPrivateKey()
      };

      this.sshClient.on('ready', () => {
        console.log(`SSH connection established for agent ${this.agentId}`);
        
        // Request a shell
        this.sshClient.shell({ term: 'xterm-color' }, (err, stream) => {
          if (err) {
            console.error('Failed to start shell:', err);
            reject(err);
            return;
          }

          this.sshStream = stream;
          this.isActive = true;
          
          // Register tunnel info
          this.tunnelManager.registerTunnel(this.agentId, {
            type: 'ssh',
            localHost: sshConfig.host,
            localPort: sshConfig.port,
            username: sshConfig.username
          });

          this.setupStreamHandlers();
          
          this.sendMessage('session_started', {
            agentId: this.agentId,
            agentName: agent.name,
            sshHost: sshConfig.host,
            sshPort: sshConfig.port
          });

          resolve();
        });
      });

      this.sshClient.on('error', (err) => {
        console.error(`SSH connection error for agent ${this.agentId}:`, err);
        reject(err);
      });

      this.sshClient.on('close', () => {
        console.log(`SSH connection closed for agent ${this.agentId}`);
        this.cleanup();
      });

      // Connect to the SSH server
      this.sshClient.connect(sshConfig);
    });
  }

  async connectThroughTunnel(tunnelInfo) {
    // Use existing tunnel connection
    console.log(`Connecting through existing tunnel for agent ${this.agentId}`);
    
    return new Promise((resolve, reject) => {
      this.sshClient = new Client();
      
      this.sshClient.on('ready', () => {
        this.sshClient.shell({ term: 'xterm-color' }, (err, stream) => {
          if (err) {
            reject(err);
            return;
          }

          this.sshStream = stream;
          this.isActive = true;
          this.setupStreamHandlers();
          
          this.sendMessage('session_started', {
            agentId: this.agentId,
            agentName: this.agentStatus.agent.name,
            tunnelType: tunnelInfo.type
          });

          resolve();
        });
      });

      this.sshClient.on('error', reject);
      this.sshClient.on('close', () => this.cleanup());

      // Connect using tunnel info
      this.sshClient.connect({
        host: tunnelInfo.localHost,
        port: tunnelInfo.localPort,
        username: tunnelInfo.username,
        privateKey: this.getPrivateKey()
      });
    });
  }

  setupStreamHandlers() {
    if (!this.sshStream) return;

    this.sshStream.on('data', (data) => {
      this.sendMessage('terminal_output', {
        output: data.toString()
      });
    });

    this.sshStream.stderr.on('data', (data) => {
      this.sendMessage('terminal_error', {
        error: data.toString()
      });
    });

    this.sshStream.on('close', () => {
      this.isActive = false;
      this.sendMessage('session_ended', {
        reason: 'Stream closed'
      });
    });
  }

  executeCommand(command) {
    if (!this.isActive || !this.sshStream) {
      this.sendMessage('terminal_error', {
        error: 'No active terminal session'
      });
      return;
    }

    try {
      this.sshStream.write(command + '\r\n');
    } catch (error) {
      this.sendMessage('terminal_error', {
        error: `Failed to execute command: ${error.message}`
      });
    }
  }

  end() {
    this.cleanup();
  }

  cleanup() {
    if (this.sshStream) {
      this.sshStream.destroy();
      this.sshStream = null;
    }
    
    if (this.sshClient) {
      this.sshClient.destroy();
      this.sshClient = null;
    }
    
    this.isActive = false;
    this.tunnelManager.unregisterTunnel(this.agentId);
  }

  sendMessage(type, data) {
    if (this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({
        type,
        data,
        timestamp: new Date().toISOString(),
        sessionId: this.sessionId,
        agentId: this.agentId
      }));
    }
  }

  getPrivateKey() {
    try {
      const keyPath = process.env.SSH_PRIVATE_KEY_PATH || '/opt/thbdevops/id_rsa';
      if (fs.existsSync(keyPath)) {
        return fs.readFileSync(keyPath, 'utf8');
      }
    } catch (error) {
      console.warn('Failed to read private key:', error.message);
    }
    return undefined;
  }
}

// Create WebSocket server
const wss = new WebSocket.Server({ port: 3001 });
const tunnelManager = new TunnelManager();

console.log('Enhanced WebSocket terminal server started on port 3001');
console.log('Features: Agent status checking, Reverse tunnel support, SSH connections');

wss.on('connection', (ws, req) => {
  const url = new URL(req.url, 'http://localhost:3001');
  const pathParts = url.pathname.split('/');
  
  // Handle terminal connections: /terminal/{agentId}
  if (pathParts[1] === 'terminal' && pathParts[2]) {
    const agentId = pathParts[2];
    const session = new TerminalSession(ws, agentId, tunnelManager);
    
    console.log(`New terminal connection for agent: ${agentId}`);
    
    ws.on('message', async (data) => {
      try {
        const message = JSON.parse(data.toString());
        
        switch (message.type) {
          case 'start_session':
            await session.start();
            break;
            
          case 'execute_command':
            session.executeCommand(message.data.command);
            break;
            
          case 'end_session':
            session.end();
            break;

          case 'check_agent_status':
            const status = await tunnelManager.getAgentStatus(agentId);
            session.sendMessage('agent_status', status);
            break;
            
          default:
            console.log('Unknown message type:', message.type);
        }
      } catch (error) {
        console.error('Error processing terminal message:', error);
        session.sendMessage('session_error', {
          error: 'Failed to process command'
        });
      }
    });
    
    ws.on('close', () => {
      console.log(`Terminal connection closed for agent: ${agentId}`);
      session.cleanup();
    });
    
    ws.on('error', (error) => {
      console.error(`WebSocket error for agent ${agentId}:`, error);
      session.cleanup();
    });

  // Handle tunnel registration: /tunnel/register
  } else if (pathParts[1] === 'tunnel' && pathParts[2] === 'register') {
    console.log('Tunnel registration connection established');
    
    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString());
        
        if (message.type === 'register_tunnel') {
          const { agentId, tunnelInfo } = message.data;
          tunnelManager.registerTunnel(agentId, tunnelInfo);
          
          ws.send(JSON.stringify({
            type: 'registration_success',
            data: { agentId },
            timestamp: new Date().toISOString()
          }));
        }
      } catch (error) {
        console.error('Error processing tunnel registration:', error);
      }
    });

  // Handle general WebSocket connections
  } else {
    console.log('General WebSocket connection established');
    
    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString());
        console.log('Received general message:', message.type);
        
        // Echo back for testing
        ws.send(JSON.stringify({
          type: 'echo',
          data: message.data,
          timestamp: new Date().toISOString()
        }));
      } catch (error) {
        console.error('Error processing general message:', error);
      }
    });
  }
});

// Cleanup inactive tunnels every 5 minutes
setInterval(() => {
  const now = new Date();
  const timeoutMs = 5 * 60 * 1000; // 5 minutes
  
  tunnelManager.activeTunnels.forEach((tunnel, agentId) => {
    if (now.getTime() - tunnel.lastActivity.getTime() > timeoutMs) {
      console.log(`Cleaning up inactive tunnel for agent ${agentId}`);
      tunnelManager.unregisterTunnel(agentId);
    }
  });
}, 5 * 60 * 1000);

// Handle graceful shutdown
process.on('SIGTERM', async () => {
  console.log('Shutting down WebSocket server...');
  
  // Close all active tunnels
  tunnelManager.activeTunnels.clear();
  
  // Close database pool
  await pool.end();
  
  wss.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('Shutting down WebSocket server...');
  
  // Close all active tunnels
  tunnelManager.activeTunnels.clear();
  
  // Close database pool
  await pool.end();
  
  wss.close();
  process.exit(0);
});

module.exports = { TunnelManager, TerminalSession };