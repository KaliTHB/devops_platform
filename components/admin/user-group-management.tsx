"use client"

import { useState, useEffect } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Users, Shield } from "lucide-react"
import { UserManagement } from "@/components/admin/user-management"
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

export function UserGroupManagement() {
  const [groups, setGroups] = useState<Group[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchGroups = async () => {
    try {
      setLoading(true)
      const response = await fetch("/api/groups")
      
      if (!response.ok) {
        throw new Error("Failed to fetch groups")
      }

      const data = await response.json()
      setGroups(data.groups || [])
      setError(null)
    } catch (err) {
      console.error("Failed to fetch groups:", err)
      setError(err instanceof Error ? err.message : "Failed to load groups")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchGroups()
  }, [])

  const handleGroupUpdated = () => {
    fetchGroups()
  }

  return (
    <Tabs defaultValue="users" className="w-full">
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value="users" className="flex items-center gap-2">
          <Users className="h-4 w-4" />
          User Management
        </TabsTrigger>
        <TabsTrigger value="groups" className="flex items-center gap-2">
          <Shield className="h-4 w-4" />
          Group Management
        </TabsTrigger>
      </TabsList>

      <TabsContent value="users" className="mt-6">
        <UserManagement />
      </TabsContent>

      <TabsContent value="groups" className="mt-6">
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span className="ml-2 text-gray-600">Loading groups...</span>
          </div>
        ) : error ? (
          <div className="text-center py-8">
            <Shield className="h-12 w-12 mx-auto text-red-500 mb-4" />
            <p className="text-lg font-medium text-red-600 mb-2">Error Loading Groups</p>
            <p className="text-gray-600 mb-4">{error}</p>
            <button
              onClick={fetchGroups}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        ) : (
          <GroupList groups={groups} onGroupUpdated={handleGroupUpdated} />
        )}
      </TabsContent>
    </Tabs>
  )
}