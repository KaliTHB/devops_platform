"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ArrowLeft, Calendar, Loader2 } from "lucide-react"
import { toast } from "sonner"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useAuth } from "@/components/providers/auth-provider"

interface Job {
  id: string
  job_name: string
  agent_id?: string
  agent_name?: string
}

interface Agent {
  agent_id: string
  agent_name: string
}

export default function CreateSchedulePage() {
  const { user, isLoading: authLoading } = useAuth()
  const router = useRouter()
  const [jobs, setJobs] = useState<Job[]>([])
  const [agents, setAgents] = useState<Agent[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isLoadingData, setIsLoadingData] = useState(true)
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    cron_pattern: "0 2 * * *", // Daily at 2 AM default
    timezone: "UTC",
    job_id: "",
    agent_id: "",
  })

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login")
      return
    }
    
    if (user) {
      fetchInitialData()
    }
  }, [user, authLoading, router])

  const fetchInitialData = async () => {
    try {
      setIsLoadingData(true)
      
      // Fetch jobs and agents in parallel
      const [jobsResponse, agentsResponse] = await Promise.all([
        fetch("/api/jobs"),
        fetch("/api/agents")
      ])

      if (jobsResponse.ok) {
        const jobsData = await jobsResponse.json()
        setJobs(jobsData.jobs || [])
      }

      if (agentsResponse.ok) {
        const agentsData = await agentsResponse.json()
        setAgents(agentsData.agents || [])
      }
    } catch (error) {
      console.error("Failed to fetch initial data:", error)
      toast.error("Failed to load jobs and agents")
    } finally {
      setIsLoadingData(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.name.trim()) {
      toast.error("Schedule name is required")
      return
    }
    
    if (!formData.cron_pattern.trim()) {
      toast.error("Cron pattern is required")
      return
    }
    
    if (!formData.job_id) {
      toast.error("Please select a job")
      return
    }
    
    if (!formData.agent_id) {
      toast.error("Please select an agent")
      return
    }

    try {
      setIsLoading(true)

      const response = await fetch("/api/schedules", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: formData.name.trim(),
          description: formData.description.trim() || null,
          cron_pattern: formData.cron_pattern.trim(),
          timezone: formData.timezone,
          job_id: formData.job_id,
          agent_id: formData.agent_id,
          is_active: true
        }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: "Unknown error" }))
        throw new Error(errorData.error || errorData.message || "Failed to create schedule")
      }

      const data = await response.json()
      
      if (data.success) {
        toast.success("Schedule created successfully!")
        router.push("/schedule")
      } else {
        throw new Error(data.error || "Failed to create schedule")
      }
    } catch (error) {
      console.error("Failed to create schedule:", error)
      toast.error(error instanceof Error ? error.message : "Failed to create schedule")
    } finally {
      setIsLoading(false)
    }
  }

  const cronPatterns = [
    { value: "0 2 * * *", label: "Daily at 2:00 AM" },
    { value: "0 0 * * 0", label: "Weekly on Sunday at midnight" },
    { value: "0 * * * *", label: "Every hour" },
    { value: "*/5 * * * *", label: "Every 5 minutes" },
    { value: "0 */6 * * *", label: "Every 6 hours" },
    { value: "0 9 * * 1-5", label: "Weekdays at 9:00 AM" },
    { value: "0 0 1 * *", label: "Monthly on 1st at midnight" },
  ]

  const timezones = [
    "UTC", "America/New_York", "America/Chicago", "America/Denver", 
    "America/Los_Angeles", "Europe/London", "Europe/Paris", "Asia/Tokyo"
  ]

  if (authLoading || isLoadingData) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto" />
          <p className="mt-2 text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/schedule">
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Schedules
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Create Schedule</h1>
          <p className="text-gray-600 mt-2">Set up automated job scheduling with cron patterns</p>
        </div>
      </div>

      {/* Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Schedule Configuration
          </CardTitle>
          <CardDescription>
            Configure when and how your jobs should run automatically
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Basic Information */}
            <div className="grid grid-cols-1 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Schedule Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g., Daily Database Backup"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Describe what this schedule does..."
                  rows={3}
                />
              </div>
            </div>

            {/* Job and Agent Selection */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="job_id">Job *</Label>
                <Select
                  value={formData.job_id}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, job_id: value }))}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a job" />
                  </SelectTrigger>
                  <SelectContent>
                    {jobs.length === 0 ? (
                      <div className="p-2 text-sm text-gray-500">
                        No jobs available. Create a job first.
                      </div>
                    ) : (
                      jobs.map((job) => (
                        <SelectItem key={job.id} value={job.id}>
                          {job.job_name}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="agent_id">Agent *</Label>
                <Select
                  value={formData.agent_id}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, agent_id: value }))}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select an agent" />
                  </SelectTrigger>
                  <SelectContent>
                    {agents.length === 0 ? (
                      <div className="p-2 text-sm text-gray-500">
                        No agents available. Add an agent first.
                      </div>
                    ) : (
                      agents.map((agent) => (
                        <SelectItem key={agent.agent_id} value={agent.agent_id}>
                          {agent.agent_name}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Schedule Configuration */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="cron_pattern">Cron Pattern *</Label>
                <Select
                  value={formData.cron_pattern}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, cron_pattern: value }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {cronPatterns.map((pattern) => (
                      <SelectItem key={pattern.value} value={pattern.value}>
                        <div className="flex flex-col">
                          <span>{pattern.label}</span>
                          <span className="text-xs text-gray-500">{pattern.value}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-gray-500">
                  Or enter custom cron pattern: 
                  <Input
                    value={formData.cron_pattern}
                    onChange={(e) => setFormData(prev => ({ ...prev, cron_pattern: e.target.value }))}
                    placeholder="0 2 * * *"
                    className="mt-1"
                  />
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="timezone">Timezone</Label>
                <Select
                  value={formData.timezone}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, timezone: value }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {timezones.map((tz) => (
                      <SelectItem key={tz} value={tz}>
                        {tz}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex justify-end gap-2">
              <Link href="/schedule">
                <Button variant="outline" type="button">
                  Cancel
                </Button>
              </Link>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className="animate-spin h-4 w-4 mr-2" />
                    Creating...
                  </>
                ) : (
                  "Create Schedule"
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}