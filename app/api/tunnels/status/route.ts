import { type NextRequest, NextResponse } from "next/server"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const clientId = searchParams.get("clientId")
    const status = searchParams.get("status")
    const limit = Number.parseInt(searchParams.get("limit") || "50")

    // Mock data - in production this would query the database
    const allTunnels = [
      {
        uuid: "1",
        agentNumber: 1,
        name: "web-server-01",
        status: "online",
        tunnelStatus: "connected",
        lastHeartbeat: "2024-01-15T14:25:30Z",
        client: { id: "550e8400-e29b-41d4-a716-446655440001", name: "Acme Corporation" },
      },
      {
        uuid: "2",
        agentNumber: 2,
        name: "db-server-01",
        status: "online",
        tunnelStatus: "connected",
        lastHeartbeat: "2024-01-15T14:25:45Z",
        client: { id: "550e8400-e29b-41d4-a716-446655440002", name: "TechStart Inc" },
      },
      {
        uuid: "3",
        agentNumber: 3,
        name: "api-server-02",
        status: "maintenance",
        tunnelStatus: "disconnected",
        lastHeartbeat: "2024-01-15T14:10:00Z",
        client: { id: "550e8400-e29b-41d4-a716-446655440001", name: "Acme Corporation" },
      },
    ]

    let filteredTunnels = allTunnels

    if (clientId) {
      filteredTunnels = filteredTunnels.filter((tunnel) => tunnel.client.id === clientId)
    }

    if (status) {
      filteredTunnels = filteredTunnels.filter((tunnel) => tunnel.status === status)
    }

    filteredTunnels = filteredTunnels.slice(0, limit)

    return NextResponse.json({
      success: true,
      data: filteredTunnels,
      total: filteredTunnels.length,
      filters: { clientId, status, limit },
    })
  } catch (error) {
    console.error("Error fetching tunnel statuses:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
