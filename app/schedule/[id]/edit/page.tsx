"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter, useParams } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ArrowLeft, Save, Calendar } from "lucide-react"
import Link from "next/link"
import { useAuth } from "@/components/providers/auth-provider"

interface Schedule {
  id: string
  name: string
  cronPattern: string
  timezone: string
  isActive: boolean
  jobName: string
  jobId: string
  agentName: string
  agentId: string
  description?: string
}

export default function EditSchedulePage() {
  const router = useRouter()
  const params = useParams()
  const { user, isLoading } = useAuth()
  const [schedule, setSchedule] = useState<Schedule | null>(null)
  const [formData, setFormData] = useState({
    name: "",
    cronPattern: "",
    timezone: "UTC",
    description: "",
    isActive: true,
  })

  useEffect(() => {
    if (isLoading) return
    if (!user) {
      router.push("/login")
      return
    }

    // Mock schedule data - in real app, fetch from API
    const mockSchedule: Schedule = {
      id: params.id as string,
      name: "Daily Database Backup",
      cronPattern: "0 2 * * *",
      timezone: "UTC",
      isActive: true,
      jobName: "PostgreSQL Backup",
      jobId: "job-1",
      agentName: "db-server-01",
      agentId: "agent-1",
      description: "Automated daily backup of PostgreSQL database",
    }

    setSchedule(mockSchedule)
    setFormData({
      name: mockSchedule.name,
      cronPattern: mockSchedule.cronPattern,
      timezone: mockSchedule.timezone,
      description: mockSchedule.description || "",
      isActive: mockSchedule.isActive,
    })
  }, [user, isLoading, router, params.id])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    // In real app, update schedule via API
    console.log("Updating schedule:", formData)
    router.push("/schedule")
  }

  if (isLoading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>
  }

  if (!user) {
    return null
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <Link href="/schedule">
          <Button variant="outline" size="sm" className="mb-4 bg-transparent">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Schedules
          </Button>
        </Link>
        <div className="flex items-center gap-3">
          <div className="bg-blue-100 p-2 rounded-lg">
            <Calendar className="h-6 w-6 text-blue-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Edit Schedule</h1>
            <p className="text-gray-600">Modify schedule configuration and settings</p>
          </div>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Schedule Configuration</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <Label htmlFor="name">Schedule Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Enter schedule name"
                  required
                />
              </div>
              <div>
                <Label htmlFor="cronPattern">Cron Pattern</Label>
                <Input
                  id="cronPattern"
                  value={formData.cronPattern}
                  onChange={(e) => setFormData({ ...formData, cronPattern: e.target.value })}
                  placeholder="0 2 * * *"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <Label htmlFor="timezone">Timezone</Label>
                <Select
                  value={formData.timezone}
                  onValueChange={(value) => setFormData({ ...formData, timezone: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="UTC">UTC</SelectItem>
                    <SelectItem value="America/New_York">America/New_York</SelectItem>
                    <SelectItem value="Europe/London">Europe/London</SelectItem>
                    <SelectItem value="Asia/Tokyo">Asia/Tokyo</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="status">Status</Label>
                <Select
                  value={formData.isActive ? "active" : "paused"}
                  onValueChange={(value) => setFormData({ ...formData, isActive: value === "active" })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="paused">Paused</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Enter schedule description"
                rows={3}
              />
            </div>

            {schedule && (
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-medium mb-2">Associated Job & Agent</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500">Job:</span>
                    <div className="font-medium">{schedule.jobName}</div>
                  </div>
                  <div>
                    <span className="text-gray-500">Agent:</span>
                    <div className="font-medium">{schedule.agentName}</div>
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-3">
              <Link href="/schedule">
                <Button variant="outline">Cancel</Button>
              </Link>
              <Button type="submit">
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
