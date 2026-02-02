// components/notifications/notification-channel-form.tsx
"use client"

import React, { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Webhook, Mail, MessageSquare, AlertCircle, Loader2 } from "lucide-react"

interface NotificationChannel {
  id?: number
  name: string
  type: "slack" | "webhook" | "email" | "gmail" | "outlook" | "microsoft"
  description?: string
  is_active: boolean
  configuration: Record<string, any>
}

interface NotificationChannelFormProps {
  channel?: NotificationChannel
  onSave: (data: NotificationChannel) => Promise<void>
  onCancel: () => void
}

export function NotificationChannelForm({ channel, onSave, onCancel }: NotificationChannelFormProps) {
  const [formData, setFormData] = useState<NotificationChannel>({
    name: channel?.name || "",
    type: channel?.type || "slack",
    description: channel?.description || "",
    is_active: channel?.is_active ?? true,
    configuration: channel?.configuration || {},
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")

    try {
      // Validate form
      if (!formData.name.trim()) {
        throw new Error("Channel name is required")
      }

      if (!isConfigurationValid(formData.type, formData.configuration)) {
        throw new Error("Please complete all required configuration fields")
      }

      await onSave(formData)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save channel")
    } finally {
      setLoading(false)
    }
  }

  const updateConfiguration = (key: string, value: any) => {
    setFormData({
      ...formData,
      configuration: {
        ...formData.configuration,
        [key]: value,
      },
    })
  }

  const isConfigurationValid = (type: string, config: Record<string, any>): boolean => {
    switch (type) {
      case 'slack':
        return !!config.webhook_url
      case 'webhook':
        return !!config.url
      case 'email':
      case 'gmail':
      case 'outlook':
        return !!config.email && !!config.smtp_server
      case 'microsoft':
        return !!config.webhook_url
      default:
        return true
    }
  }

  const getChannelIcon = (type: string) => {
    switch (type) {
      case 'slack':
        return <MessageSquare className="h-5 w-5 text-purple-600" />
      case 'webhook':
        return <Webhook className="h-5 w-5 text-blue-600" />
      case 'email':
      case 'gmail':
      case 'outlook':
      case 'microsoft':
        return <Mail className="h-5 w-5 text-green-600" />
      default:
        return <MessageSquare className="h-5 w-5 text-gray-600" />
    }
  }

  const renderConfigFields = () => {
    switch (formData.type) {
      case 'slack':
        return (
          <div className="space-y-4">
            <div>
              <Label htmlFor="webhook_url">Slack Webhook URL *</Label>
              <Input
                id="webhook_url"
                placeholder="https://hooks.slack.com/services/..."
                value={formData.configuration.webhook_url || ""}
                onChange={(e) => updateConfiguration("webhook_url", e.target.value)}
                required
              />
              <p className="text-sm text-gray-500 mt-1">
                Create an incoming webhook in your Slack workspace
              </p>
            </div>
            <div>
              <Label htmlFor="channel">Channel (optional)</Label>
              <Input
                id="channel"
                placeholder="#alerts"
                value={formData.configuration.channel || ""}
                onChange={(e) => updateConfiguration("channel", e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="username">Bot Username (optional)</Label>
              <Input
                id="username"
                placeholder="DevOps Bot"
                value={formData.configuration.username || ""}
                onChange={(e) => updateConfiguration("username", e.target.value)}
              />
            </div>
          </div>
        )

      case 'webhook':
        return (
          <div className="space-y-4">
            <div>
              <Label htmlFor="url">Webhook URL *</Label>
              <Input
                id="url"
                placeholder="https://api.example.com/webhooks/alerts"
                value={formData.configuration.url || ""}
                onChange={(e) => updateConfiguration("url", e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="method">HTTP Method</Label>
              <Select
                value={formData.configuration.method || "POST"}
                onValueChange={(value) => updateConfiguration("method", value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="POST">POST</SelectItem>
                  <SelectItem value="PUT">PUT</SelectItem>
                  <SelectItem value="PATCH">PATCH</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="headers">Custom Headers (JSON format)</Label>
              <Textarea
                id="headers"
                placeholder='{"Authorization": "Bearer token", "Content-Type": "application/json"}'
                value={formData.configuration.headers ? JSON.stringify(formData.configuration.headers, null, 2) : ""}
                onChange={(e) => {
                  try {
                    const headers = e.target.value ? JSON.parse(e.target.value) : {}
                    updateConfiguration("headers", headers)
                  } catch {
                    // Invalid JSON, ignore for now
                  }
                }}
              />
              <p className="text-sm text-gray-500 mt-1">
                Optional custom headers in JSON format
              </p>
            </div>
          </div>
        )

      case 'email':
        return (
          <div className="space-y-4">
            <div>
              <Label htmlFor="email">Email Address *</Label>
              <Input
                id="email"
                type="email"
                placeholder="admin@company.com"
                value={formData.configuration.email || ""}
                onChange={(e) => updateConfiguration("email", e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="smtp_server">SMTP Server *</Label>
              <Input
                id="smtp_server"
                placeholder="smtp.gmail.com"
                value={formData.configuration.smtp_server || ""}
                onChange={(e) => updateConfiguration("smtp_server", e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="smtp_port">SMTP Port</Label>
              <Input
                id="smtp_port"
                type="number"
                placeholder="587"
                value={formData.configuration.smtp_port || ""}
                onChange={(e) => updateConfiguration("smtp_port", parseInt(e.target.value) || 587)}
              />
            </div>
            <div>
              <Label htmlFor="smtp_username">SMTP Username (optional)</Label>
              <Input
                id="smtp_username"
                placeholder="username"
                value={formData.configuration.smtp_username || ""}
                onChange={(e) => updateConfiguration("smtp_username", e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="smtp_password">SMTP Password (optional)</Label>
              <Input
                id="smtp_password"
                type="password"
                placeholder="password"
                value={formData.configuration.smtp_password || ""}
                onChange={(e) => updateConfiguration("smtp_password", e.target.value)}
              />
            </div>
          </div>
        )

      case 'gmail':
        return (
          <div className="space-y-4">
            <div>
              <Label htmlFor="email">Gmail Address *</Label>
              <Input
                id="email"
                type="email"
                placeholder="admin@gmail.com"
                value={formData.configuration.email || ""}
                onChange={(e) => updateConfiguration("email", e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="app_password">App Password *</Label>
              <Input
                id="app_password"
                type="password"
                placeholder="16-character app password"
                value={formData.configuration.app_password || ""}
                onChange={(e) => updateConfiguration("app_password", e.target.value)}
                required
              />
              <p className="text-sm text-gray-500 mt-1">
                Generate an app password from your Google Account settings
              </p>
            </div>
            {/* Pre-fill Gmail SMTP settings */}
            {formData.type === 'gmail' && (
              <>
                <Input
                  type="hidden"
                  value={formData.configuration.smtp_server || "smtp.gmail.com"}
                  onChange={() => updateConfiguration("smtp_server", "smtp.gmail.com")}
                />
                <Input
                  type="hidden"
                  value={formData.configuration.smtp_port || 587}
                  onChange={() => updateConfiguration("smtp_port", 587)}
                />
              </>
            )}
          </div>
        )

      case 'outlook':
        return (
          <div className="space-y-4">
            <div>
              <Label htmlFor="email">Outlook Email *</Label>
              <Input
                id="email"
                type="email"
                placeholder="admin@outlook.com"
                value={formData.configuration.email || ""}
                onChange={(e) => updateConfiguration("email", e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="password">Password *</Label>
              <Input
                id="password"
                type="password"
                placeholder="password"
                value={formData.configuration.password || ""}
                onChange={(e) => updateConfiguration("password", e.target.value)}
                required
              />
            </div>
            {/* Pre-fill Outlook SMTP settings */}
            {formData.type === 'outlook' && (
              <>
                <Input
                  type="hidden"
                  value={formData.configuration.smtp_server || "smtp-mail.outlook.com"}
                  onChange={() => updateConfiguration("smtp_server", "smtp-mail.outlook.com")}
                />
                <Input
                  type="hidden"
                  value={formData.configuration.smtp_port || 587}
                  onChange={() => updateConfiguration("smtp_port", 587)}
                />
              </>
            )}
          </div>
        )

      case 'microsoft':
        return (
          <div className="space-y-4">
            <div>
              <Label htmlFor="webhook_url">Teams Webhook URL *</Label>
              <Input
                id="webhook_url"
                placeholder="https://outlook.office.com/webhook/..."
                value={formData.configuration.webhook_url || ""}
                onChange={(e) => updateConfiguration("webhook_url", e.target.value)}
                required
              />
              <p className="text-sm text-gray-500 mt-1">
                Create an incoming webhook connector in your Teams channel
              </p>
            </div>
          </div>
        )

      default:
        return (
          <div className="text-center text-gray-500">
            Select a channel type to see configuration options
          </div>
        )
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
          <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            {getChannelIcon(formData.type)}
            <div>
              <CardTitle>Channel Configuration</CardTitle>
              <CardDescription>Set up your notification channel with the required configuration</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="name">Channel Name *</Label>
                <Input
                  id="name"
                  placeholder="Production Alerts"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div>
                <Label htmlFor="type">Channel Type *</Label>
                <Select
                  value={formData.type}
                  onValueChange={(value: any) =>
                    setFormData({
                      ...formData,
                      type: value,
                      configuration: {},
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="slack">
                      <div className="flex items-center gap-2">
                        <MessageSquare className="h-4 w-4" />
                        Slack
                      </div>
                    </SelectItem>
                    <SelectItem value="webhook">
                      <div className="flex items-center gap-2">
                        <Webhook className="h-4 w-4" />
                        Webhook
                      </div>
                    </SelectItem>
                    <SelectItem value="gmail">
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4" />
                        Gmail
                      </div>
                    </SelectItem>
                    <SelectItem value="outlook">
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4" />
                        Outlook
                      </div>
                    </SelectItem>
                    <SelectItem value="microsoft">
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4" />
                        Microsoft Teams
                      </div>
                    </SelectItem>
                    <SelectItem value="email">
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4" />
                        Email (SMTP)
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="description">Description (optional)</Label>
              <Textarea
                id="description"
                placeholder="Brief description of this notification channel"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="is_active"
                checked={formData.is_active}
                onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
              />
              <Label htmlFor="is_active">Channel is active</Label>
            </div>

            <div className="space-y-4">
              <h3 className="text-lg font-medium">Channel Configuration</h3>
              {renderConfigFields()}
            </div>

            <div className="flex gap-4 pt-4 border-t">
              <Button 
                type="submit" 
                disabled={loading || !isConfigurationValid(formData.type, formData.configuration)}
                className="min-w-[120px]"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  channel ? "Update Channel" : "Create Channel"
                )}
              </Button>
              <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>
                Cancel
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}