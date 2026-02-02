# Debug Dashboard Integration Guide

## 📂 File Structure Setup

### 1. Create Debug Dashboard Route

Create the debug dashboard page:

```bash
# Create debug page directory
mkdir -p app/debug
```

**app/debug/page.tsx**
```typescript
import { requireAuth } from "@/lib/auth-actions"
import { DebugDashboard } from "@/components/debug/debug-dashboard"

export default async function DebugPage() {
  await requireAuth() // Ensure only authenticated users can access
  
  return (
    <div className="container mx-auto py-6">
      <DebugDashboard />
    </div>
  )
}

export const metadata = {
  title: 'Debug Dashboard - DevOps Platform',
  description: 'Comprehensive debugging and monitoring dashboard',
}
```

### 2. Create Components Directory

```bash
# Create debug components directory
mkdir -p components/debug
```

**components/debug/debug-dashboard.tsx**
```typescript
// Copy the DebugDashboard component code from the debug_dashboard artifact
```

### 3. Add Navigation Link

**components/navigation/sidebar.tsx** (or your navigation component)
```typescript
// Add to your navigation items
const navigationItems = [
  // ... existing items
  {
    name: 'Debug Dashboard',
    href: '/debug',
    icon: Bug,
    permission: 'admin' // Restrict to admin users only
  }
]
```

### 4. Create Debug API Routes

**app/api/debug/heartbeat/route.ts**
```typescript
// Copy the server-side debugging code from server_side_debugger artifact
```

**app/api/debug/tunnel/route.ts**
```typescript
// Copy the tunnel debugging code from tunnel_websocket_debugger artifact
```

##  Environment Configuration

### Update .env.local

```env
# Debug Configuration
DEBUG_MODE=true
WS_DEBUG=true
WS_VERBOSE=true
ENABLE_DEBUG_DASHBOARD=true

# WebSocket Debug Connection
NEXT_PUBLIC_DEBUG_WS_URL=ws://localhost:3001/debug

# Performance Monitoring
ENABLE_PERFORMANCE_MONITORING=true
PERFORMANCE_METRICS_RETENTION_DAYS=7
```

## 🗄️ Database Setup

### Apply Debug Schema

```bash
# Apply the debug database schema
psql "$DATABASE_URL" -f debug_database_schema.sql
```

### Verify Tables Created

```sql
-- Check that debug tables exist
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name LIKE '%debug%' OR table_name LIKE '%diagnostic%' OR table_name LIKE '%performance%';
```

##  Enhanced WebSocket Server Setup

### Replace Current WebSocket Server

1. **Backup current server:**
```bash
cp websocket-tunnel-server.js websocket-tunnel-server-backup.js
```

2. **Replace with enhanced version:**
```bash
# Copy the enhanced WebSocket server code from websocket_flow_debugger artifact
# Save as websocket-tunnel-server.js
```

3. **Update package.json scripts:**
```json
{
  "scripts": {
    "websocket:debug": "WS_DEBUG=true WS_VERBOSE=true node websocket-tunnel-server.js",
    "dev:debug": "concurrently \"npm run dev\" \"npm run websocket:debug\"",
  }
}
```

##  Security Considerations

### Access Control

**middleware.ts** (if using middleware for protection)
```typescript
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  // Protect debug routes
  if (pathname.startsWith('/debug') || pathname.startsWith('/api/debug')) {
    // Check if user has admin permissions
    const user = getUserFromRequest(request);
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.redirect(new URL('/unauthorized', request.url));
    }
  }
  
  return NextResponse.next();
}
```

### Rate Limiting for Debug APIs

```typescript
// app/api/debug/[...route]/route.ts
import { rateLimit } from '@/lib/rate-limit';

const limiter = rateLimit({
  interval: 60 * 1000, // 1 minute
  uniqueTokenPerInterval: 500,
});

export async function GET(request: NextRequest) {
  try {
    await limiter.check(request, 10, 'DEBUG_API'); // 10 requests per minute
    // ... debug logic
  } catch {
    return new Response('Too Many Requests', { status: 429 });
  }
}
```

## 📊 Monitoring Integration

### Health Check Endpoint

**app/api/health/route.ts**
```typescript
import { NextResponse } from 'next/server';
import { query } from '@/lib/postgres';

export async function GET() {
  const healthData = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {},
  };

  try {
    // Database health
    const dbResult = await query('SELECT NOW()');
    healthData.services.database = {
      status: 'healthy',
      response_time: Date.now() - startTime
    };

    // WebSocket health
    const wsHealth = await fetch('http://localhost:3001/health').then(r => r.ok);
    healthData.services.websocket = {
      status: wsHealth ? 'healthy' : 'unhealthy'
    };

    // Agent health
    const agentStats = await query(`
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN EXTRACT(EPOCH FROM (NOW() - h.last_seen)) < 900 THEN 1 END) as online
      FROM agents a 
      LEFT JOIN (SELECT DISTINCT ON (agent_uuid) agent_uuid, last_seen FROM heartbeats ORDER BY agent_uuid, created_at DESC) h ON a.agent_id = h.agent_uuid
    `);
    
    healthData.services.agents = {
      total: agentStats.rows[0].total,
      online: agentStats.rows[0].online
    };

  } catch (error) {
    healthData.status = 'unhealthy';
    healthData.error = error.message;
  }

  return NextResponse.json(healthData);
}
```

##  Auto-Refresh and Real-Time Updates

### WebSocket Connection Management

**components/debug/websocket-manager.ts**
```typescript
export class DebugWebSocketManager {
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  
  connect(onMessage: (message: any) => void) {
    if (this.ws?.readyState === WebSocket.OPEN) return;
    
    this.ws = new WebSocket(process.env.NEXT_PUBLIC_DEBUG_WS_URL!);
    
    this.ws.onopen = () => {
      console.log('Debug WebSocket connected');
      this.reconnectAttempts = 0;
    };
    
    this.ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      onMessage(message);
    };
    
    this.ws.onclose = () => {
      if (this.reconnectAttempts < this.maxReconnectAttempts) {
        setTimeout(() => {
          this.reconnectAttempts++;
          this.connect(onMessage);
        }, 3000);
      }
    };
  }
  
  send(message: any) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    }
  }
  
  disconnect() {
    this.ws?.close();
    this.ws = null;
  }
}
```

## 📈 Performance Monitoring

### Client-Side Performance Tracking

**lib/performance-tracker.ts**
```typescript
export class PerformanceTracker {
  static trackApiCall(endpoint: string, startTime: number) {
    const duration = Date.now() - startTime;
    
    // Send to debug API
    fetch('/api/debug/performance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        metric_name: 'api_response_time',
        metric_value: duration,
        component: 'frontend',
        additional_data: { endpoint }
      })
    }).catch(console.error);
  }
  
  static trackWebSocketLatency(messageType: string, startTime: number) {
    const latency = Date.now() - startTime;
    
    fetch('/api/debug/performance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        metric_name: 'websocket_latency',
        metric_value: latency,
        component: 'websocket',
        additional_data: { messageType }
      })
    }).catch(console.error);
  }
}
```

## 🚨 Error Boundary Integration

**components/debug/error-boundary.tsx**
```typescript
'use client';
import React from 'react';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class DebugErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Log error to debug system
    fetch('/api/debug/error', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        error: error.message,
        stack: error.stack,
        componentStack: errorInfo.componentStack,
        timestamp: new Date().toISOString()
      })
    }).catch(console.error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 bg-red-50 border border-red-200 rounded-lg">
          <h2 className="text-lg font-semibold text-red-800 mb-2">
            Debug Dashboard Error
          </h2>
          <p className="text-red-600 mb-4">
            Something went wrong in the debug dashboard.
          </p>
          <details className="text-sm text-red-500">
            <summary>Error Details</summary>
            <pre className="mt-2 overflow-auto">
              {this.state.error?.stack}
            </pre>
          </details>
          <button
            onClick={() => this.setState({ hasError: false })}
            className="mt-4 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
          >
            Retry
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
```

##  Utility Scripts Integration

### Make Scripts Executable

```bash
# Make debug utilities executable
chmod +x debug-utilities.sh

# Create symlink for easy access
sudo ln -sf $(pwd)/debug-utilities.sh /usr/local/bin/devops-debug

# Usage examples:
devops-debug health
devops-debug agent 12345678-1234-1234-1234-123456789012
devops-debug report /tmp/debug-report.txt
```

### Systemd Service for Monitoring

**devops-debug-monitor.service**
```ini
[Unit]
Description=DevOps Debug Monitor
After=network.target

[Service]
Type=simple
User=devops
WorkingDirectory=/opt/devops-platform
Environment=DATABASE_URL=postgresql://user:pass@localhost:5432/devops_platform
ExecStart=/usr/local/bin/devops-debug monitor
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

##  Testing Checklist

### After Integration

- [ ] Debug dashboard loads at `/debug`
- [ ] WebSocket connection establishes successfully
- [ ] Heartbeat debugging shows agent data
- [ ] Tunnel debugging displays tunnel status
- [ ] Flow verification works for test agents
- [ ] Performance metrics are collected
- [ ] Error logging captures exceptions
- [ ] Real-time updates work correctly
- [ ] Export functionality generates reports
- [ ] Health checks return proper status
- [ ] Command-line utilities work
- [ ] Database debug tables populated
- [ ] Access control restricts to admin users

### Troubleshooting Common Issues

1. **Debug Dashboard Not Loading**
   - Check if route is created correctly
   - Verify authentication requirements
   - Check browser console for errors

2. **WebSocket Connection Failed**
   - Ensure WebSocket server is running with debug mode
   - Check firewall settings for port 3001
   - Verify environment variables are set

3. **Database Connection Issues**
   - Ensure debug schema is applied
   - Check database user permissions
   - Verify connection string

4. **Performance Issues**
   - Monitor database query performance
   - Check WebSocket message frequency
   - Review debug log retention settings

This integration guide ensures the debug dashboard is properly integrated into your DevOps platform with comprehensive monitoring and debugging capabilities.