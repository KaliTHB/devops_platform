import { type NextRequest, NextResponse } from "next/server"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    // v0 environment fallback
    const mockRoles = [
      {
        id: 1,
        name: "ADMIN",
        description: "Full system administrator access",
        permissions: {
          all: true,
          users: ["create", "read", "update", "delete"],
          groups: ["create", "read", "update", "delete"],
          roles: ["create", "read", "update", "delete"],
          clients: ["create", "read", "update", "delete"],
          agents: ["create", "read", "update", "delete"],
          jobs: ["create", "read", "update", "delete"],
          settings: ["read", "update"],
        },
        is_active: true,
        created_at: new Date().toISOString(),
      },
      {
        id: 2,
        name: "USER",
        description: "Standard user access",
        permissions: {
          users: ["read"],
          groups: ["read"],
          clients: ["read"],
          agents: ["read"],
          jobs: ["read", "create"],
        },
        is_active: true,
        created_at: new Date().toISOString(),
      },
    ]

    return NextResponse.json(mockRoles)
  } catch (error) {
    console.error("Failed to fetch roles:", error)
    return NextResponse.json({ message: "Failed to fetch roles" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // v0 environment fallback - simulate creation
    const newRole = {
      id: Date.now(),
      ...body,
      created_at: new Date().toISOString(),
    }

    return NextResponse.json(newRole, { status: 201 })
  } catch (error) {
    console.error("Failed to create role:", error)
    return NextResponse.json({ message: "Failed to create role" }, { status: 500 })
  }
}
