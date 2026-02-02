"use client"

import type React from "react"
import { useState, useEffect, useCallback, useMemo } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Calendar, Clock, Terminal, Settings, Building2, Server, AlertCircle, Loader2 } from "lucide-react"
import { FormErrorBoundary } from "@/components/error-boundary/form-error-boundary"
import { ClientSelect, AgentSelect } from "@/components/ui/safe-select"
import { toast } from "sonner"

interface JobFormData {
  job_name: string
  description: string
  command: string
  agent_id: string
  client_id: string
  priority: string
  timeout: string
  retries: string
  isScheduled: boolean
  cronPattern: string
  timezone: string
  tags: string
}

interface JobFormProps {
  job?: {
    id: string
    job_name: string
    description: string
    command: string
    agent_id: string
    client_id: string
    priority: string
    timeout: number
    retries: number
    isScheduled: boolean
    cronPattern?: string
    timezone?: string
    tags: string[]
  }
  isEdit?: boolean
}

export function JobForm({ job, isEdit = false }: JobFormProps) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [clients, setClients] = useState<Array<{ id: string; name: string; client_id?: string }>>([])
  const [agents, setAgents] = useState<Array<{ id: string; name: string; agent_id?: string; agent_name?: string; status?: string }>>([])
  const [error, setError] = useState<string | null>(null)

  const [formData, setFormData] = useState<JobFormData>({
    job_name: job?.job_name || "",
    description: job?.description || "",
    command: job?.command || "",
    agent_id: job?.agent_id || "",
    client_id: job?.client_id || "",
    priority: job?.priority || "medium",
    timeout: job?.timeout?.toString() || "300",
    retries: job?.retries?.toString() || "3",
    isScheduled: job?.isScheduled || false,
    cronPattern: job?.cronPattern || "0 0 * * *",
    timezone: job?.timezone || "UTC",
    tags: job?.tags?.join(", ") || "",
  })

  // Add debugging to see the actual data structure
  useEffect(() => {
    const fetchClients = async () => {
      try {
        const response = await fetch("/api/clients")
        if (response.ok) {
          const data = await response.json()
          console.log("Raw clients data:", data) // Debug log
          
          // Handle both possible response structures
          const clientsArray = data.clients || data || []
          
          console.log("Processed clients:", clientsArray) // Debug log
          setClients(clientsArray)
        }
      } catch (error) {
        console.error("Failed to fetch clients:", error)
        setError("Failed to load clients")
      }
    }

    const fetchAgents = async () => {
      try {
        const response = await fetch("/api/agents")
        if (response.ok) {
          const data = await response.json()
          console.log("Raw agents data:", data) // Debug log
          
          // Handle both possible response structures
          const agentsArray = data.agents || data || []
          
          console.log("Processed agents:", agentsArray) // Debug log
          setAgents(agentsArray)
        }
      } catch (error) {
        console.error("Failed to fetch agents:", error)
        setError("Failed to load agents")
      }
    }

    fetchClients()
    fetchAgents()
  }, [])

  const handleInputChange = (field: keyof JobFormData, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validate required fields
    if (!formData.job_name.trim()) {
      toast.error("Job name is required")
      return
    }

    if (!formData.client_id || formData.client_id.includes('no-')) {
      toast.error("Please select a valid client")
      return
    }

    if (!formData.agent_id || formData.agent_id.includes('no-')) {
      toast.error("Please select a valid agent")
      return
    }

    if (!formData.command.trim()) {
      toast.error("Command is required")
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const url = isEdit ? `/api/jobs/${job?.id}` : '/api/jobs'
      const method = isEdit ? 'PUT' : 'POST'

      const payload = {
        ...formData,
        timeout: parseInt(formData.timeout),
        retries: parseInt(formData.retries),
        tags: formData.tags.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0),
      }

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || `Failed to ${isEdit ? 'update' : 'create'} job`)
      }

      toast.success(`Job ${isEdit ? 'updated' : 'created'} successfully!`)
      router.push('/jobs')
    } catch (error) {
      const message = error instanceof Error ? error.message : `Failed to ${isEdit ? 'update' : 'create'} job`
      setError(message)
      toast.error(message)
    } finally {
      setIsLoading(false)
    }
  }

  const cronPresets = [
    { label: "Every minute", value: "* * * * *" },
    { label: "Every 5 minutes", value: "*/5 * * * *" },
    { label: "Every 15 minutes", value: "*/15 * * * *" },
    { label: "Every 30 minutes", value: "*/30 * * * *" },
    { label: "Every hour", value: "0 * * * *" },
    { label: "Every 6 hours", value: "0 */6 * * *" },
    { label: "Every 12 hours", value: "0 */12 * * *" },
    { label: "Daily at midnight", value: "0 0 * * *" },
    { label: "Daily at 6 AM", value: "0 6 * * *" },
    { label: "Weekly (Sunday)", value: "0 0 * * 0" },
    { label: "Monthly (1st)", value: "0 0 1 * *" },
  ]

  const priorityOptions = [
    { label: "Low", value: "low" },
    { label: "Medium", value: "medium" },
    { label: "High", value: "high" },
    { label: "Critical", value: "critical" },
  ]

  const timezoneOptions = [
    { label: "UTC", value: "UTC" },
    { label: "US/Eastern", value: "America/New_York" },
    { label: "US/Central", value: "America/Chicago" },
    { label: "US/Mountain", value: "America/Denver" },
    { label: "US/Pacific", value: "America/Los_Angeles" },
    { label: "Europe/London", value: "Europe/London" },
    { label: "Europe/Paris", value: "Europe/Paris" },
    { label: "Asia/Tokyo", value: "Asia/Tokyo" },
    { label: "Asia/Shanghai", value: "Asia/Shanghai" },
    { label: "Australia/Sydney", value: "Australia/Sydney" },
  ]

  return (
    <FormErrorBoundary formName={isEdit ? "Job Edit" : "Job Creation"}>
      <div className="space-y-6">
        {error && (
          <Alert className="border-red-200 bg-red-50">
            <AlertCircle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-800">{error}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <Tabs defaultValue="basic" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="basic">Basic Info</TabsTrigger>
              <TabsTrigger value="execution">Execution</TabsTrigger>
              <TabsTrigger value="scheduling">Scheduling</TabsTrigger>
            </TabsList>

            <TabsContent value="basic" className="space-y-6">
              {/* Basic Information */}
              <Card>
                <CardHeader>
                  <CardTitle>Job Information</CardTitle>
                  <CardDescription>
                    Configure the basic settings for your job.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="job_name">Job Name *</Label>
                    <Input
                      id="job_name"
                      value={formData.job_name}
                      onChange={(e) => handleInputChange("job_name", e.target.value)}
                      placeholder="Enter job name"
                      required
                      disabled={isLoading}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      value={formData.description}
                      onChange={(e) => handleInputChange("description", e.target.value)}
                      placeholder="Describe what this job does..."
                      rows={3}
                      disabled={isLoading}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="client_id">Client *</Label>
                      <ClientSelect
                        data={clients}
                        value={formData.client_id}
                        onValueChange={(value) => handleInputChange("client_id", value)}
                        placeholder="Select a client"
                        disabled={isLoading}
                        renderItem={(option) => (
                          <div className="flex items-center gap-2">
                            <Building2 className="h-4 w-4" />
                            <span>{option.label}</span>
                          </div>
                        )}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="agent_id">Target Agent *</Label>
                      <AgentSelect
                        data={agents}
                        value={formData.agent_id}
                        onValueChange={(value) => handleInputChange("agent_id", value)}
                        placeholder="Select an agent"
                        disabled={isLoading}
                        renderItem={(option) => (
                          <div className="flex items-center gap-2">
                            <Server className="h-4 w-4" />
                            <span>{option.label}</span>
                            {option.metadata?.status && (
                              <span
                                className={`text-xs px-2 py-1 rounded-full ${
                                  option.metadata.status === "online" || option.metadata.status === "ONLINE"
                                    ? "bg-green-100 text-green-800" 
                                    : "bg-red-100 text-red-800"
                                }`}
                              >
                                {option.metadata.status}
                              </span>
                            )}
                          </div>
                        )}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="tags">Tags (comma separated)</Label>
                    <Input
                      id="tags"
                      value={formData.tags}
                      onChange={(e) => handleInputChange("tags", e.target.value)}
                      placeholder="deployment, monitoring, backup"
                      disabled={isLoading}
                    />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="execution" className="space-y-6">
              {/* Execution Settings */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Terminal className="h-5 w-5" />
                    Execution Settings
                  </CardTitle>
                  <CardDescription>
                    Configure how the job will be executed on the target agent.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="command">Command *</Label>
                    <Textarea
                      id="command"
                      value={formData.command}
                      onChange={(e) => handleInputChange("command", e.target.value)}
                      placeholder="ls -la /var/log"
                      rows={4}
                      className="font-mono text-sm"
                      required
                      disabled={isLoading}
                    />
                    <p className="text-xs text-gray-500">
                      The shell command to execute on the target agent.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="priority">Priority</Label>
                      <Select value={formData.priority} onValueChange={(value) => handleInputChange("priority", value)} disabled={isLoading}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select priority" />
                        </SelectTrigger>
                        <SelectContent>
                          {priorityOptions.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="timeout">Timeout (seconds)</Label>
                      <Input
                        id="timeout"
                        type="number"
                        value={formData.timeout}
                        onChange={(e) => handleInputChange("timeout", e.target.value)}
                        placeholder="300"
                        min="1"
                        max="3600"
                        disabled={isLoading}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="retries">Max Retries</Label>
                      <Input
                        id="retries"
                        type="number"
                        value={formData.retries}
                        onChange={(e) => handleInputChange("retries", e.target.value)}
                        placeholder="3"
                        min="0"
                        max="10"
                        disabled={isLoading}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="scheduling" className="space-y-6">
              {/* Scheduling Settings */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="h-5 w-5" />
                    Scheduling
                  </CardTitle>
                  <CardDescription>
                    Configure when and how often this job should run.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="isScheduled"
                      checked={formData.isScheduled}
                      onCheckedChange={(checked) => handleInputChange("isScheduled", checked)}
                      disabled={isLoading}
                    />
                    <Label htmlFor="isScheduled">Enable scheduled execution</Label>
                  </div>

                  {formData.isScheduled && (
                    <>
                      <div className="space-y-2">
                        <Label htmlFor="cronPattern">Schedule Pattern (Cron)</Label>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <Input
                            id="cronPattern"
                            value={formData.cronPattern}
                            onChange={(e) => handleInputChange("cronPattern", e.target.value)}
                            placeholder="0 0 * * *"
                            className="font-mono"
                            disabled={isLoading}
                          />
                          <Select value={formData.cronPattern} onValueChange={(value) => handleInputChange("cronPattern", value)} disabled={isLoading}>
                            <SelectTrigger>
                              <SelectValue placeholder="Choose preset..." />
                            </SelectTrigger>
                            <SelectContent>
                              {cronPresets.map((preset) => (
                                <SelectItem key={preset.value} value={preset.value}>
                                  {preset.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <p className="text-xs text-gray-500">
                          Use cron syntax: minute hour day month weekday
                        </p>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="timezone">Timezone</Label>
                        <Select value={formData.timezone} onValueChange={(value) => handleInputChange("timezone", value)} disabled={isLoading}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select timezone" />
                          </SelectTrigger>
                          <SelectContent>
                            {timezoneOptions.map((tz) => (
                              <SelectItem key={tz.value} value={tz.value}>
                                {tz.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* Submit Buttons */}
          <div className="flex justify-end space-x-4">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => router.push('/jobs')} 
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEdit ? 'Update Job' : 'Create Job'}
            </Button>
          </div>
        </form>
      </div>
    </FormErrorBoundary>
  )
}