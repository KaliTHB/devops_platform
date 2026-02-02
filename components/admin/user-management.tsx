// Updated components/admin/user-management.tsx
// Changes: Removed Clients column and View action from dropdown menu

"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Checkbox } from "@/components/ui/checkbox"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Users,
  Plus,
  Search,
  MoreHorizontal,
  Shield,
  User,
  Mail,
  Edit,
  Trash2,
  Clock,
  Key,
  Copy,
  Eye,
  EyeOff,
  Download,
  Send,
  CheckCircle,
  ExternalLink,
} from "lucide-react"

interface UserData {
  id: string
  name: string
  email: string
  role: "ADMIN" | "USER"
  usertype: "DEFAULT" | "AD" | "SYSTEM"
  is_active: boolean
  last_login?: string
  created_at: string
  updated_at: string
  clients: string // comma-separated string or "ALL"
}

interface Client {
  id: number
  uuid: string
  name: string
}

const roleColors = {
  ADMIN: "bg-red-100 text-red-800",
  USER: "bg-blue-100 text-blue-800",
}

const typeColors = {
  DEFAULT: "bg-green-100 text-green-800",
  AD: "bg-purple-100 text-purple-800",
  SYSTEM: "bg-blue-100 text-blue-800",
}

export function UserManagement() {
  const router = useRouter()
  const [users, setUsers] = useState<UserData[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [roleFilter, setRoleFilter] = useState("all")
  const [editingUser, setEditingUser] = useState<string | null>(null)
  const [selectedClients, setSelectedClients] = useState<string[]>([])
  const [isAllClientsSelected, setIsAllClientsSelected] = useState(false)
  const [resetPasswordUser, setResetPasswordUser] = useState<{
    id: string
    name: string
    email: string
    newPassword: string
  } | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [emailSending, setEmailSending] = useState(false)
  const [emailSent, setEmailSent] = useState(false)

  const fetchUsers = async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch("/api/users")
      if (!response.ok) {
        throw new Error(`Failed to fetch users: ${response.statusText}`)
      }

      const data = await response.json()
      setUsers(data.users || [])
    } catch (error) {
      console.error("Failed to fetch users:", error)
      setError(error instanceof Error ? error.message : "Failed to fetch users")
    } finally {
      setLoading(false)
    }
  }

  const fetchClients = async () => {
    try {
      const response = await fetch("/api/clients")
      if (response.ok) {
        const data = await response.json()
        setClients(data.clients || [])
      }
    } catch (error) {
      console.error("Failed to fetch clients:", error)
    }
  }

  useEffect(() => {
    fetchUsers()
    fetchClients()
  }, [])

  const getFilteredUsers = (userType: "DEFAULT" | "AD" | "SYSTEM") => {
    return users.filter((user) => {
      const matchesSearch =
        user.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.email.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesRole = roleFilter === "all" || user.role === roleFilter
      const matchesType = user.usertype === userType

      return matchesSearch && matchesRole && matchesType
    })
  }

  const parseUserClients = (clientsString: string) => {
    if (!clientsString || clientsString === "ALL") return clientsString === "ALL" ? "ALL" : []
    return clientsString.split(",").filter(Boolean)
  }

  const getClientNamesByUuids = (clientUuids: string[] | "ALL") => {
    if (clientUuids === "ALL") return ["All Clients"]
    if (!Array.isArray(clientUuids)) return []

    return clientUuids
      .map((uuid) => {
        const client = clients.find((c) => c.uuid === uuid)
        return client ? client.name : null
      })
      .filter(Boolean) as string[]
  }

  const handleViewUser = (userId: string) => {
    router.push(`/users/${userId}`)
  }

  const handleEditUser = (userId: string) => {
    const user = users.find((u) => u.id === userId)
    if (!user) return

    setEditingUser(userId)
    const userClients = parseUserClients(user.clients)
    if (userClients === "ALL") {
      setIsAllClientsSelected(true)
      setSelectedClients([])
    } else {
      setIsAllClientsSelected(false)
      setSelectedClients(userClients)
    }
  }

  const handleSaveUser = async (userId: string, role: string, isActive: boolean) => {
    try {
      const clientIds = isAllClientsSelected ? "ALL" : selectedClients.join(",")

      const response = await fetch(`/api/users/${userId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role,
          is_active: isActive,
          client_ids: clientIds,
        }),
      })

      if (response.ok) {
        await fetchUsers()
        setEditingUser(null)
        setSelectedClients([])
        setIsAllClientsSelected(false)
      }
    } catch (error) {
      console.error("Failed to save user:", error)
    }
  }

  const handleDeleteUser = async (userId: string, userName: string) => {
    if (!confirm(`Are you sure you want to delete user "${userName}"?`)) return

    try {
      const response = await fetch(`/api/users/${userId}`, {
        method: "DELETE",
      })

      if (response.ok) {
        await fetchUsers()
      }
    } catch (error) {
      console.error("Failed to delete user:", error)
    }
  }

  const handleResetPassword = async (userId: string, userName: string, userEmail: string) => {
    try {
      const response = await fetch(`/api/users/${userId}/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      })

      if (response.ok) {
        const data = await response.json()
        setResetPasswordUser({
          id: userId,
          name: userName,
          email: userEmail,
          newPassword: data.newPassword,
        })
        setEmailSent(false)
      }
    } catch (error) {
      console.error("Failed to reset password:", error)
    }
  }

  const copyPassword = () => {
    if (resetPasswordUser) {
      navigator.clipboard.writeText(resetPasswordUser.newPassword)
      alert("Password copied to clipboard!")
    }
  }

  const exportCredentials = (format: "txt" | "csv" | "json") => {
    if (!resetPasswordUser) return

    const credentials = {
      username: resetPasswordUser.email,
      password: resetPasswordUser.newPassword,
      name: resetPasswordUser.name,
      exportedAt: new Date().toISOString(),
    }

    let content = ""
    let filename = ""

    switch (format) {
      case "txt":
        content = `User Credentials\n\nName: ${credentials.name}\nUsername: ${credentials.username}\nPassword: ${credentials.password}\n\nExported: ${credentials.exportedAt}`
        filename = `credentials-${resetPasswordUser.email}.txt`
        break
      case "csv":
        content = `Name,Username,Password,Exported\n"${credentials.name}","${credentials.username}","${credentials.password}","${credentials.exportedAt}"`
        filename = `credentials-${resetPasswordUser.email}.csv`
        break
      case "json":
        content = JSON.stringify(credentials, null, 2)
        filename = `credentials-${resetPasswordUser.email}.json`
        break
    }

    const blob = new Blob([content], { type: "text/plain" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const sendCredentialsByEmail = async () => {
    if (!resetPasswordUser) return

    setEmailSending(true)
    try {
      const response = await fetch("/api/notifications/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: resetPasswordUser.email,
          subject: "Your New Login Credentials - DevOps Platform",
          html: `
            <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
              <h2 style="color: #2563eb;">DevOps Platform - New Login Credentials</h2>
              
              <p>Dear ${resetPasswordUser.name},</p>
              
              <p>Your account password has been reset by an administrator. 
              Here are your new login credentials:</p>
              
              <div style="background-color: #f5f5f5; padding: 20px; border-radius: 5px; margin: 20px 0;">
                <p><strong>Username:</strong> ${resetPasswordUser.email}</p>
                <p><strong>New Password:</strong> <code style="background-color: #e0e0e0; padding: 2px 4px; border-radius: 3px;">${resetPasswordUser.newPassword}</code></p>
              </div>
              
              <p><strong>Important Security Notice:</strong></p>
              <ul>
                <li>Please change your password immediately after logging in</li>
                <li>Do not share these credentials with anyone</li>
                <li>If you did not request this password reset, please contact your administrator immediately</li>
              </ul>
              
              <p>Best regards,<br>DevOps Administration Team</p>
            </div>
          `,
        }),
      })

      if (response.ok) {
        setEmailSent(true)
        alert("Credentials sent successfully!")
      } else {
        throw new Error("Failed to send email")
      }
    } catch (error) {
      console.error("Error sending email:", error)
      alert("Failed to send credentials by email")
    } finally {
      setEmailSending(false)
    }
  }

  const renderUserList = (userType: "DEFAULT" | "AD" | "SYSTEM") => {
    const filteredUsers = getFilteredUsers(userType)

    if (filteredUsers.length === 0) {
      return (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Users className="h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No {userType === "DEFAULT" ? "default" : userType === "AD" ? "Microsoft AD" : "system"} users found
            </h3>
            <p className="text-gray-500 text-center mb-4">
              {searchQuery || roleFilter !== "all"
                ? "No users match your search criteria. Try adjusting your filters."
                : `No ${userType === "DEFAULT" ? "default" : userType === "AD" ? "Microsoft AD" : "system"} users have been created yet.`}
            </p>
            {userType === "DEFAULT" && !searchQuery && roleFilter === "all" && (
              <Button onClick={() => router.push("/user-management/create")}>
                <Plus className="h-4 w-4 mr-2" />
                Create First User
              </Button>
            )}
          </CardContent>
        </Card>
      )
    }

    return (
      <div className="space-y-4">
        {resetPasswordUser && (
          <Alert className="border-blue-200 bg-blue-50">
            <Key className="h-4 w-4" />
            <AlertDescription>
              <div className="space-y-4">
                <div>
                  <p className="font-medium">Password reset successful for {resetPasswordUser.name}</p>
                  <p className="text-sm text-gray-600 mt-1">
                    New password generated. Please share securely with the user.
                  </p>
                </div>

                <div className="flex items-center gap-2 p-3 bg-white rounded border">
                  <Input
                    type={showPassword ? "text" : "password"}
                    value={resetPasswordUser.newPassword}
                    readOnly
                    className="font-mono text-sm"
                  />
                  <Button size="sm" variant="outline" onClick={() => setShowPassword(!showPassword)}>
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                  <Button size="sm" variant="outline" onClick={copyPassword}>
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    onClick={sendCredentialsByEmail}
                    disabled={emailSending}
                    className="flex items-center gap-1"
                  >
                    {emailSending ? (
                      <>
                        <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white"></div>
                        Sending...
                      </>
                    ) : emailSent ? (
                      <>
                        <CheckCircle className="h-3 w-3" />
                        Sent
                      </>
                    ) : (
                      <>
                        <Send className="h-3 w-3" />
                        Email Credentials
                      </>
                    )}
                  </Button>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button size="sm" variant="outline">
                        <Download className="h-3 w-3 mr-1" />
                        Export
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuItem onClick={() => exportCredentials("txt")}>Export as TXT</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => exportCredentials("csv")}>Export as CSV</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => exportCredentials("json")}>Export as JSON</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>

                  <Button size="sm" variant="ghost" onClick={() => setResetPasswordUser(null)}>
                    Close
                  </Button>
                </div>
              </div>
            </AlertDescription>
          </Alert>
        )}

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Role & Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Last Login</TableHead>
                  {/* REMOVED: <TableHead>Clients</TableHead> */}
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.map((user) => {
                  const initials = (user.name || user.email)
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .toUpperCase()

                  const isEditing = editingUser === user.id
                  const userClients = parseUserClients(user.clients)
                  const clientNames = getClientNamesByUuids(userClients)

                  return (
                    <TableRow key={user.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarImage src="/placeholder.svg" alt={user.name || user.email} />
                            <AvatarFallback className="text-xs">{initials}</AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="font-medium text-sm">{user.name || user.email}</div>
                            <div className="text-xs text-gray-500 flex items-center gap-1">
                              <Mail className="h-3 w-3" />
                              {user.email}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          {isEditing ? (
                            <Select
                              defaultValue={user.role}
                              onValueChange={(value) => (user.role = value as "ADMIN" | "USER")}
                            >
                              <SelectTrigger className="w-20 h-6 text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="USER">User</SelectItem>
                                <SelectItem value="ADMIN">Admin</SelectItem>
                              </SelectContent>
                            </Select>
                          ) : (
                            <Badge className={`${roleColors[user.role]} text-xs`}>
                              {user.role === "ADMIN" ? (
                                <Shield className="h-2 w-2 mr-1" />
                              ) : (
                                <User className="h-2 w-2 mr-1" />
                              )}
                              {user.role}
                            </Badge>
                          )}
                          <Badge className={`${typeColors[user.usertype]} text-xs`}>
                            {user.usertype === "AD" ? "AD" : user.usertype === "SYSTEM" ? "System" : "Default"}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          className={`${user.is_active ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"} text-xs`}
                        >
                          {user.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="text-xs text-gray-500 flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {user.last_login ? new Date(user.last_login).toLocaleDateString() : "Never"}
                        </div>
                      </TableCell>
                      {/* REMOVED: Clients column */}
                      <TableCell>
                        <div className="flex items-center gap-1">
                          {isEditing ? (
                            <>
                              <Button
                                size="sm"
                                className="h-6 text-xs"
                                onClick={() => handleSaveUser(user.id, user.role, user.is_active)}
                              >
                                Save
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-6 text-xs bg-transparent"
                                onClick={() => {
                                  setEditingUser(null)
                                  setSelectedClients([])
                                  setIsAllClientsSelected(false)
                                }}
                              >
                                Cancel
                              </Button>
                            </>
                          ) : (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                                  <MoreHorizontal className="h-3 w-3" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => handleEditUser(user.id)}>
                                  <Edit className="h-3 w-3 mr-2" />
                                  Edit User
                                </DropdownMenuItem>
                                {userType === "DEFAULT" && (
                                  <DropdownMenuItem
                                    onClick={() => handleResetPassword(user.id, user.name || user.email, user.email)}
                                  >
                                    <Key className="h-3 w-3 mr-2" />
                                    Reset Password
                                  </DropdownMenuItem>
                                )}
                                {userType === "DEFAULT" && (
                                  <DropdownMenuItem
                                    className="text-red-600"
                                    onClick={() => handleDeleteUser(user.id, user.name || user.email)}
                                  >
                                    <Trash2 className="h-3 w-3 mr-2" />
                                    Delete User
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <div className="flex items-center gap-2 text-gray-600">
            <Users className="h-5 w-5 animate-spin" />
            Loading users...
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <div className="text-red-600 mb-4 text-center">
            <h3 className="font-medium mb-2">Failed to load users</h3>
            <p className="text-sm">{error}</p>
          </div>
          <Button onClick={fetchUsers} variant="outline">
            <Users className="h-4 w-4 mr-2" />
            Try Again
          </Button>
        </CardContent>
      </Card>
    )
  }

  const systemUsers = getFilteredUsers("DEFAULT")
  const adUsers = getFilteredUsers("AD")

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            User Management
          </CardTitle>
          <Button onClick={() => router.push("/user-management/create")}>
            <Plus className="h-4 w-4 mr-2" />
            Add System User
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search users by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="Filter by role" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Roles</SelectItem>
              <SelectItem value="USER">User</SelectItem>
              <SelectItem value="ADMIN">Admin</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Tabs defaultValue="system" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="system" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              System Users ({systemUsers.length})
            </TabsTrigger>
            <TabsTrigger value="ad" className="flex items-center gap-2">
              <Shield className="h-4 w-4" />
              Microsoft AD ({adUsers.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="system" className="mt-4">
            {renderUserList("DEFAULT")}
          </TabsContent>

          <TabsContent value="ad" className="mt-4">
            {renderUserList("AD")}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}