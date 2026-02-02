"use client"

import { useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NotificationList } from "@/components/notifications/notification-list"
import { NotificationFilters } from "@/components/notifications/notification-filters"
import { Plus, Search } from "lucide-react"

export default function NotificationsPage() {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedType, setSelectedType] = useState<string>("all")

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Notification Management</h1>
          <p className="text-gray-600">Configure webhooks, email notifications, and messaging integrations</p>
        </div>
        <Link href="/notifications/create">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Add Notification
          </Button>
        </Link>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            placeholder="Search notifications..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <NotificationFilters selectedType={selectedType} onTypeChange={setSelectedType} />
      </div>

      {/* Notification List */}
      <NotificationList searchQuery={searchQuery} selectedType={selectedType} />
    </div>
  )
}
