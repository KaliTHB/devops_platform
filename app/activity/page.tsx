"use client"

import { ActivityLogList } from "@/components/activity/activity-log-list"
import { ActivityFilters } from "@/components/activity/activity-filters"

export default function ActivityPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Activity Log</h1>
        <p className="text-gray-600 mt-2">
          Track job executions, user activities, and system events across your infrastructure
        </p>
      </div>

      <ActivityFilters />
      <ActivityLogList />
    </div>
  )
}
