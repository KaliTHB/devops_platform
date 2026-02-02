"use client"

import { useState } from "react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

interface ScheduleFiltersProps {
  onFiltersChange?: (filters: {
    status: string
    agent: string  
    frequency: string
  }) => void
}

export function ScheduleFilters({ onFiltersChange }: ScheduleFiltersProps) {
  // Add state management for all filters
  const [statusFilter, setStatusFilter] = useState("all")
  const [agentFilter, setAgentFilter] = useState("all")  
  const [frequencyFilter, setFrequencyFilter] = useState("all")

  const handleStatusChange = (value: string) => {
    setStatusFilter(value)
    onFiltersChange?.({ status: value, agent: agentFilter, frequency: frequencyFilter })
  }

  const handleAgentChange = (value: string) => {
    setAgentFilter(value)
    onFiltersChange?.({ status: statusFilter, agent: value, frequency: frequencyFilter })
  }

  const handleFrequencyChange = (value: string) => {
    setFrequencyFilter(value)
    onFiltersChange?.({ status: statusFilter, agent: agentFilter, frequency: value })
  }

  const clearAllFilters = () => {
    setStatusFilter("all")
    setAgentFilter("all")
    setFrequencyFilter("all")
    onFiltersChange?.({ status: "all", agent: "all", frequency: "all" })
  }

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Status</label>
            <Select value={statusFilter} onValueChange={handleStatusChange}>
              <SelectTrigger>
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="paused">Paused</SelectItem>
                <SelectItem value="error">Error</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Agent</label>
            <Select value={agentFilter} onValueChange={handleAgentChange}>
              <SelectTrigger>
                <SelectValue placeholder="All agents" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Agents</SelectItem>
                <SelectItem value="db-server-01">db-server-01</SelectItem>
                <SelectItem value="web-server-01">web-server-01</SelectItem>
                <SelectItem value="api-server-02">api-server-02</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Frequency</label>
            <Select value={frequencyFilter} onValueChange={handleFrequencyChange}>
              <SelectTrigger>
                <SelectValue placeholder="All frequencies" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Frequencies</SelectItem>
                <SelectItem value="hourly">Hourly</SelectItem>
                <SelectItem value="daily">Daily</SelectItem>
                <SelectItem value="weekly">Weekly</SelectItem>
                <SelectItem value="monthly">Monthly</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end">
            <Button variant="outline" className="w-full bg-transparent" onClick={clearAllFilters}>
              Clear Filters
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}