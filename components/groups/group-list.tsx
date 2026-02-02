"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Users, Shield, Edit, Trash2 } from "lucide-react"
import { GroupForm } from "./group-form"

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

interface GroupListProps {
  groups: Group[]
  onGroupUpdated: () => void
}

export function GroupList({ groups, onGroupUpdated }: GroupListProps) {
  const [editingGroup, setEditingGroup] = useState<Group | null>(null)
  const [deletingGroup, setDeletingGroup] = useState<Group | null>(null)

  const handleDelete = async (group: Group) => {
    if (!confirm(`Are you sure you want to delete the group "${group.name}"?`)) {
      return
    }

    try {
      const response = await fetch(`/api/groups/${group.id}`, {
        method: "DELETE",
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Failed to delete group")
      }

      onGroupUpdated()
    } catch (error) {
      console.error("[v0] Failed to delete group:", error)
      alert("Failed to delete group. Please try again.")
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  }

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {groups.map((group) => (
          <Card key={group.id} className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">{group.name}</CardTitle>
                <Badge variant={group.role === "admin" ? "destructive" : "secondary"}>
                  {group.role === "admin" ? <Shield className="h-3 w-3 mr-1" /> : <Users className="h-3 w-3 mr-1" />}
                  {group.role.toUpperCase()}
                </Badge>
              </div>
              <CardDescription>{group.description || "No description"}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Members:</span>
                  <span className="font-medium">{group.member_count}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Clients:</span>
                  <span className="font-medium">
                    {group.clients === "ALL" ? "All Clients" : `${group.clients.split(",").length} Clients`}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Created:</span>
                  <span className="font-medium">{formatDate(group.created_at)}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Status:</span>
                  <Badge variant={group.is_active ? "default" : "secondary"}>
                    {group.is_active ? "Active" : "Inactive"}
                  </Badge>
                </div>
              </div>

              <div className="flex gap-2 mt-4">
                <Button variant="outline" size="sm" onClick={() => setEditingGroup(group)} className="flex-1">
                  <Edit className="h-3 w-3 mr-1" />
                  Edit
                </Button>
                {group.name !== "ADMIN" && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDelete(group)}
                    className="text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Edit Group Form Modal */}
      {editingGroup && (
        <GroupForm
          group={editingGroup}
          onClose={() => setEditingGroup(null)}
          onGroupCreated={() => {
            setEditingGroup(null)
            onGroupUpdated()
          }}
        />
      )}
    </>
  )
}
