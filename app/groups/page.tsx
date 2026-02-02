"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Plus, Users, Shield, Settings } from "lucide-react"
import { GroupForm } from "@/components/groups/group-form"
import { GroupList } from "@/components/groups/group-list"

interface Group {
  id: number
  name: string
  description: string
  role: "admin" | "user"
  clients: string
  is_active: boolean
  member_count: number
  created_at: string
}

export default function GroupsPage() {
  const [groups, setGroups] = useState<Group[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreateForm, setShowCreateForm] = useState(false)

  const fetchGroups = async () => {
    try {
      setLoading(true)
      const response = await fetch("/api/groups")
      if (!response.ok) throw new Error("Failed to fetch groups")

      const data = await response.json()
      setGroups(data.groups || [])
      setError(null)
    } catch (err) {
      console.error("[v0] Failed to fetch groups:", err)
      setError("Failed to load groups")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchGroups()
  }, [])

  const handleGroupCreated = () => {
    setShowCreateForm(false)
    fetchGroups()
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="flex flex-col items-center justify-center h-64">
            <Shield className="h-12 w-12 text-red-500 mb-4" />
            <p className="text-lg font-medium text-red-600 mb-2">Error Loading Groups</p>
            <p className="text-gray-600 mb-4">{error}</p>
            <Button onClick={fetchGroups} variant="outline">
              Try Again
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Groups Management</h1>
          <p className="text-gray-600 mt-2">Manage user groups and role-based access control</p>
        </div>
        <Button onClick={() => setShowCreateForm(true)} className="flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Create Group
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Groups</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{groups.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Admin Groups</CardTitle>
            <Shield className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{groups.filter((g) => g.role === "admin").length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Members</CardTitle>
            <Settings className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{groups.reduce((sum, g) => sum + g.member_count, 0)}</div>
          </CardContent>
        </Card>
      </div>

      {/* Groups List */}
      {groups.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center h-64">
            <Users className="h-12 w-12 text-gray-400 mb-4" />
            <p className="text-lg font-medium text-gray-600 mb-2">No Groups Found</p>
            <p className="text-gray-500 mb-4">Create your first group to get started</p>
            <Button onClick={() => setShowCreateForm(true)} className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Create Group
            </Button>
          </CardContent>
        </Card>
      ) : (
        <GroupList groups={groups} onGroupUpdated={fetchGroups} />
      )}

      {/* Create Group Form Modal */}
      {showCreateForm && <GroupForm onClose={() => setShowCreateForm(false)} onGroupCreated={handleGroupCreated} />}
    </div>
  )
}
