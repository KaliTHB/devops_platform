import { type NextRequest, NextResponse } from "next/server"

export const dynamic = "force-dynamic"

// Mock tunnel data - in production this would come from database/monitoring system
const tunnelStatuses = new Map([
  [
    "1",
    {
      uuid: "1",
      agentNumber: 1,
      name: "web-server-01",
      hostname: "web01.company.com",
      ipAddress: "192.168.1.10",
      status: "online",
      tunnelStatus: "connected",
      sshHost: "public.server.com",
      sshPort: 22,
      remotePort: 8080,
      localPort: 3000,
      connectionEstablished: "2024-01-15T10:30:00Z",
      lastHeartbeat: "2024-01-15T14:25:30Z",
      reconnectCount: 3,
      uptime: "15 days, 4 hours",
      systemMetrics: {
        cpu: "85%",
        memory: "67%",
        disk: "45%",
        networkIn: "1.2 MB/s",
        networkOut: "0.8 MB/s",
      },
      client: {
        id: "550e8400-e29b-41d4-a716-446655440001",
        name: "Acme Corporation",
      },
    },
  ],
  [
    "2",
    {
      uuid: "2",
      agentNumber: 2,
      name: "db-server-01",
      hostname: "db01.company.com",
      ipAddress: "192.168.1.20",
      status: "online",
      tunnelStatus: "connected",
      sshHost: "public.server.com",
      sshPort: 22,
      remotePort: 8081,
      localPort: 3000,
      connectionEstablished: "2024-01-10T08:15:00Z",
      lastHeartbeat: "2024-01-15T14:25:45Z",
      reconnectCount: 1,
      uptime: "32 days, 2 hours",
      systemMetrics: {
        cpu: "23%",
        memory: "89%",
        disk: "78%",
        networkIn: "2.1 MB/s",
        networkOut: "1.5 MB/s",
      },
      client: {
        id: "550e8400-e29b-41d4-a716-446655440002",
        name: "TechStart Inc",
      },
    },
  ],
  [
    "3",
    {
      uuid: "3",
      agentNumber: 3,
      name: "api-server-02",
      hostname: "api02.company.com",
      ipAddress: "192.168.1.30",
      status: "maintenance",
      tunnelStatus: "disconnected",
      sshHost: "public.server.com",
      sshPort: 22,
      remotePort: 8082,
      localPort: 3000,
      connectionEstablished: null,
      lastHeartbeat: "2024-01-15T14:10:00Z",
      reconnectCount: 0,
      uptime: "0 days",
      systemMetrics: {
        cpu: "0%",
        memory: "12%",
        disk: "34%",
        networkIn: "0 MB/s",
        networkOut: "0 MB/s",
      },
      client: {
        id: "550e8400-e29b-41d4-a716-446655440001",
        name: "Acme Corporation",
      },
    },
  ],
])

export async function GET(request: NextRequest, { params }: { params: { uuid: string } }) {
  try {
    const { uuid } = params

    if (!uuid) {
      return NextResponse.json({ error: "UUID parameter is required" }, { status: 400 })
    }

    const tunnelStatus = tunnelStatuses.get(uuid)

    if (!tunnelStatus) {
      return NextResponse.json({ error: "Tunnel not found", uuid }, { status: 404 })
    }

    const healthScore = calculateHealthScore(tunnelStatus)

    return NextResponse.json({
      success: true,
      data: {
        ...tunnelStatus,
        healthScore,
        lastChecked: new Date().toISOString(),
      },
    })
  } catch (error) {
    console.error("Error fetching tunnel status:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

function calculateHealthScore(tunnel: any): number {
  let score = 100

  // Deduct points based on status
  if (tunnel.status === "offline") score -= 50
  if (tunnel.status === "maintenance") score -= 30
  if (tunnel.status === "error") score -= 70

  // Deduct points for tunnel connection issues
  if (tunnel.tunnelStatus === "disconnected") score -= 40
  if (tunnel.tunnelStatus === "reconnecting") score -= 20

  // Deduct points for high resource usage
  const cpuUsage = Number.parseInt(tunnel.systemMetrics.cpu)
  const memoryUsage = Number.parseInt(tunnel.systemMetrics.memory)
  const diskUsage = Number.parseInt(tunnel.systemMetrics.disk)

  if (cpuUsage > 90) score -= 15
  if (memoryUsage > 90) score -= 15
  if (diskUsage > 90) score -= 10

  // Deduct points for frequent reconnections
  if (tunnel.reconnectCount > 5) score -= 10
  if (tunnel.reconnectCount > 10) score -= 20

  return Math.max(0, Math.min(100, score))
}
