"use client"

import React, { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { ClientSelect, UserSelect } from "@/components/ui/safe-select"
import { X, AlertCircle, Loader2, Users, Building2 } from "lucide-react"
import { FormErrorBoundary } from "@/components/error-boundary/form-error-boundary"
import { toast } from "sonner"

interface User {
  id: number
  name: string
  email: string
  role?: string
}

interface GroupFormData {
  name: string
  description: string
  client_id: string
  users: User[]
}

interface GroupFormProps {
  group?: {
    id: string | number  // Allow both string and number
    name: string
    description: string
    client_id?: string   // Make optional
    clients?: string     // Add clients property as alternative
    users?: User[]       // Make optional
  }
  isEdit?: boolean
  onClose?: () => void
  onGroupCreated?: () => void
}

export function GroupForm({ 
  group, 
  isEdit = false, 
  onClose, 
  onGroupCreated 
}: GroupFormProps) {
  const router = useRouter()
  const [formData, setFormData] = useState<GroupFormData>({
    name: group?.name || "",
    description: group?.description || "",
    client_id: group?.client_id || "",
    users: group?.users || [],
  })

  const [clients, setClients] = useState([])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        setError(null)
        
        const [clientsResponse, usersResponse] = await Promise.all([
          fetch('/api/clients'),
          fetch('/api/users')
        ])

        if (clientsResponse.ok) {
          const clientsData = await clientsResponse.json()
          console.log('Loaded clients:', clientsData)
          setClients(clientsData.clients || [])
        } else {
          console.error('Failed to fetch clients:', clientsResponse.statusText)
        }

        if (usersResponse.ok) {
          const usersData = await usersResponse.json()
          console.log('Loaded users:', usersData)
          setUsers(usersData.users || [])
        } else {
          console.error('Failed to fetch users:', usersResponse.statusText)
        }
      } catch (error) {
        console.error("Failed to fetch data:", error)
        setError("Failed to load form data")
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  const addUser = (user: User) => {
    if (!formData.users.find((u) => u.id === user.id)) {
      setFormData(prev => ({
        ...prev,
        users: [...prev.users, user]
      }))
      toast.success(`Added ${user.name} to group`)
    }
  }

  const removeUser = (userId: number) => {
    const user = formData.users.find(u => u.id === userId)
    setFormData(prev => ({
      ...prev,
      users: prev.users.filter((u) => u.id !== userId)
    }))
    if (user) {
      toast.success(`Removed ${user.name} from group`)
    }
  }

  const handleInputChange = (field: keyof GroupFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validation
    if (!formData.name.trim()) {
      toast.error("Group name is required")
      return
    }

    if (!formData.client_id || formData.client_id.includes('no-')) {
      toast.error("Please select a valid client")
      return
    }

    if (formData.users.length === 0) {
      toast.error("Please add at least one user to the group")
      return
    }

    setIsSubmitting(true)
    setError(null)

    try {
      const url = isEdit ? `/api/groups/${group?.id}` : '/api/groups'
      const method = isEdit ? 'PUT' : 'POST'

      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        client_id: formData.client_id,
        user_ids: formData.users.map(u => u.id)
      }

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || `Failed to ${isEdit ? 'update' : 'create'} group`)
      }

      toast.success(`Group ${isEdit ? 'updated' : 'created'} successfully!`)
      router.push('/groups')
    } catch (error) {
      const message = error instanceof Error ? error.message : `Failed to ${isEdit ? 'update' : 'create'} group`
      setError(message)
      toast.error(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin mr-2" />
        Loading form data...
      </div>
    )
  }

  return (
    <FormErrorBoundary formName={isEdit ? "Group Edit" : "Group Creation"}>
      <div className="space-y-6">
        {error && (
          <Alert className="border-red-200 bg-red-50">
            <AlertCircle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-800">{error}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Group Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Group Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => handleInputChange("name", e.target.value)}
                  placeholder="Enter group name"
                  required
                  disabled={isSubmitting}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => handleInputChange("description", e.target.value)}
                  placeholder="Describe the purpose of this group..."
                  rows={3}
                  disabled={isSubmitting}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="client_id">Client *</Label>
                <ClientSelect
                  data={clients}
                  value={formData.client_id}
                  onValueChange={(value) => handleInputChange("client_id", value)}
                  placeholder="Select a client"
                  disabled={isSubmitting}
                  renderItem={(option) => (
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4" />
                      <span>{option.label}</span>
                    </div>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          {/* Group Members */}
          <Card>
            <CardHeader>
              <CardTitle>Group Members</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Add Users */}
              <div className="space-y-2">
                <Label className="text-sm">Add Users</Label>
                <UserSelect
                  data={users.filter((u: any) => !formData.users.find(fu => fu.id === u.id))}
                  value=""
                  onValueChange={(value) => {
                    const user = users.find((u: any) => u.id === Number.parseInt(value))
                    if (user) addUser(user as User)
                  }}
                  placeholder="Select users to add"
                  disabled={isSubmitting}
                  renderItem={(option) => (
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                        <span className="text-xs font-medium">
                          {option.label.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div className="flex flex-col">
                        <span>{option.label}</span>
                        {option.metadata?.email && (
                          <span className="text-xs text-gray-500">{option.metadata.email}</span>
                        )}
                      </div>
                      {option.metadata?.role && (
                        <Badge variant="outline" className="ml-auto">
                          {option.metadata.role}
                        </Badge>
                      )}
                    </div>
                  )}
                />
              </div>

              {/* Selected Users */}
              {formData.users.length > 0 && (
                <div className="space-y-2">
                  <Label className="text-sm">Selected Users ({formData.users.length})</Label>
                  <div className="space-y-2">
                    {formData.users.map((user) => (
                      <div key={user.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center">
                            <span className="text-sm font-medium">
                              {user.name.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <div className="flex flex-col">
                            <span className="font-medium">{user.name}</span>
                            <span className="text-sm text-gray-600">{user.email}</span>
                          </div>
                          {user.role && (
                            <Badge variant="outline">
                              {user.role}
                            </Badge>
                          )}
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeUser(user.id)}
                          disabled={isSubmitting}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {formData.users.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <Users className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>No users selected</p>
                  <p className="text-sm">Add users to this group using the selector above</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex justify-end space-x-4">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => router.push('/groups')} 
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEdit ? 'Update Group' : 'Create Group'}
            </Button>
          </div>
        </form>
      </div>
    </FormErrorBoundary>
  )
}