"use client"

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface NotificationFiltersProps {
  selectedType: string
  onTypeChange: (type: string) => void
}

export function NotificationFilters({ selectedType, onTypeChange }: NotificationFiltersProps) {
  return (
    <div className="flex gap-2">
      <Select value={selectedType} onValueChange={onTypeChange}>
        <SelectTrigger className="w-40">
          <SelectValue placeholder="Filter by type" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Types</SelectItem>
          <SelectItem value="slack">Slack</SelectItem>
          <SelectItem value="discord">Discord</SelectItem>
          <SelectItem value="email">Email</SelectItem>
          <SelectItem value="outlook">Outlook</SelectItem>
          <SelectItem value="gmail">Gmail</SelectItem>
          <SelectItem value="webhook">Webhook</SelectItem>
        </SelectContent>
      </Select>
    </div>
  )
}
