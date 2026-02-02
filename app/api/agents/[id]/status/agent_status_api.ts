// app/api/agents/[id]/status/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/postgres';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id: agentId } = params;

    if (!agentId) {
      return NextResponse.json(
        { error: 'Agent ID is required' },
        { status: 400 }
      );
    }

    // Get agent status using the database function
    const statusResult = await query(
      'SELECT * FROM get_agent_connection_status($1)',
      [agentId]
    );

    if (statusResult.rows.length === 0) {
      return NextResponse.json(
        { error: 'Agent not found' },
        { status: 404 }
      );
    }

    const statusData = statusResult.rows[0];

    // Get latest heartbeat data for additional metrics
    const heartbeatResult = await query(`
      SELECT 
        cpu_usage,
        memory_usage,
        memory_total,
        memory_used,
        tunnel_status,
        uptime_seconds,
        load_average,
        created_at
      FROM heartbeats 
      WHERE agent_uuid = $1 
      ORDER BY created_at DESC 
      LIMIT 1
    `, [agentId]);

    const heartbeatData = heartbeatResult.rows[0];

    // Check for active terminal sessions
    const sessionsResult = await query(`
      SELECT COUNT(*) as active_sessions
      FROM terminal_sessions 
      WHERE agent_id = $1 
      AND status = 'active'
      AND last_activity > NOW() - INTERVAL '1 hour'
    `, [agentId]);

    const activeSessions = parseInt(sessionsResult.rows[0]?.active_sessions || '0');

    const response = {
      agent: {
        id: statusData.agent_id,
        name: statusData.agent_name,
        sshHost: statusData.ssh_host,
        sshPort: statusData.ssh_port,
        sshUsername: statusData.ssh_username,
      },
      status: statusData.heartbeat_status,
      lastSeen: statusData.last_seen,
      minutesSinceLastSeen: statusData.minutes_since_last_seen,
      tunnel: {
        status: statusData.tunnel_status,
        port: statusData.tunnel_port,
      },
      metrics: heartbeatData ? {
        cpuUsage: heartbeatData.cpu_usage,
        memoryUsage: heartbeatData.memory_usage,
        memoryTotal: heartbeatData.memory_total,
        memoryUsed: heartbeatData.memory_used,
        uptimeSeconds: heartbeatData.uptime_seconds,
        loadAverage: heartbeatData.load_average,
        lastUpdated: heartbeatData.created_at,
      } : null,
      sessions: {
        activeTerminalSessions: activeSessions,
      },
      timestamp: new Date().toISOString(),
    };

    return NextResponse.json(response);

  } catch (error) {
    console.error('Error fetching agent status:', error);
    
    return NextResponse.json(
      { 
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// Optional: Support for updating agent status (for manual status overrides)
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id: agentId } = params;
    const body = await request.json();
    
    const { status, tunnelStatus, sshConfig } = body;

    if (!agentId) {
      return NextResponse.json(
        { error: 'Agent ID is required' },
        { status: 400 }
      );
    }

    // Update agent configuration if provided
    if (sshConfig) {
      await query(`
        UPDATE agents 
        SET 
          ssh_host = COALESCE($2, ssh_host),
          ssh_port = COALESCE($3, ssh_port),
          ssh_username = COALESCE($4, ssh_username),
          updated_at = NOW()
        WHERE agent_id = $1
      `, [
        agentId,
        sshConfig.host,
        sshConfig.port,
        sshConfig.username
      ]);
    }

    // Update tunnel connection status if provided
    if (tunnelStatus) {
      await query(`
        INSERT INTO tunnel_connections (
          agent_id, 
          agent_name, 
          status, 
          local_port,
          updated_at
        )
        SELECT 
          $1, 
          agent_name, 
          $2, 
          COALESCE($3, 22),
          NOW()
        FROM agents 
        WHERE agent_id = $1
        ON CONFLICT (agent_id, local_port) 
        DO UPDATE SET 
          status = $2,
          last_activity = NOW(),
          updated_at = NOW()
      `, [agentId, tunnelStatus, sshConfig?.port || 22]);
    }

    return NextResponse.json({ 
      success: true, 
      message: 'Agent status updated successfully' 
    });

  } catch (error) {
    console.error('Error updating agent status:', error);
    
    return NextResponse.json(
      { 
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}