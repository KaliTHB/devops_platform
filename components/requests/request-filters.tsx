"use client"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"

interface RequestFiltersProps {
  filters: {
    status: string
    priority: string
    category: string
    search: string
  }
  onFiltersChange: (filters: any) => void
  statusCounts?: {
    all: number
    open: number
    in_progress: number
    resolved: number
    closed: number
    cancelled: number
  }
}

export function RequestFilters({ filters, onFiltersChange, statusCounts }: RequestFiltersProps) {
  const statusOptions = [
    { value: "all", label: "All Status", count: statusCounts?.all || 0 },
    { value: "open", label: "Open", count: statusCounts?.open || 0 },
    { value: "in_progress", label: "In Progress", count: statusCounts?.in_progress || 0 },
    { value: "resolved", label: "Resolved", count: statusCounts?.resolved || 0 },
    { value: "closed", label: "Closed", count: statusCounts?.closed || 0 },
  ]

  const priorityOptions = [
    { value: "all", label: "All Priority" },
    { value: "urgent", label: "Urgent" },
    { value: "high", label: "High" },
    { value: "medium", label: "Medium" },
    { value: "low", label: "Low" },
  ]

  const categoryOptions = [
    { value: "all", label: "All Categories" },
    { value: "deployment", label: "Deployment" },
    { value: "infrastructure", label: "Infrastructure" },
    { value: "security", label: "Security" },
    { value: "monitoring", label: "Monitoring" },
    { value: "general", label: "General" },
  ]

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div>
          <Label htmlFor="search">Search</Label>
          <Input
            id="search"
            type="text"
            placeholder="Search requests..."
            value={filters.search}
            onChange={(e) => onFiltersChange({ ...filters, search: e.target.value })}
            className="mt-1"
          />
        </div>

        <div>
          <Label>Status</Label>
          <div className="mt-1 flex flex-wrap gap-1">
            {statusOptions.map((option) => (
              <Badge
                key={option.value}
                variant={filters.status === option.value ? "default" : "outline"}
                className="cursor-pointer"
                onClick={() => onFiltersChange({ ...filters, status: option.value })}
              >
                {option.label} {option.count && `(${option.count})`}
              </Badge>
            ))}
          </div>
        </div>

        <div>
          <Label>Priority</Label>
          <div className="mt-1 flex flex-wrap gap-1">
            {priorityOptions.map((option) => (
              <Badge
                key={option.value}
                variant={filters.priority === option.value ? "default" : "outline"}
                className="cursor-pointer"
                onClick={() => onFiltersChange({ ...filters, priority: option.value })}
              >
                {option.label}
              </Badge>
            ))}
          </div>
        </div>

        <div>
          <Label>Category</Label>
          <div className="mt-1 flex flex-wrap gap-1">
            {categoryOptions.map((option) => (
              <Badge
                key={option.value}
                variant={filters.category === option.value ? "default" : "outline"}
                className="cursor-pointer"
                onClick={() => onFiltersChange({ ...filters, category: option.value })}
              >
                {option.label}
              </Badge>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
