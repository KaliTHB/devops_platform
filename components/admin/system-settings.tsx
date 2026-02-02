"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import {
  Settings,
  Save,
  Mail,
  TestTube,
  Play,
  Trash2,
  CheckCircle,
  XCircle,
  Clock,
  Database,
  Download,
  FileText,
  Cog,
  Eye,
  EyeOff,
} from "lucide-react"
import { Textarea } from "@/components/ui/textarea"
import { RetentionSettings } from "@/components/admin/retention-settings"
import { ScrollArea } from "@/components/ui/scroll-area"

interface AppConfig {
  key: string
  value: string
  description?: string
  created_at?: string
  updated_at?: string
}

export function SystemSettings() {
  const [isLoading, setIsLoading] = useState(false)
  const [saveMessage, setSaveMessage] = useState("")
  const [isExportingManual, setIsExportingManual] = useState(false)
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [appConfigs, setAppConfigs] = useState<AppConfig[]>([])
  const [configsLoading, setConfigsLoading] = useState(false)
  const [showSensitiveValues, setShowSensitiveValues] = useState(false)

  const [configs, setConfigs] = useState<Record<string, any>>({
    // General Settings
    app_name: "SSH Tunnel Management Platform",
    app_description: "DevOps platform for managing SSH tunnels and automation",
    timezone: "UTC",
    date_format: "YYYY-MM-DD",
    time_format: "24h",
    default_language: "en",
    maintenance_mode: false,
    registration_enabled: true,
    max_users_per_client: 50,
    session_timeout: 30,
    max_login_attempts: 5,
    lockout_duration: 15,

    // Security Settings
    security_enforce_https: true,
    security_require_strong_passwords: true,
    security_enable_two_factor: false,
    security_password_min_length: 8,
    security_password_expiry: 90,
    security_audit_logging: true,
    security_ip_whitelist: "",
    security_max_file_upload_size: 10,
    security_allowed_file_types: "jpg,jpeg,png,pdf,doc,docx,txt",

    // Notification Settings
    notifications_enable_email: true,
    notifications_enable_slack: false,
    notifications_enable_webhook: false,
    notifications_notify_job_failure: true,
    notifications_notify_agent_disconnect: true,
    notifications_notify_system_errors: true,
    notifications_digest_frequency: "daily",
    notifications_quiet_hours_start: "22:00",
    notifications_quiet_hours_end: "08:00",

    // Email Configuration
    email_provider: "none",
    email_from_email: "",
    email_from_name: "",
    email_host: "",
    email_port: "587",
    email_username: "",
    email_password: "",
    email_secure: true,
    email_client_id: "",
    email_client_secret: "",
    email_refresh_token: "",
  })

  const [testDataState, setTestDataState] = useState({
    isInserting: false,
    isCleaning: false,
    isTesting: false,
    insertMessage: "",
    cleanupMessage: "",
    testResults: null as any,
    cleanupOptions: {
      clients: true,
      agents: true,
      jobs: true,
      schedules: true,
      notifications: true,
      heartbeats: true,
      activityLogs: true,
    },
  })

  useEffect(() => {
    loadAllConfigs()
    loadCurrentUser()
    loadAppConfigs()
  }, [])

  const loadCurrentUser = async () => {
    // Added function to load current user
    try {
      const response = await fetch("/api/auth/me")
      const result = await response.json()
      if (result.success) {
        setCurrentUser(result.user)
      }
    } catch (error) {
      console.error("Failed to load current user:", error)
    }
  }

  const loadAllConfigs = async () => {
    try {
      setIsLoading(true)
      const response = await fetch("/api/settings/app")
      const result = await response.json()

      if (result.success && result.configs) {
        setConfigs((prev) => ({ ...prev, ...result.configs }))
        setSaveMessage("")
      } else {
        setSaveMessage("Failed to load configurations")
      }
    } catch (error) {
      console.error("Failed to load configurations:", error)
      setSaveMessage("Error loading configurations")
    } finally {
      setIsLoading(false)
    }
  }

  const loadAppConfigs = async () => {
    setConfigsLoading(true)
    try {
      const response = await fetch("/api/config/app-configs")
      const result = await response.json()

      if (result.success) {
        setAppConfigs(result.configs || [])
      } else {
        console.error("Failed to load app configs:", result.error)
      }
    } catch (error) {
      console.error("Error loading app configs:", error)
    } finally {
      setConfigsLoading(false)
    }
  }

  const isSensitiveValue = (key: string) => {
    const sensitiveKeys = [
      "password",
      "secret",
      "key",
      "token",
      "auth",
      "credential",
      "database_url",
      "connection_string",
      "private_key",
      "api_key",
      "jwt_secret",
      "encryption_key",
      "oauth_secret",
      "webhook_secret",
    ]

    const lowerKey = key.toLowerCase()
    return sensitiveKeys.some((sensitiveKey) => lowerKey.includes(sensitiveKey))
  }

  const formatConfigValue = (config: AppConfig) => {
    if (isSensitiveValue(config.key) && !showSensitiveValues) {
      return config.value // Already masked from API
    }

    // Format boolean values
    if (config.value === "true" || config.value === "false") {
      return <Badge variant={config.value === "true" ? "default" : "secondary"}>{config.value}</Badge>
    }

    // Format JSON values
    try {
      const parsed = JSON.parse(config.value)
      if (typeof parsed === "object") {
        return <pre className="text-xs bg-gray-50 p-2 rounded overflow-x-auto">{JSON.stringify(parsed, null, 2)}</pre>
      }
    } catch {
      // Not JSON, continue with regular formatting
    }

    return config.value
  }

  const handleSaveConfigs = async (configSection: string) => {
    setIsLoading(true)
    setSaveMessage("")
    try {
      const response = await fetch("/api/settings/app", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ configs }),
      })

      const result = await response.json()

      if (result.success) {
        setSaveMessage(`${configSection} settings saved successfully!`)
        await loadAllConfigs()
      } else {
        setSaveMessage(`Failed to save: ${result.error}`)
      }
    } catch (error) {
      console.error(`Failed to save ${configSection} settings:`, error)
      setSaveMessage(`Failed to save ${configSection} settings`)
    } finally {
      setIsLoading(false)
    }
  }

  const updateConfig = (key: string, value: any) => {
    setConfigs((prev) => ({ ...prev, [key]: value }))
    setSaveMessage("")
  }

  const handleInsertTestData = async () => {
    setTestDataState((prev) => ({ ...prev, isInserting: true, insertMessage: "" }))
    try {
      const response = await fetch("/api/test-data/insert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      })
      const result = await response.json()

      setTestDataState((prev) => ({
        ...prev,
        insertMessage: result.success ? "Test data inserted successfully!" : `Failed: ${result.error}`,
      }))
    } catch (error) {
      setTestDataState((prev) => ({
        ...prev,
        insertMessage: `Error: ${error instanceof Error ? error.message : "Unknown error"}`,
      }))
    } finally {
      setTestDataState((prev) => ({ ...prev, isInserting: false }))
    }
  }

  const handleCleanupTestData = async (selective = false) => {
    setTestDataState((prev) => ({ ...prev, isCleaning: true, cleanupMessage: "" }))
    try {
      const endpoint = selective ? "/api/test-data/selective-cleanup" : "/api/test-data/cleanup"
      const body = selective ? { options: testDataState.cleanupOptions } : {}

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
      const result = await response.json()

      setTestDataState((prev) => ({
        ...prev,
        cleanupMessage: result.success
          ? `Cleanup completed! ${
              selective
                ? `Removed: ${Object.entries(result.results || {})
                    .map(([k, v]) => `${k}: ${v}`)
                    .join(", ")}`
                : "All test data removed"
            }`
          : `Failed: ${result.error}`,
      }))
    } catch (error) {
      setTestDataState((prev) => ({
        ...prev,
        cleanupMessage: `Error: ${error instanceof Error ? error.message : "Unknown error"}`,
      }))
    } finally {
      setTestDataState((prev) => ({ ...prev, isCleaning: false }))
    }
  }

  const handleRunPageTests = async (fullSuite = false) => {
    setTestDataState((prev) => ({ ...prev, isTesting: true, testResults: null }))
    try {
      const baseUrl = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000"

      const response = await fetch("/api/test-data/test-pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullSuite, baseUrl }),
      })
      const result = await response.json()

      setTestDataState((prev) => ({ ...prev, testResults: result }))
    } catch (error) {
      setTestDataState((prev) => ({
        ...prev,
        testResults: {
          success: false,
          error: error instanceof Error ? error.message : "Unknown error",
        },
      }))
    } finally {
      setTestDataState((prev) => ({ ...prev, isTesting: false }))
    }
  }

  const updateCleanupOption = (key: string, value: boolean) => {
    setTestDataState((prev) => ({
      ...prev,
      cleanupOptions: { ...prev.cleanupOptions, [key]: value },
    }))
  }

  const handleExportUserManual = async () => {
    // Added function to export user manual
    setIsExportingManual(true)
    try {
      const response = await fetch("/api/settings/export-manual", {
        method: "GET",
      })

      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement("a")
        a.href = url
        a.download = "DevOps-Platform-User-Manual.pdf"
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
        setSaveMessage("User manual exported successfully!")
      } else {
        setSaveMessage("Failed to export user manual")
      }
    } catch (error) {
      console.error("Failed to export user manual:", error)
      setSaveMessage("Error exporting user manual")
    } finally {
      setIsExportingManual(false)
    }
  }

  const isDefaultAdmin = currentUser?.username === "admin" && currentUser?.usertype === "ADMIN" // Check if current user is default admin

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            System Settings
          </CardTitle>
          <CardDescription>Configure platform settings and manage development tools</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="configuration" className="w-full">
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="configuration">Configuration</TabsTrigger>
              <TabsTrigger value="retention">Data Retention</TabsTrigger>
              <TabsTrigger value="initialization">Initialization</TabsTrigger>
              <TabsTrigger value="app-configs">App Configs</TabsTrigger>
              {isDefaultAdmin && <TabsTrigger value="documentation">Documentation</TabsTrigger>}
            </TabsList>

            <TabsContent value="configuration" className="space-y-6">
              {saveMessage && (
                <Alert
                  className={
                    saveMessage.includes("Failed") || saveMessage.includes("Error")
                      ? "border-red-200 bg-red-50"
                      : "border-green-200 bg-green-50"
                  }
                >
                  <AlertDescription
                    className={
                      saveMessage.includes("Failed") || saveMessage.includes("Error")
                        ? "text-red-800"
                        : "text-green-800"
                    }
                  >
                    {saveMessage}
                  </AlertDescription>
                </Alert>
              )}

              <Tabs defaultValue="general" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="general">General</TabsTrigger>
                  <TabsTrigger value="email">Email</TabsTrigger>
                  <TabsTrigger value="notifications">Notifications</TabsTrigger>
                </TabsList>

                <TabsContent value="general" className="space-y-4">
                  <Alert>
                    <Settings className="h-4 w-4" />
                    <AlertDescription>
                      Configure basic application settings that affect the overall platform behavior.
                    </AlertDescription>
                  </Alert>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-lg">Application Identity</CardTitle>
                        <CardDescription>Basic information about your platform instance.</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="app_name">Application Name</Label>
                          <Input
                            id="app_name"
                            value={configs.app_name || ""}
                            onChange={(e) => updateConfig("app_name", e.target.value)}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="app_description">Application Description</Label>
                          <Textarea
                            id="app_description"
                            value={configs.app_description || ""}
                            onChange={(e) => updateConfig("app_description", e.target.value)}
                            rows={3}
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="timezone">Timezone</Label>
                            <Select value={configs.timezone} onValueChange={(value) => updateConfig("timezone", value)}>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="UTC">UTC</SelectItem>
                                <SelectItem value="America/New_York">Eastern Time</SelectItem>
                                <SelectItem value="America/Chicago">Central Time</SelectItem>
                                <SelectItem value="America/Denver">Mountain Time</SelectItem>
                                <SelectItem value="America/Los_Angeles">Pacific Time</SelectItem>
                                <SelectItem value="Europe/London">London</SelectItem>
                                <SelectItem value="Europe/Paris">Paris</SelectItem>
                                <SelectItem value="Asia/Tokyo">Tokyo</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="timeFormat">Time Format</Label>
                            <Select
                              value={configs.time_format}
                              onValueChange={(value) => updateConfig("time_format", value)}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="12h">12 Hour</SelectItem>
                                <SelectItem value="24h">24 Hour</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle className="text-lg">User Management</CardTitle>
                        <CardDescription>Configure user registration and session settings.</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <Label htmlFor="registrationEnabled">User Registration</Label>
                            <p className="text-sm text-gray-600">Allow new users to register</p>
                          </div>
                          <Switch
                            id="registrationEnabled"
                            checked={configs.registration_enabled || false}
                            onCheckedChange={(checked) => updateConfig("registration_enabled", checked)}
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <div>
                            <Label htmlFor="maintenance_mode">Maintenance Mode</Label>
                            <p className="text-sm text-gray-600">Restrict access to administrators only</p>
                          </div>
                          <Switch
                            id="maintenance_mode"
                            checked={configs.maintenance_mode || false}
                            onCheckedChange={(checked) => updateConfig("maintenance_mode", checked)}
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="max_users_per_client">Max Users per Client</Label>
                            <Input
                              id="max_users_per_client"
                              type="number"
                              value={configs.max_users_per_client || 50}
                              onChange={(e) => updateConfig("max_users_per_client", Number.parseInt(e.target.value))}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="session_timeout">Session Timeout (minutes)</Label>
                            <Input
                              id="session_timeout"
                              type="number"
                              value={configs.session_timeout || 30}
                              onChange={(e) => updateConfig("session_timeout", Number.parseInt(e.target.value))}
                            />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  <div className="flex justify-end">
                    <Button onClick={() => handleSaveConfigs("general")} disabled={isLoading}>
                      <Save className="h-4 w-4 mr-2" />
                      {isLoading ? "Saving..." : "Save General Settings"}
                    </Button>
                  </div>
                </TabsContent>

                <TabsContent value="email">
                  <Card>
                    <CardHeader>
                      <CardTitle>Email Configuration</CardTitle>
                      <CardDescription>
                        Configure email settings for notifications and system communications
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="email_provider">Email Provider</Label>
                        <Select
                          value={configs.email_provider}
                          onValueChange={(value) => updateConfig("email_provider", value)}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">None</SelectItem>
                            <SelectItem value="smtp">Custom SMTP</SelectItem>
                            <SelectItem value="gmail">Gmail OAuth</SelectItem>
                            <SelectItem value="outlook">Outlook OAuth</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {configs.email_provider !== "none" && (
                        <>
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label htmlFor="email_from_email">From Email</Label>
                              <Input
                                id="email_from_email"
                                type="email"
                                value={configs.email_from_email || ""}
                                onChange={(e) => updateConfig("email_from_email", e.target.value)}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="email_from_name">From Name</Label>
                              <Input
                                id="email_from_name"
                                value={configs.email_from_name || ""}
                                onChange={(e) => updateConfig("email_from_name", e.target.value)}
                              />
                            </div>
                          </div>

                          {configs.email_provider === "smtp" && (
                            <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-2">
                                <Label htmlFor="email_host">SMTP Host</Label>
                                <Input
                                  id="email_host"
                                  value={configs.email_host || ""}
                                  onChange={(e) => updateConfig("email_host", e.target.value)}
                                />
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="email_port">SMTP Port</Label>
                                <Input
                                  id="email_port"
                                  value={configs.email_port || "587"}
                                  onChange={(e) => updateConfig("email_port", e.target.value)}
                                />
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="email_username">Username</Label>
                                <Input
                                  id="email_username"
                                  value={configs.email_username || ""}
                                  onChange={(e) => updateConfig("email_username", e.target.value)}
                                />
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="email_password">Password</Label>
                                <Input
                                  id="email_password"
                                  type="password"
                                  value={configs.email_password || ""}
                                  onChange={(e) => updateConfig("email_password", e.target.value)}
                                  placeholder={configs.email_password ? "••••••••" : "Enter password"}
                                />
                                <p className="text-xs text-gray-500">Password is encrypted when saved</p>
                              </div>
                            </div>
                          )}

                          {(configs.email_provider === "gmail" || configs.email_provider === "outlook") && (
                            <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-2">
                                <Label htmlFor="email_client_id">Client ID</Label>
                                <Input
                                  id="email_client_id"
                                  value={configs.email_client_id || ""}
                                  onChange={(e) => updateConfig("email_client_id", e.target.value)}
                                  placeholder="OAuth Client ID"
                                />
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="email_client_secret">Client Secret</Label>
                                <Input
                                  id="email_client_secret"
                                  type="password"
                                  value={configs.email_client_secret || ""}
                                  onChange={(e) => updateConfig("email_client_secret", e.target.value)}
                                  placeholder={configs.email_client_secret ? "••••••••" : "Enter client secret"}
                                />
                                <p className="text-xs text-gray-500">Client secret is encrypted when saved</p>
                              </div>
                            </div>
                          )}
                        </>
                      )}
                    </CardContent>
                    <CardFooter>
                      <Button onClick={() => handleSaveConfigs("Email")} disabled={isLoading}>
                        <Save className="h-4 w-4 mr-2" />
                        {isLoading ? "Saving..." : "Save Email Settings"}
                      </Button>
                    </CardFooter>
                  </Card>
                </TabsContent>

                <TabsContent value="notifications" className="space-y-4">
                  <Alert>
                    <Mail className="h-4 w-4" />
                    <AlertDescription>
                      Configure when and how the system sends notifications to users and administrators.
                    </AlertDescription>
                  </Alert>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Notification Preferences</CardTitle>
                      <CardDescription>
                        Control which events trigger notifications and delivery methods.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-4">
                          <h4 className="font-medium">Event Notifications</h4>
                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <Label htmlFor="notifyOnJobFailure">Job Failures</Label>
                              <Switch
                                id="notifyOnJobFailure"
                                checked={configs.notifications_notify_job_failure}
                                onCheckedChange={(checked) => updateConfig("notifications_notify_job_failure", checked)}
                              />
                            </div>
                            <div className="flex items-center justify-between">
                              <Label htmlFor="notifyOnAgentDisconnect">Agent Disconnections</Label>
                              <Switch
                                id="notifyOnAgentDisconnect"
                                checked={configs.notifications_notify_agent_disconnect}
                                onCheckedChange={(checked) =>
                                  updateConfig("notifications_notify_agent_disconnect", checked)
                                }
                              />
                            </div>
                            <div className="flex items-center justify-between">
                              <Label htmlFor="notifyOnSystemErrors">System Errors</Label>
                              <Switch
                                id="notifyOnSystemErrors"
                                checked={configs.notifications_notify_system_errors}
                                onCheckedChange={(checked) =>
                                  updateConfig("notifications_notify_system_errors", checked)
                                }
                              />
                            </div>
                          </div>
                        </div>

                        <div className="space-y-4">
                          <h4 className="font-medium">Delivery Settings</h4>
                          <div className="space-y-3">
                            <div className="space-y-2">
                              <Label htmlFor="digestFrequency">Digest Frequency</Label>
                              <Select
                                value={configs.notifications_digest_frequency}
                                onValueChange={(value) => updateConfig("notifications_digest_frequency", value)}
                              >
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="never">Never</SelectItem>
                                  <SelectItem value="daily">Daily</SelectItem>
                                  <SelectItem value="weekly">Weekly</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div className="space-y-2">
                                <Label htmlFor="quietHoursStart">Quiet Hours Start</Label>
                                <Input
                                  id="quietHoursStart"
                                  type="time"
                                  value={configs.notifications_quiet_hours_start}
                                  onChange={(e) => updateConfig("notifications_quiet_hours_start", e.target.value)}
                                />
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="quietHoursEnd">Quiet Hours End</Label>
                                <Input
                                  id="quietHoursEnd"
                                  type="time"
                                  value={configs.notifications_quiet_hours_end}
                                  onChange={(e) => updateConfig("notifications_quiet_hours_end", e.target.value)}
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <div className="flex justify-end">
                    <Button onClick={() => handleSaveConfigs("notifications")} disabled={isLoading}>
                      <Save className="h-4 w-4 mr-2" />
                      {isLoading ? "Saving..." : "Save Notification Settings"}
                    </Button>
                  </div>
                </TabsContent>
              </Tabs>
            </TabsContent>

            <TabsContent value="retention" className="space-y-6">
              <RetentionSettings />
            </TabsContent>

            <TabsContent value="initialization" className="space-y-6">
              <Alert>
                <Database className="h-4 w-4" />
                <AlertDescription>
                  App testing tools for development and QA purposes. Use with caution in production environments.
                </AlertDescription>
              </Alert>

              <Tabs defaultValue="testdata" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="testdata">Test Data Management</TabsTrigger>
                  <TabsTrigger value="testing">Page Testing</TabsTrigger>
                </TabsList>

                <TabsContent value="testdata" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Test Data Management</CardTitle>
                      <CardDescription>
                        Insert or remove test data for development and testing purposes.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="font-medium">Insert Test Data</h4>
                            <p className="text-sm text-gray-600">Add 10 sample records to all tables</p>
                          </div>
                          <Button onClick={handleInsertTestData} disabled={testDataState.isInserting} size="sm">
                            <Play className="h-4 w-4 mr-2" />
                            {testDataState.isInserting ? "Inserting..." : "Insert Data"}
                          </Button>
                        </div>

                        {testDataState.insertMessage && (
                          <Alert
                            className={
                              testDataState.insertMessage.includes("Failed")
                                ? "border-red-200 bg-red-50"
                                : "border-green-200 bg-green-50"
                            }
                          >
                            <AlertDescription
                              className={
                                testDataState.insertMessage.includes("Failed") ? "text-red-800" : "text-green-800"
                              }
                            >
                              {testDataState.insertMessage}
                            </AlertDescription>
                          </Alert>
                        )}

                        <div className="border-t pt-3">
                          <div className="flex items-center justify-between mb-3">
                            <div>
                              <h4 className="font-medium">Cleanup Test Data</h4>
                              <p className="text-sm text-gray-600">Remove test data from database</p>
                            </div>
                            <div className="flex gap-2">
                              <Button
                                onClick={() => handleCleanupTestData(true)}
                                disabled={testDataState.isCleaning}
                                variant="outline"
                                size="sm"
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Selective
                              </Button>
                              <Button
                                onClick={() => handleCleanupTestData(false)}
                                disabled={testDataState.isCleaning}
                                variant="destructive"
                                size="sm"
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                {testDataState.isCleaning ? "Cleaning..." : "Clean All"}
                              </Button>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2 mb-3">
                            {Object.entries(testDataState.cleanupOptions).map(([key, value]) => (
                              <div key={key} className="flex items-center space-x-2">
                                <Switch
                                  id={key}
                                  checked={value}
                                  onCheckedChange={(checked) => updateCleanupOption(key, checked)}
                                />
                                <Label htmlFor={key} className="text-sm capitalize">
                                  {key}
                                </Label>
                              </div>
                            ))}
                          </div>

                          {testDataState.cleanupMessage && (
                            <Alert
                              className={
                                testDataState.cleanupMessage.includes("Failed")
                                  ? "border-red-200 bg-red-50"
                                  : "border-green-200 bg-green-50"
                              }
                            >
                              <AlertDescription
                                className={
                                  testDataState.cleanupMessage.includes("Failed") ? "text-red-800" : "text-green-800"
                                }
                              >
                                {testDataState.cleanupMessage}
                              </AlertDescription>
                            </Alert>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="testing" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Page Testing</CardTitle>
                      <CardDescription>
                        Test all pages with dynamic data to ensure everything works correctly.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="font-medium">Run Page Tests</h4>
                            <p className="text-sm text-gray-600">Test all pages and API endpoints</p>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              onClick={() => handleRunPageTests(false)}
                              disabled={testDataState.isTesting}
                              variant="outline"
                              size="sm"
                            >
                              <Play className="h-4 w-4 mr-2" />
                              Quick Test
                            </Button>
                            <Button
                              onClick={() => handleRunPageTests(true)}
                              disabled={testDataState.isTesting}
                              size="sm"
                            >
                              <TestTube className="h-4 w-4 mr-2" />
                              {testDataState.isTesting ? "Testing..." : "Full Suite"}
                            </Button>
                          </div>
                        </div>

                        {testDataState.testResults && (
                          <div className="space-y-3">
                            <div className="flex items-center gap-2">
                              {testDataState.testResults.success ? (
                                <CheckCircle className="h-5 w-5 text-green-600" />
                              ) : (
                                <XCircle className="h-5 w-5 text-red-600" />
                              )}
                              <span className="font-medium">
                                Test Results {testDataState.testResults.success ? "Passed" : "Failed"}
                              </span>
                            </div>

                            {testDataState.testResults.summary && (
                              <div className="grid grid-cols-2 gap-4 text-sm">
                                <div className="space-y-1">
                                  <div className="flex justify-between">
                                    <span>Pages:</span>
                                    <Badge variant="outline">
                                      {testDataState.testResults.summary.passedPages}/
                                      {testDataState.testResults.summary.totalPages}
                                    </Badge>
                                  </div>
                                  <div className="flex justify-between">
                                    <span>APIs:</span>
                                    <Badge variant="outline">
                                      {testDataState.testResults.summary.passedApis}/
                                      {testDataState.testResults.summary.totalApiEndpoints}
                                    </Badge>
                                  </div>
                                </div>
                                <div className="space-y-1">
                                  <div className="flex justify-between">
                                    <span>Success Rate:</span>
                                    <Badge
                                      className={
                                        testDataState.testResults.summary.passedPages ===
                                        testDataState.testResults.summary.totalPages
                                          ? "bg-green-100 text-green-800"
                                          : "bg-yellow-100 text-yellow-800"
                                      }
                                    >
                                      {Math.round(
                                        (testDataState.testResults.summary.passedPages /
                                          testDataState.testResults.summary.totalPages) *
                                          100,
                                      )}
                                      %
                                    </Badge>
                                  </div>
                                  <div className="flex justify-between">
                                    <span>Status:</span>
                                    <Badge
                                      className={
                                        testDataState.testResults.success
                                          ? "bg-green-100 text-green-800"
                                          : "bg-red-100 text-red-800"
                                      }
                                    >
                                      {testDataState.testResults.success ? "All Good" : "Issues Found"}
                                    </Badge>
                                  </div>
                                </div>
                              </div>
                            )}

                            {testDataState.testResults.conclusion?.recommendations && (
                              <div className="space-y-2">
                                <h5 className="font-medium text-sm">Recommendations:</h5>
                                <ul className="text-sm space-y-1">
                                  {testDataState.testResults.conclusion.recommendations.map(
                                    (rec: string, index: number) => (
                                      <li key={index} className="flex items-start gap-2">
                                        <Clock className="h-3 w-3 mt-0.5 text-gray-400" />
                                        <span>{rec}</span>
                                      </li>
                                    ),
                                  )}
                                </ul>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </TabsContent>

            <TabsContent value="app-configs" className="space-y-6">
              <Alert>
                <Cog className="h-4 w-4" />
                <AlertDescription>
                  View all application configuration values stored in the database. Sensitive values like passwords and
                  secrets are masked for security.
                </AlertDescription>
              </Alert>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-lg">Application Configuration</CardTitle>
                    <CardDescription>All configuration values from the app_config table</CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowSensitiveValues(!showSensitiveValues)}
                      className="flex items-center gap-2"
                    >
                      {showSensitiveValues ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      {showSensitiveValues ? "Hide" : "Show"} Sensitive
                    </Button>
                    <Button variant="outline" size="sm" onClick={loadAppConfigs} disabled={configsLoading}>
                      {configsLoading ? "Loading..." : "Refresh"}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {configsLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                    </div>
                  ) : appConfigs.length === 0 ? (
                    <div className="text-center py-8">
                      <Cog className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                      <p className="text-gray-500">No configuration values found</p>
                      <p className="text-sm text-gray-400 mt-1">Configuration values will appear here when available</p>
                    </div>
                  ) : (
                    <ScrollArea className="h-96">
                      <div className="space-y-3">
                        {appConfigs.map((config, index) => (
                          <div
                            key={config.key}
                            className={`p-4 border rounded-lg hover:bg-gray-50 transition-colors ${
                              isSensitiveValue(config.key) ? "border-l-4 border-l-yellow-400" : ""
                            }`}
                          >
                            <div className="flex items-start justify-between">
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                  <h4 className="font-medium text-sm text-gray-900">{config.key}</h4>
                                  {isSensitiveValue(config.key) && (
                                    <Badge variant="outline" className="text-xs">
                                      Sensitive
                                    </Badge>
                                  )}
                                </div>
                                {config.description && (
                                  <p className="text-xs text-gray-600 mb-2">{config.description}</p>
                                )}
                                <div className="text-sm">
                                  {typeof formatConfigValue(config) === "string" ? (
                                    <code className="bg-gray-100 px-2 py-1 rounded text-xs">
                                      {formatConfigValue(config)}
                                    </code>
                                  ) : (
                                    formatConfigValue(config)
                                  )}
                                </div>
                                {config.updated_at && (
                                  <p className="text-xs text-gray-400 mt-2">
                                    Last updated: {new Date(config.updated_at).toLocaleString()}
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  )}
                </CardContent>
                <CardFooter className="text-sm text-gray-500">
                  Showing {appConfigs.length} configuration value{appConfigs.length !== 1 ? "s" : ""}
                  {appConfigs.some((config) => isSensitiveValue(config.key)) && (
                    <span className="ml-2">• Sensitive values are masked for security</span>
                  )}
                </CardFooter>
              </Card>
            </TabsContent>

            {isDefaultAdmin && ( // Added documentation tab content for default admin
              <TabsContent value="documentation" className="space-y-6">
                <Alert>
                  <FileText className="h-4 w-4" />
                  <AlertDescription>
                    Export comprehensive documentation and user manuals for the DevOps Platform. Available only for the
                    default administrator.
                  </AlertDescription>
                </Alert>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">User Manual Export</CardTitle>
                    <CardDescription>
                      Generate and download a comprehensive PDF user manual with step-by-step instructions for all
                      platform features.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="space-y-1">
                        <h4 className="font-medium">Complete User Manual</h4>
                        <p className="text-sm text-gray-600">
                          Includes setup instructions, feature guides, API documentation, and troubleshooting tips
                        </p>
                        <div className="flex gap-2 text-xs text-gray-500">
                          <span>• Dashboard & Navigation</span>
                          <span>• Agent Management</span>
                          <span>• Job Scheduling</span>
                          <span>• Request Management</span>
                          <span>• Security & Settings</span>
                        </div>
                      </div>
                      <Button
                        onClick={handleExportUserManual}
                        disabled={isExportingManual}
                        className="flex items-center gap-2"
                      >
                        <Download className="h-4 w-4" />
                        {isExportingManual ? "Generating..." : "Export PDF"}
                      </Button>
                    </div>

                    {saveMessage && saveMessage.includes("manual") && (
                      <Alert
                        className={
                          saveMessage.includes("Failed") || saveMessage.includes("Error")
                            ? "border-red-200 bg-red-50"
                            : "border-green-200 bg-green-50"
                        }
                      >
                        <AlertDescription
                          className={
                            saveMessage.includes("Failed") || saveMessage.includes("Error")
                              ? "text-red-800"
                              : "text-green-800"
                          }
                        >
                          {saveMessage}
                        </AlertDescription>
                      </Alert>
                    )}

                    <div className="text-sm text-gray-600 space-y-2">
                      <p>
                        <strong>Manual Contents:</strong>
                      </p>
                      <ul className="list-disc list-inside space-y-1 ml-4">
                        <li>Initial setup and configuration</li>
                        <li>User authentication and access control</li>
                        <li>Dashboard overview and navigation</li>
                        <li>Agent creation, management, and monitoring</li>
                        <li>Job scheduling and execution</li>
                        <li>Request workflow and approval process</li>
                        <li>Security features and audit logging</li>
                        <li>System settings and data retention</li>
                        <li>Troubleshooting and FAQ</li>
                      </ul>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            )}
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}
