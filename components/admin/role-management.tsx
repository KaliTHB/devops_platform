"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Checkbox } from "@/components/ui/checkbox"
import { Plus, Edit, Trash2, Shield } from "lucide-react"
import { toast } from "sonner"

interface Role {
  id: number
  name: string
  description: string
  permissions: Record<string, any>
  is_active: boolean
  created_at: string
}

const PERMISSION_CATEGORIES = {
  users: ["create", "read", "update", "delete"],
  groups: ["create", "read", "update", "delete"],
  roles: ["create", "read", "update", "delete"],
  clients: ["create", "read", "update", "delete"],
  agents: ["create", "read", "update", "delete"],
  jobs: ["create", "read", "update", "delete"],
  settings: ["read", "update"],
}

export function RoleManagement() {
  const [roles, setRoles] = useState<Role[]>([])
  const [loading, setLoading] = useState(true)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [editingRole, setEditingRole] = useState<Role | null>(null)
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    permissions: {} as Record<string, string[]>,
    is_active: true,
  })

  useEffect(() => {
    fetchRoles()
  }, [])

  const fetchRoles = async () => {
    try {
      const response = await fetch("/api/roles")
      if (response.ok) {
        const data = await response.json()
        setRoles(data)
      }
    } catch (error) {
      console.error("Failed to fetch roles:", error)
      toast.error("Failed to load roles")
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      const url = editingRole ? `/api/roles/${editingRole.id}` : "/api/roles"
      const method = editingRole ? "PUT" : "POST"

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      })

      if (response.ok) {
        toast.success(editingRole ? "Role updated successfully" : "Role created successfully")
        setIsCreateDialogOpen(false)
        setEditingRole(null)
        setFormData({ name: "", description: "", permissions: {}, is_active: true })
        fetchRoles()
      } else {
        const error = await response.json()
        toast.error(error.message || "Failed to save role")
      }
    } catch (error) {
      console.error("Failed to save role:", error)
      toast.error("Failed to save role")
    }
  }

  const handleEdit = (role: Role) => {
    setEditingRole(role)
    setFormData({
      name: role.name,
      description: role.description,
      permissions: role.permissions,
      is_active: role.is_active,
    })
    setIsCreateDialogOpen(true)
  }

  const handleDelete = async (roleId: number) => {
    if (!confirm("Are you sure you want to delete this role?")) return

    try {
      const response = await fetch(`/api/roles/${roleId}`, {
        method: "DELETE",
      })

      if (response.ok) {
        toast.success("Role deleted successfully")
        fetchRoles()
      } else {
        const error = await response.json()
        toast.error(error.message || "Failed to delete role")
      }
    } catch (error) {
      console.error("Failed to delete role:", error)
      toast.error("Failed to delete role")
    }
  }

  const handlePermissionChange = (category: string, permission: string, checked: boolean) => {
    setFormData((prev) => {
      const newPermissions = { ...prev.permissions }
      if (!newPermissions[category]) {
        newPermissions[category] = []
      }

      if (checked) {
        if (!newPermissions[category].includes(permission)) {
          newPermissions[category] = [...newPermissions[category], permission]
        }
      } else {
        newPermissions[category] = newPermissions[category].filter((p) => p !== permission)
      }

      return { ...prev, permissions: newPermissions }
    })
  }

  if (loading) {
    return <div className="flex justify-center p-8">Loading roles...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Role Management</h2>
          <p className="text-gray-600">Manage user roles and their permissions</p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button
              onClick={() => {
                setEditingRole(null)
                setFormData({ name: "", description: "", permissions: {}, is_active: true })
              }}
            >
              <Plus className="h-4 w-4 mr-2" />
              Create Role
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingRole ? "Edit Role" : "Create New Role"}</DialogTitle>
              <DialogDescription>
                {editingRole ? "Update role details and permissions" : "Create a new role with specific permissions"}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit}>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="name">Role Name</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Enter role name"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Enter role description"
                  />
                </div>
                <div>
                  <Label>Permissions</Label>
                  <div className="grid grid-cols-2 gap-4 mt-2">
                    {Object.entries(PERMISSION_CATEGORIES).map(([category, permissions]) => (
                      <Card key={category}>
                        <CardHeader className="pb-2">
                          <CardTitle className="text-sm capitalize">{category}</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                          {permissions.map((permission) => (
                            <div key={permission} className="flex items-center space-x-2">
                              <Checkbox
                                id={`${category}-${permission}`}
                                checked={formData.permissions[category]?.includes(permission) || false}
                                onCheckedChange={(checked) =>
                                  handlePermissionChange(category, permission, checked as boolean)
                                }
                              />
                              <Label htmlFor={`${category}-${permission}`} className="text-sm capitalize">
                                {permission}
                              </Label>
                            </div>
                          ))}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              </div>
              <DialogFooter className="mt-6">
                <Button type="button" variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">{editingRole ? "Update Role" : "Create Role"}</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Roles</CardTitle>
          <CardDescription>Manage user roles and their system permissions</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Permissions</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {roles.map((role) => (
                <TableRow key={role.id}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <Shield className="h-4 w-4" />
                      {role.name}
                    </div>
                  </TableCell>
                  <TableCell>{role.description}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {Object.entries(role.permissions).map(([category, perms]) => (
                        <Badge key={category} variant="outline" className="text-xs">
                          {category}: {Array.isArray(perms) ? perms.length : "all"}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={role.is_active ? "default" : "secondary"}>
                      {role.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" onClick={() => handleEdit(role)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDelete(role.id)}
                        disabled={role.name === "ADMIN" || role.name === "USER"}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
