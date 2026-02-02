"use client"

import React, { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { JobSelect } from "@/components/ui/safe-select"
import { Calendar, Clock, AlertCircle, Loader2, Play, Pause } from "lucide-react"
import { FormErrorBoundary } from "@/components/error-boundary/form-error-boundary"
import { toast } from "sonner"

interface ScheduleFormData {
  name: string
  description: string
  job_id: string
  cron_expression: string
  timezone: string
  is_active: boolean
  max_runs?: number
  start_date?: string
  end_date?: string
}

interface Job {
  id: string
  job_name: string
  client_name: string
  agent_name: string
  description?: string
}

interface ScheduleFormProps {
  schedule?: {
    id: string
    name: string
    description: string
    job_id: string
    cron_expression: string
    timezone: string
    is_active: boolean
    max_runs?: number
    start_date?: string
    end_date?: string
  }
  isEdit?: boolean
}

export function ScheduleForm({ schedule, isEdit = false }: ScheduleFormProps) {
  const router = useRouter()
  const [formData, setFormData] = useState<ScheduleFormData>({
    name: schedule?.name || "",
    description: schedule?.description || "",
    job_id: schedule?.job_id || "",
    cron_expression: schedule?.cron_expression || "0 0 * * *",
    timezone: schedule?.timezone || "UTC",
    is_active: schedule?.is_active ?? true,
    max_runs: schedule?.max_runs || undefined,
    start_date: schedule?.start_date || "",
    end_date: schedule?.end_date || "",
  })

  const [availableJobs, setAvailableJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        setLoading(true)
        setError(null)
        
        const response = await fetch('/api/jobs')
        if (response.ok) {
          const data = await response.json()
          console.log('Loaded jobs for scheduling:', data)
          setAvailableJobs(data.jobs || [])
        } else {
          console.error('Failed to fetch jobs:', response.statusText)
          setError('Failed to load jobs')
        }
      } catch (error) {
        console.error("Failed to fetch jobs:", error)
        setError("Failed to load jobs")
      } finally {
        setLoading(false)
      }
    }

    fetchJobs()
  }, [])

  const handleInputChange = (field: keyof ScheduleFormData, value: string | boolean | number) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validation
    if (!formData.name.trim()) {
      toast.error("Schedule name is required")
      return
    }

    if (!formData.job_id || formData.job_id.includes('no-')) {
      toast.error("Please select a valid job")
      return
    }

    if (!formData.cron_expression.trim()) {
      toast.error("Cron expression is required")
      return
    }

    // Basic cron validation (5 parts: minute hour day month weekday)
    const cronParts = formData.cron_expression.trim().split(/\s+/)
    if (cronParts.length !== 5) {
      toast.error("Invalid cron expression format. Expected: minute hour day month weekday")
      return
    }

    setIsSubmitting(true)
    setError(null)

    try {
      const url = isEdit ? `/api/schedules/${schedule?.id}` : '/api/schedules'
      const method = isEdit ? 'PUT' : 'POST'

      const payload = {
        ...formData,
        name: formData.name.trim(),
        description: formData.description.trim(),
        cron_expression: formData.cron_expression.trim(),
        max_runs: formData.max_runs ? Number(formData.max_runs) : null,
        start_date: formData.start_date || null,
        end_date: formData.end_date || null,
      }

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || `Failed to ${isEdit ? 'update' : 'create'} schedule`)
      }

      toast.success(`Schedule ${isEdit ? 'updated' : 'created'} successfully!`)
      router.push('/schedules')
    } catch (error) {
      const message = error instanceof Error ? error.message : `Failed to ${isEdit ? 'update' : 'create'} schedule`
      setError(message)
      toast.error(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const cronPresets = [
    { label: "Every minute", value: "* * * * *", description: "Runs every minute" },
    { label: "Every 5 minutes", value: "*/5 * * * *", description: "Runs every 5 minutes" },
    { label: "Every 15 minutes", value: "*/15 * * * *", description: "Runs every 15 minutes" },
    { label: "Every 30 minutes", value: "*/30 * * * *", description: "Runs every 30 minutes" },
    { label: "Every hour", value: "0 * * * *", description: "Runs at the top of every hour" },
    { label: "Every 6 hours", value: "0 */6 * * *", description: "Runs every 6 hours" },
    { label: "Every 12 hours", value: "0 */12 * * *", description: "Runs twice daily" },
    { label: "Daily at midnight", value: "0 0 * * *", description: "Runs once daily at midnight" },
    { label: "Daily at 6 AM", value: "0 6 * * *", description: "Runs daily at 6:00 AM" },
    { label: "Daily at 9 AM", value: "0 9 * * *", description: "Runs daily at 9:00 AM" },
    { label: "Weekly (Sunday)", value: "0 0 * * 0", description: "Runs weekly on Sunday at midnight" },
    { label: "Monthly (1st)", value: "0 0 1 * *", description: "Runs monthly on the 1st at midnight" },
  ]

  const timezones = [
    { label: "UTC", value: "UTC" },
    { label: "US/Eastern", value: "America/New_York" },
    { label: "US/Central", value: "America/Chicago" },
    { label: "US/Mountain", value: "America/Denver" },
    { label: "US/Pacific", value: "America/Los_Angeles" },
    { label: "Europe/London", value: "Europe/London" },
    { label: "Europe/Paris", value: "Europe/Paris" },
    { label: "Europe/Berlin", value: "Europe/Berlin" },
    { label: "Asia/Tokyo", value: "Asia/Tokyo" },
    { label: "Asia/Shanghai", value: "Asia/Shanghai" },
    { label: "Asia/Mumbai", value: "Asia/Kolkata" },
    { label: "Australia/Sydney", value: "Australia/Sydney" },
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin mr-2" />
        Loading jobs...
      </div>
    )
  }

  return (
    <FormErrorBoundary formName={isEdit ? "Schedule Edit" : "Schedule Creation"}>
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
                <Calendar className="h-5 w-5" />
                Schedule Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Schedule Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => handleInputChange("name", e.target.value)}
                  placeholder="Enter schedule name"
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
                  placeholder="Describe when and why this job should run..."
                  rows={3}
                  disabled={isSubmitting}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="job_id">Job to Schedule *</Label>
                <JobSelect
                  data={availableJobs}
                  value={formData.job_id}
                  onValueChange={(value) => handleInputChange("job_id", value)}
                  placeholder="Select a job to schedule"
                  disabled={isSubmitting}
                  renderItem={(option) => (
                    <div className="flex flex-col">
                      <span className="font-medium">{option.label}</span>
                      {option.metadata && (
                        <span className="text-xs text-gray-500">
                          Agent: {option.metadata.agent_name} | Client: {option.metadata.client_name}
                        </span>
                      )}
                    </div>
                  )}
                />
                <p className="text-xs text-gray-500">
                  The schedule will inherit the client association from the selected job
                  {availableJobs.length === 0 && (
                    <span className="text-orange-600"> - No jobs found. Please create a job first.</span>
                  )}
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="is_active"
                  checked={formData.is_active}
                  onCheckedChange={(checked) => handleInputChange("is_active", checked)}
                  disabled={isSubmitting}
                />
                <Label htmlFor="is_active" className="flex items-center gap-2">
                  {formData.is_active ? (
                    <>
                      <Play className="h-4 w-4 text-green-600" />
                      Active - Schedule will run
                    </>
                  ) : (
                    <>
                      <Pause className="h-4 w-4 text-gray-600" />
                      Inactive - Schedule is paused
                    </>
                  )}
                </Label>
              </div>
            </CardContent>
          </Card>

          {/* Schedule Configuration */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Schedule Configuration
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="cron_expression">Cron Expression *</Label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    id="cron_expression"
                    value={formData.cron_expression}
                    onChange={(e) => handleInputChange("cron_expression", e.target.value)}
                    placeholder="0 0 * * *"
                    className="font-mono"
                    required
                    disabled={isSubmitting}
                  />
                  <Select 
                    value={formData.cron_expression} 
                    onValueChange={(value) => handleInputChange("cron_expression", value)}
                    disabled={isSubmitting}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose preset..." />
                    </SelectTrigger>
                    <SelectContent>
                      {cronPresets.map((preset) => (
                        <SelectItem key={preset.value} value={preset.value}>
                          <div className="flex flex-col">
                            <span>{preset.label}</span>
                            <span className="text-xs text-gray-500">{preset.description}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <p className="text-xs text-gray-500">
                  Cron format: minute (0-59) hour (0-23) day (1-31) month (1-12) weekday (0-6)
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="timezone">Timezone</Label>
                <Select 
                  value={formData.timezone} 
                  onValueChange={(value) => handleInputChange("timezone", value)}
                  disabled={isSubmitting}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select timezone" />
                  </SelectTrigger>
                  <SelectContent>
                    {timezones.map((tz) => (
                      <SelectItem key={tz.value} value={tz.value}>
                        {tz.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="max_runs">Max Runs (Optional)</Label>
                  <Input
                    id="max_runs"
                    type="number"
                    value={formData.max_runs || ""}
                    onChange={(e) => handleInputChange("max_runs", e.target.value ? Number(e.target.value) : "")}
                    placeholder="Unlimited"
                    min="1"
                    disabled={isSubmitting}
                  />
                  <p className="text-xs text-gray-500">Leave empty for unlimited runs</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="start_date">Start Date (Optional)</Label>
                  <Input
                    id="start_date"
                    type="datetime-local"
                    value={formData.start_date}
                    onChange={(e) => handleInputChange("start_date", e.target.value)}
                    disabled={isSubmitting}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="end_date">End Date (Optional)</Label>
                  <Input
                    id="end_date"
                    type="datetime-local"
                    value={formData.end_date}
                    onChange={(e) => handleInputChange("end_date", e.target.value)}
                    disabled={isSubmitting}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex justify-end space-x-4">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => router.push('/schedules')} 
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEdit ? 'Update Schedule' : 'Create Schedule'}
            </Button>
          </div>
        </form>
      </div>
    </FormErrorBoundary>
  )
}