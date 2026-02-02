"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Plus, Settings, Trash2, Mail, MessageSquare, Webhook, Menu } from "lucide-react"
import { Sidebar } from "@/components/layout/sidebar"
import { cn } from "@/lib/utils"

export default function TestNotificationsPage() {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  // Mock data for testing
  const channels = [
    {
      id: 1,
      name: "Slack Alerts",
      type: "slack" as const,
      description: "General alerts channel",
      is_active: true,
      created_at: "2024-01-15T10:00:00Z",
      configuration: {},
    },
    {
      id: 2,
      name: "Email Notifications",
      type: "email" as const,
      description: "Critical system alerts",
      is_active: true,
      created_at: "2024-01-10T10:00:00Z",
      configuration: {},
    },
  ]

  const getChannelIcon = (type: string) => {
    switch (type) {
      case "slack":
        return <MessageSquare className="h-5 w-5 text-purple-600" />
      case "gmail":
      case "outlook":
      case "email":
        return <Mail className="h-5 w-5 text-blue-600" />
      case "webhook":
        return <Webhook className="h-5 w-5 text-green-600" />
      default:
        return <Settings className="h-5 w-5 text-gray-600" />
    }
  }

  const getChannelTypeLabel = (type: string) => {
    switch (type) {
      case "slack":
        return "Slack"
      case "gmail":
        return "Gmail"
      case "outlook":
        return "Outlook"
      case "email":
        return "Email"
      case "webhook":
        return "Webhook"
      default:
        return type
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 bg-black bg-opacity-50 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className={cn("lg:pl-64", "flex flex-col min-h-screen")}>
        <header className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="sm" className="lg:hidden" onClick={() => setSidebarOpen(true)}>
                <Menu className="h-5 w-5" />
              </Button>
              <h1 className="text-xl font-semibold">Test Notification Channels</h1>
            </div>
          </div>
        </header>

        <main className="flex-1 p-6">
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Notification Channels</h1>
                <p className="text-gray-600">Manage webhook and email notification channels for jobs and alerts</p>
              </div>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Channel
              </Button>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {channels.map((channel) => (
                <Card key={channel.id} className="hover:shadow-md transition-shadow">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        {getChannelIcon(channel.type)}
                        <CardTitle className="text-lg">{channel.name}</CardTitle>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge variant={channel.is_active ? "default" : "secondary"}>
                          {channel.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div>
                        <Badge variant="outline">{getChannelTypeLabel(channel.type)}</Badge>
                      </div>
                      {channel.description && <p className="text-sm text-gray-600">{channel.description}</p>}
                      <div className="flex items-center justify-between pt-2">
                        <p className="text-xs text-gray-500">
                          Created {new Date(channel.created_at).toLocaleDateString()}
                        </p>
                        <div className="flex items-center space-x-2">
                          <Button size="sm" variant="outline">
                            <Settings className="h-3 w-3" />
                          </Button>
                          <Button size="sm" variant="outline">
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
