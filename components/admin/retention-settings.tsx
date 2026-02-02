// components/admin/retention-settings.tsx
"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { AlertCircle, Database, Trash2, Clock, RefreshCw, Info, CheckCircle } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { toast } from "sonner"

interface RetentionConfig {
  config_key: string
  config_value: string
  description?: string
}

const RETENTION_OPTIONS = [
  { value: "7", label: "7D (7 days)" },
  { value: "15", label: "15D (15 days)" },
  { value: "30", label: "1M (1 month)" },
  { value: "90", label: "3M (3 months)" },
]

export function RetentionSettings() {
  const [configs, setConfigs] = useState<RetentionConfig[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [cleaning, setCleaning] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)

  const [retentionSettings, setRetentionSettings] = useState({
    common_retention_period: "30", // Common retention for audit_logs, scrape_logs, scrape_metrics
    retention_cleanup_enabled: "true",
    retention_cleanup_schedule: "0 2 * * *", // Default cron schedule
  })

  useEffect(() => {
    fetchRetentionConfig()
  }, [])

  const fetchRetentionConfig = async () => {
    setLoading(true)
    setMessage(null)
    
    try {
      console.log("Fetching retention configuration from /api/settings/retention")
      const response = await fetch("/api/settings/retention")
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }
      
      const data = await response.json()
      console.log("API Response:", data)

      if (data.success) {
        // Ensure data.data is an array
        const configsArray = Array.isArray(data.data) ? data.data : []
        console.log("Configs array:", configsArray)
        
        setConfigs(configsArray)
        
        // Convert array to settings object, with fallbacks
        const settings: Record<string, string> = {}
        
        configsArray.forEach((config: RetentionConfig) => {
          if (config && config.config_key && config.config_value !== undefined) {
            settings[config.config_key] = config.config_value
          }
        })

        // Set default values if not found in database
        const finalSettings = {
          common_retention_period: settings.common_retention_period || "30",
          retention_cleanup_enabled: settings.retention_cleanup_enabled || "true",
          retention_cleanup_schedule: settings.retention_cleanup_schedule || "0 2 * * *",
        }
        
        setRetentionSettings(finalSettings)
        console.log("Final retention settings:", finalSettings)
        toast.success("Retention configuration loaded successfully")
      } else {
        throw new Error(data.error || "Failed to fetch retention configuration")
      }
    } catch (error) {
      console.error("Error fetching retention config:", error)
      const errorMessage = error instanceof Error ? error.message : "Unknown error occurred"
      setMessage({ type: "error", text: `Failed to load retention configuration: ${errorMessage}` })
      toast.error("Failed to load retention configuration")
      
      // Set empty configs on error
      setConfigs([])
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    setSaving(true)
    setMessage(null)

    try {
      console.log("Saving retention configuration:", retentionSettings)
      const response = await fetch("/api/settings/retention", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(retentionSettings),
      })

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      const data = await response.json()

      if (data.success) {
        setMessage({ type: "success", text: "Retention settings saved successfully" })
        toast.success("Retention settings saved successfully")
        // Refresh the config to show updated values
        await fetchRetentionConfig()
      } else {
        throw new Error(data.error || "Failed to save settings")
      }
    } catch (error) {
      console.error("Error saving retention settings:", error)
      const errorMessage = error instanceof Error ? error.message : "Unknown error occurred"
      setMessage({ type: "error", text: `Failed to save retention settings: ${errorMessage}` })
      toast.error("Failed to save retention settings")
    } finally {
      setSaving(false)
    }
  }

  const handleCleanup = async () => {
    setCleaning(true)
    setMessage(null)

    try {
      console.log("Starting manual retention cleanup")
      const response = await fetch("/api/settings/retention/cleanup", {
        method: "POST",
      })

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      const data = await response.json()

      if (data.success) {
        setMessage({ type: "success", text: data.message || "Cleanup completed successfully" })
        toast.success("Manual cleanup completed successfully")
        console.log("Manual cleanup completed:", data.details)
      } else {
        throw new Error(data.error || "Cleanup failed")
      }
    } catch (error) {
      console.error("Error during manual cleanup:", error)
      const errorMessage = error instanceof Error ? error.message : "Unknown error occurred"
      setMessage({ type: "error", text: `Failed to perform cleanup: ${errorMessage}` })
      toast.error("Failed to perform cleanup")
    } finally {
      setCleaning(false)
    }
  }

  const updateSetting = (key: string, value: string) => {
    setRetentionSettings((prev) => ({ ...prev, [key]: value }))
    // Clear any existing messages when user makes changes
    if (message) setMessage(null)
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <RefreshCw className="h-6 w-6 animate-spin mr-2" />
          Loading retention settings...
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Data Retention Policy
          </CardTitle>
          <CardDescription>
            Configure a common retention period for all logging data (audit_logs, scrape_logs, scrape_metrics). Choose
            from predefined periods: 7D, 15D, 1M, 3M
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {message && (
            <Alert className={message.type === "error" ? "border-red-200 bg-red-50" : "border-green-200 bg-green-50"}>
              {message.type === "error" ? (
                <AlertCircle className="h-4 w-4" />
              ) : (
                <CheckCircle className="h-4 w-4" />
              )}
              <AlertDescription className={message.type === "error" ? "text-red-700" : "text-green-700"}>
                {message.text}
              </AlertDescription>
            </Alert>
          )}

          {/* Common Retention Period */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Label htmlFor="common-retention">Common Retention Period</Label>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="h-4 w-4 text-gray-400" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>This setting applies to audit_logs, scrape_logs, and scrape_metrics tables</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            
            <Select
              value={retentionSettings.common_retention_period}
              onValueChange={(value) => updateSetting("common_retention_period", value)}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select retention period" />
              </SelectTrigger>
              <SelectContent>
                {RETENTION_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Separator />

          {/* Automatic Cleanup Settings */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Label>Automatic Cleanup</Label>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="h-4 w-4 text-gray-400" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Automatically clean up old data based on retention periods</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="cleanup-enabled">Cleanup Status</Label>
                <Select
                  value={retentionSettings.retention_cleanup_enabled}
                  onValueChange={(value) => updateSetting("retention_cleanup_enabled", value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select cleanup status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="true">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-4 w-4 text-green-500" />
                        Enabled
                      </div>
                    </SelectItem>
                    <SelectItem value="false">
                      <div className="flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 text-red-500" />
                        Disabled
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="cleanup-schedule">Cleanup Schedule</Label>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-gray-400" />
                  <span className="text-sm text-gray-600">
                    Daily at 2:00 AM ({retentionSettings.retention_cleanup_schedule})
                  </span>
                </div>
              </div>
            </div>
          </div>

          <Separator />

          {/* Action Buttons */}
          <div className="flex gap-3">
            <Button onClick={handleSave} disabled={saving} className="flex items-center gap-2">
              {saving ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Database className="h-4 w-4" />
                  Save Settings
                </>
              )}
            </Button>

            <Button onClick={handleCleanup} disabled={cleaning || saving} variant="outline" className="flex items-center gap-2">
              {cleaning ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  Cleaning...
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4" />
                  Run Manual Cleanup
                </>
              )}
            </Button>

            <Button onClick={fetchRetentionConfig} disabled={loading || saving} variant="outline" className="flex items-center gap-2">
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Configuration Details */}
      {configs.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Current Configuration Details</CardTitle>
            <CardDescription>
              Raw configuration values from database ({configs.length} settings)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {configs.map((config) => (
                <div key={config.config_key} className="flex justify-between items-center text-sm p-2 bg-gray-50 rounded">
                  <span className="font-mono text-xs">{config.config_key}</span>
                  <span className="text-gray-600">{config.config_value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}