"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { 
  ArrowLeft,
  Save,
  Bell,
  Mail,
  MessageSquare,
  Webhook,
  Eye,
  EyeOff,
  Loader2
} from "lucide-react"

interface NotificationChannel {
  id: string
  name: string
  type: "slack" | "webhook" | "email" | "gmail" | "outlook" | "microsoft" | "discord"
  description?: string
  is_active: boolean
  configuration: Record<string, any>
  created_by?: number
  created_by_name?: string
  created_at: string
  updated_at: string
}

interface EditNotificationChannelPageProps {
  params: {
    id: string
  }
}

export default function EditNotificationChannelPage({ params }: EditNotificationChannelPageProps) {
  const router = useRouter()
  const [channel, setChannel] = useState<NotificationChannel | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showSensitiveFields, setShowSensitiveFields] = useState(false)
  
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    is_active: true,
    configuration: {} as Record<string, any>
  })

  const channelId = params.id

  // Fetch channel data
  const fetchChannel = async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch(`/api/notification_channels/${channelId}`)
      
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error("Notification channel not found")
        }
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`)
      }

      const data = await response.json()
      
      if (data.success !== false && data.channel) {
        setChannel(data.channel)
        setFormData({
          name: data.channel.name,
          description: data.channel.description || "",
          is_active: data.channel.is_active,
          configuration: data.channel.configuration || {}
        })
      } else {
        throw new Error(data.error || "Failed to fetch notification channel")
      }
    } catch (err) {
      console.error("Error fetching notification channel:", err)
      setError(err instanceof Error ? err.message : "Failed to fetch notification channel")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (channelId) {
      fetchChannel()
    }
  }, [channelId])

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)

    try {
      // Validate required fields
      if (!formData.name.trim()) {
        throw new Error("Channel name is required")
      }

      // Validate configuration based on type
      const configValidation = validateConfiguration(channel?.type || "", formData.configuration)
      if (configValidation.error) {
        throw new Error(configValidation.error)
      }

      const response = await fetch(`/api/notification_channels/${channelId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          name: formData.name.trim(),
          description: formData.description.trim() || null,
          is_active: formData.is_active,
          configuration: formData.configuration
        })
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || "Failed to update notification channel")
      }

      const result = await response.json()
      
      if (result.success !== false) {
        // Success - redirect to channel details or list
        router.push(`/notification_channels/${channelId}`)
      } else {
        throw new Error(result.error || "Failed to update notification channel")
      }
    } catch (err) {
      console.error("Error updating notification channel:", err)
      setError(err instanceof Error ? err.message : "Failed to update notification channel")
    } finally {
      setSaving(false)
    }
  }

  // Validate configuration based on channel type
  const validateConfiguration = (type: string, config: Record<string, any>) => {
    switch (type) {
      case "slack":
        if (!config.webhook_url || !config.webhook_url.includes("hooks.slack.com")) {
          return { error: "Valid Slack webhook URL is required" }
        }
        break
      case "email":
      case "gmail":
      case "outlook":
        if (!config.email || !config.email.includes("@")) {
          return { error: "Valid email address is required" }
        }
        break
      case "webhook":
        if (!config.url || !config.url.startsWith("http")) {
          return { error: "Valid webhook URL is required" }
        }
        break
      case "microsoft":
        if (!config.webhook_url || !config.webhook_url.includes("office.com")) {
          return { error: "Valid Microsoft Teams webhook URL is required" }
        }
        break
      case "discord":
        if (!config.webhook_url || !config.webhook_url.includes("discord.com")) {
          return { error: "Valid Discord webhook URL is required" }
        }
        break
    }
    return { error: null }
  }

  // Handle input changes
  const handleInputChange = (field: keyof typeof formData, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  // Handle configuration field changes
  const handleConfigChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      configuration: {
        ...prev.configuration,
        [field]: value
      }
    }))
  }

  // Get channel type icon
  const getChannelIcon = (type: string) => {
    switch (type) {
      case "slack":
      case "microsoft":
      case "discord":
        return MessageSquare
      case "email":
      case "gmail":
      case "outlook":
        return Mail
      case "webhook":
        return Webhook
      default:
        return Bell
    }
  }

  // Render configuration fields based on channel type
  const renderConfigurationFields = () => {
    if (!channel) return null

    const config = formData.configuration

    switch (channel.type) {
      case "slack":
        return (
          <>
            <div className="space-y-2">
              <Label htmlFor="webhook_url">Slack Webhook URL *</Label>
              <Input
                id="webhook_url"
                type="url"
                placeholder="https://hooks.slack.com/services/..."
                value={config.webhook_url || ""}
                onChange={(e) => handleConfigChange("webhook_url", e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="channel">Channel (optional)</Label>
              <Input
                id="channel"
                placeholder="#alerts"
                value={config.channel || ""}
                onChange={(e) => handleConfigChange("channel", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="username">Bot Username (optional)</Label>
              <Input
                id="username"
                placeholder="DevOps Bot"
                value={config.username || ""}
                onChange={(e) => handleConfigChange("username", e.target.value)}
              />
            </div>
          </>
        )

      case "email":
      case "gmail":
      case "outlook":
        return (
          <>
            <div className="space-y-2">
              <Label htmlFor="email">Email Address *</Label>
              <Input
                id="email"
                type="email"
                placeholder="admin@company.com"
                value={config.email || ""}
                onChange={(e) => handleConfigChange("email", e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="smtp_server">SMTP Server (optional)</Label>
              <Input
                id="smtp_server"
                placeholder="smtp.gmail.com"
                value={config.smtp_server || ""}
                onChange={(e) => handleConfigChange("smtp_server", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="smtp_port">SMTP Port (optional)</Label>
              <Input
                id="smtp_port"
                type="number"
                placeholder="587"
                value={config.smtp_port || ""}
                onChange={(e) => handleConfigChange("smtp_port", parseInt(e.target.value) || "")}
              />
            </div>
            {showSensitiveFields && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="smtp_username">SMTP Username (optional)</Label>
                  <Input
                    id="smtp_username"
                    placeholder="username"
                    value={config.smtp_username || ""}
                    onChange={(e) => handleConfigChange("smtp_username", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="smtp_password">SMTP Password (optional)</Label>
                  <Input
                    id="smtp_password"
                    type="password"
                    placeholder="••••••••"
                    value={config.smtp_password || ""}
                    onChange={(e) => handleConfigChange("smtp_password", e.target.value)}
                  />
                </div>
              </>
            )}
          </>
        )

      case "webhook":
        return (
          <>
            <div className="space-y-2">
              <Label htmlFor="url">Webhook URL *</Label>
              <Input
                id="url"
                type="url"
                placeholder="https://api.company.com/webhooks/notifications"
                value={config.url || ""}
                onChange={(e) => handleConfigChange("url", e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="method">HTTP Method</Label>
              <select
                id="method"
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={config.method || "POST"}
                onChange={(e) => handleConfigChange("method", e.target.value)}
              >
                <option value="POST">POST</option>
                <option value="PUT">PUT</option>
                <option value="PATCH">PATCH</option>
              </select>
            </div>
            {showSensitiveFields && (
              <div className="space-y-2">
                <Label htmlFor="auth_header">Authorization Header (optional)</Label>
                <Input
                  id="auth_header"
                  placeholder="Bearer token123"
                  value={config.auth_header || ""}
                  onChange={(e) => handleConfigChange("auth_header", e.target.value)}
                />
              </div>
            )}
          </>
        )

      case "microsoft":
        return (
          <>
            <div className="space-y-2">
              <Label htmlFor="webhook_url">Teams Webhook URL *</Label>
              <Input
                id="webhook_url"
                type="url"
                placeholder="https://outlook.office.com/webhook/..."
                value={config.webhook_url || ""}
                onChange={(e) => handleConfigChange("webhook_url", e.target.value)}
                required
              />
            </div>
          </>
        )

      case "discord":
        return (
          <>
            <div className="space-y-2">
              <Label htmlFor="webhook_url">Discord Webhook URL *</Label>
              <Input
                id="webhook_url"
                type="url"
                placeholder="https://discord.com/api/webhooks/..."
                value={config.webhook_url || ""}
                onChange={(e) => handleConfigChange("webhook_url", e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="username">Bot Username (optional)</Label>
              <Input
                id="username"
                placeholder="DevOps Bot"
                value={config.username || ""}
                onChange={(e) => handleConfigChange("username", e.target.value)}
              />
            </div>
          </>
        )

      default:
        return (
          <div className="text-sm text-gray-500">
            No specific configuration fields for this channel type.
          </div>
        )
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6 max-w-4xl">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-gray-500" />
          <span className="ml-2 text-gray-500">Loading notification channel...</span>
        </div>
      </div>
    )
  }

  if (error && !channel) {
    return (
      <div className="container mx-auto p-6 max-w-4xl">
        <div className="text-center py-12">
          <Bell className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Channel Not Found</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <Link href="/notification_channels">
            <Button variant="outline">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Channels
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  if (!channel) {
    return null
  }

  const IconComponent = getChannelIcon(channel.type)

  return (
    <div className="container mx-auto p-6 max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/notification_channels">
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Channels
          </Button>
        </Link>
        <div className="flex items-center gap-3">
          <IconComponent className="h-6 w-6 text-gray-600" />
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Edit Notification Channel</h1>
            <p className="text-gray-600">Update your {channel.type} notification channel settings</p>
          </div>
        </div>
      </div>

      {/* Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <IconComponent className="h-5 w-5" />
            Channel Configuration
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Error Display */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-md p-4">
                <div className="text-red-800 text-sm">{error}</div>
              </div>
            )}

            {/* Basic Settings */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-gray-900">Basic Settings</h3>
              
              <div className="space-y-2">
                <Label htmlFor="name">Channel Name *</Label>
                <Input
                  id="name"
                  placeholder="My Notification Channel"
                  value={formData.name}
                  onChange={(e) => handleInputChange("name", e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Optional description for this notification channel"
                  value={formData.description}
                  onChange={(e) => handleInputChange("description", e.target.value)}
                  rows={3}
                />
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="is_active"
                  checked={formData.is_active}
                  onCheckedChange={(checked) => handleInputChange("is_active", checked)}
                />
                <Label htmlFor="is_active">Channel is active</Label>
              </div>
            </div>

            {/* Configuration Settings */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium text-gray-900">
                  {channel.type.charAt(0).toUpperCase() + channel.type.slice(1)} Configuration
                </h3>
                {(channel.type === "email" || channel.type === "gmail" || channel.type === "outlook" || channel.type === "webhook") && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowSensitiveFields(!showSensitiveFields)}
                  >
                    {showSensitiveFields ? (
                      <>
                        <EyeOff className="h-4 w-4 mr-2" />
                        Hide Sensitive
                      </>
                    ) : (
                      <>
                        <Eye className="h-4 w-4 mr-2" />
                        Show Sensitive
                      </>
                    )}
                  </Button>
                )}
              </div>
              
              <div className="space-y-4">
                {renderConfigurationFields()}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-4 border-t">
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Save Changes
                  </>
                )}
              </Button>
              <Link href={`/notification_channels/${channelId}`}>
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}