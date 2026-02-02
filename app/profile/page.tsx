"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useAuth } from "@/components/providers/auth-provider"
import { User, Shield, Bell, Mail, Calendar, Building2, AlertTriangle, Info, CheckCircle, X } from "lucide-react"

interface UserProfile {
  id: number
  email: string
  name: string
  role: "ADMIN" | "USER"
  usertype: "DEFAULT" | "AD" | "SYSTEM"
  metadata: any
  is_active: boolean
  last_login: string
  created_at: string
  updated_at: string
  clients?: string
}

interface Client {
  uuid: string
  name: string
}

interface Notification {
  id: number
  title: string
  message: string
  type:
    | "info"
    | "warning"
    | "error"
    | "success"
    | "request_assigned"
    | "request_started"
    | "request_progress"
    | "request_completed"
  read: boolean
  action_url?: string
  created_at: string
  request_id?: number
  metadata?: any
}

export default function ProfilePage() {
  const { user } = useAuth()
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [clients, setClients] = useState<Client[]>([])
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [notificationsLoading, setNotificationsLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [activeTab, setActiveTab] = useState("profile")

  useEffect(() => {
    fetchProfileData()
    fetchClients()
    fetchNotifications()
  }, [user])

  const fetchProfileData = async () => {
    try {
      const response = await fetch("/api/profile")
      if (response.ok) {
        const data = await response.json()
        setProfile(data)
      }
    } catch (error) {
      console.error("Failed to fetch profile:", error)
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

  const fetchNotifications = async () => {
    try {
      const response = await fetch("/api/notifications")
      if (response.ok) {
        const data = await response.json()
        setNotifications(data.notifications || [])
      }
    } catch (error) {
      console.error("Failed to fetch notifications:", error)
    } finally {
      setNotificationsLoading(false)
    }
  }

  const markNotificationAsRead = async (notificationId: number) => {
    try {
      const response = await fetch(`/api/notifications/${notificationId}/read`, {
        method: "POST",
      })
      if (response.ok) {
        setNotifications((prev) => prev.map((n) => (n.id === notificationId ? { ...n, is_read: true } : n)))
      }
    } catch (error) {
      console.error("Failed to mark notification as read:", error)
    }
  }

  const markAllNotificationsAsRead = async () => {
    try {
      const response = await fetch("/api/notifications/read-all", {
        method: "POST",
      })
      if (response.ok) {
        setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
      }
    } catch (error) {
      console.error("Failed to mark all notifications as read:", error)
    }
  }

  const handleSaveProfile = async () => {
    if (!profile) return

    try {
      const response = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      })

      if (response.ok) {
        setEditing(false)
        // Show success message
      }
    } catch (error) {
      console.error("Failed to update profile:", error)
    }
  }

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "warning":
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />
      case "error":
        return <X className="h-4 w-4 text-red-500" />
      case "success":
      case "request_completed":
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case "request_assigned":
      case "request_started":
      case "request_progress":
        return <Info className="h-4 w-4 text-blue-500" />
      default:
        return <Info className="h-4 w-4 text-blue-500" />
    }
  }

  const getNotificationColor = (type: string) => {
    switch (type) {
      case "warning":
        return "border-l-yellow-500 bg-yellow-50"
      case "error":
        return "border-l-red-500 bg-red-50"
      case "success":
      case "request_completed":
        return "border-l-green-500 bg-green-50"
      case "request_assigned":
      case "request_started":
      case "request_progress":
        return "border-l-blue-500 bg-blue-50"
      default:
        return "border-l-gray-500 bg-gray-50"
    }
  }

  const getRoleColor = (role: string) => {
    switch (role) {
      case "ADMIN":
        return "bg-red-100 text-red-800"
      case "USER":
        return "bg-blue-100 text-blue-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getUserTypeColor = (userType: string) => {
    switch (userType) {
      case "AD":
        return "bg-purple-100 text-purple-800"
      case "DEFAULT":
        return "bg-green-100 text-green-800"
      case "SYSTEM":
        return "bg-blue-100 text-blue-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const renderADMetadata = (metadata: any) => {
    if (!metadata) return null

    return (
      <div className="space-y-3">
        <h4 className="font-medium text-gray-900">Microsoft AD Information</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
          {metadata.displayName && (
            <div>
              <Label className="text-gray-600">Display Name</Label>
              <p>{metadata.displayName}</p>
            </div>
          )}
          {metadata.department && (
            <div>
              <Label className="text-gray-600">Department</Label>
              <p>{metadata.department}</p>
            </div>
          )}
          {metadata.jobTitle && (
            <div>
              <Label className="text-gray-600">Job Title</Label>
              <p>{metadata.jobTitle}</p>
            </div>
          )}
          {metadata.officeLocation && (
            <div>
              <Label className="text-gray-600">Office Location</Label>
              <p>{metadata.officeLocation}</p>
            </div>
          )}
          {metadata.mobilePhone && (
            <div>
              <Label className="text-gray-600">Mobile Phone</Label>
              <p>{metadata.mobilePhone}</p>
            </div>
          )}
          {metadata.businessPhones && metadata.businessPhones.length > 0 && (
            <div>
              <Label className="text-gray-600">Business Phone</Label>
              <p>{metadata.businessPhones[0]}</p>
            </div>
          )}
        </div>
      </div>
    )
  }

  const getUserClients = () => {
    if (!profile?.clients) return []
    if (profile.clients === "ALL") return clients
    const clientUuids = profile.clients.split(",").filter((uuid) => uuid.trim())
    return clients.filter((client) => clientUuids.includes(client.uuid))
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  const unreadNotifications = notifications.filter((n) => !n.read)

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Profile</h1>
        <p className="text-gray-600 mt-2">Manage your profile and view your notifications</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="profile" className="flex items-center gap-2">
            <User className="h-4 w-4" />
            User Data
          </TabsTrigger>
          <TabsTrigger value="notifications" className="flex items-center gap-2">
            <Bell className="h-4 w-4" />
            Notifications
            {unreadNotifications.length > 0 && (
              <Badge
                variant="destructive"
                className="ml-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs"
              >
                {unreadNotifications.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="space-y-6">
          {profile && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Profile Card */}
              <Card className="lg:col-span-2">
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle>Profile Information</CardTitle>
                    <CardDescription>
                      {profile.usertype === "AD"
                        ? "Your Microsoft AD profile information"
                        : "Update your personal information"}
                    </CardDescription>
                  </div>
                  {profile.usertype === "DEFAULT" && (
                    <Button
                      onClick={() => (editing ? handleSaveProfile() : setEditing(true))}
                      variant={editing ? "default" : "outline"}
                    >
                      {editing ? "Save Changes" : "Edit Profile"}
                    </Button>
                  )}
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center space-x-4">
                    <Avatar className="h-16 w-16">
                      <AvatarFallback className="text-lg">
                        {profile.name
                          ?.split(" ")
                          .map((n) => n[0])
                          .join("") || profile.email[0].toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <h3 className="text-xl font-semibold">{profile.name || profile.email}</h3>
                      <p className="text-gray-600 flex items-center gap-1">
                        <Mail className="h-4 w-4" />
                        {profile.email}
                      </p>
                      <div className="flex gap-2 mt-2">
                        <Badge className={getRoleColor(profile.role)}>{profile.role}</Badge>
                        <Badge className={getUserTypeColor(profile.usertype)}>
                          {profile.usertype === "AD"
                            ? "Microsoft AD"
                            : profile.usertype === "SYSTEM"
                              ? "System User"
                              : "Default User"}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  {profile.usertype === "DEFAULT" ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="email">Email</Label>
                        <Input
                          id="email"
                          type="email"
                          value={profile.email}
                          onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                          disabled={!editing}
                        />
                      </div>
                      <div>
                        <Label htmlFor="name">Full Name</Label>
                        <Input
                          id="name"
                          value={profile.name || ""}
                          onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                          disabled={!editing}
                        />
                      </div>
                    </div>
                  ) : (
                    renderADMetadata(profile.metadata)
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="h-5 w-5" />
                    Permissions & Access
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label className="text-sm font-medium text-gray-600">Role</Label>
                    <Badge className={getRoleColor(profile.role)}>{profile.role}</Badge>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-600">Account Type</Label>
                    <Badge className={getUserTypeColor(profile.usertype)}>
                      {profile.usertype === "AD"
                        ? "Microsoft AD"
                        : profile.usertype === "SYSTEM"
                          ? "System User"
                          : "Default User"}
                    </Badge>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-600 flex items-center gap-1">
                      <Building2 className="h-4 w-4" />
                      Client Access
                    </Label>
                    <div className="space-y-1">
                      {profile.clients === "ALL" ? (
                        <Badge variant="outline">All Clients</Badge>
                      ) : (
                        getUserClients().map((client) => (
                          <Badge key={client.uuid} variant="outline" className="mr-1 mb-1">
                            {client.name}
                          </Badge>
                        ))
                      )}
                    </div>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-600 flex items-center gap-1">
                      <Calendar className="h-4 w-4" />
                      Member Since
                    </Label>
                    <p className="text-sm">{new Date(profile.created_at).toLocaleDateString()}</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        <TabsContent value="notifications" className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="h-5 w-5" />
                  Your Notifications
                </CardTitle>
                <CardDescription>View and manage your personal notifications</CardDescription>
              </div>
              {unreadNotifications.length > 0 && (
                <Button variant="outline" size="sm" onClick={markAllNotificationsAsRead}>
                  Mark All as Read
                </Button>
              )}
            </CardHeader>
            <CardContent>
              {notificationsLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
              ) : notifications.length === 0 ? (
                <div className="text-center py-8">
                  <Bell className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                  <p className="text-gray-500">No notifications yet</p>
                  <p className="text-sm text-gray-400 mt-1">You'll see notifications here when there are updates</p>
                </div>
              ) : (
                <ScrollArea className="h-96">
                  <div className="space-y-2">
                    {notifications.map((notification) => (
                      <div
                        key={notification.id}
                        className={`p-4 border-l-4 cursor-pointer hover:bg-gray-50 transition-colors ${getNotificationColor(
                          notification.type,
                        )} ${!notification.read ? "bg-opacity-100" : "bg-opacity-50"}`}
                        onClick={() => {
                          if (!notification.read) {
                            markNotificationAsRead(notification.id)
                          }
                          if (notification.action_url) {
                            window.location.href = notification.action_url
                          }
                        }}
                      >
                        <div className="flex items-start space-x-3">
                          {getNotificationIcon(notification.type)}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <p
                                className={`text-sm font-medium ${!notification.read ? "text-gray-900" : "text-gray-600"}`}
                              >
                                {notification.title}
                              </p>
                              {!notification.read && <div className="h-2 w-2 bg-blue-500 rounded-full flex-shrink-0" />}
                            </div>
                            <p className={`text-sm mt-1 ${!notification.read ? "text-gray-700" : "text-gray-500"}`}>
                              {notification.message}
                            </p>
                            <div className="flex items-center justify-between mt-2">
                              <p className="text-xs text-gray-400">
                                {new Date(notification.created_at).toLocaleString()}
                              </p>
                              {notification.request_id && (
                                <Badge variant="outline" className="text-xs">
                                  Request #{notification.request_id}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
