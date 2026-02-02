"use client"

interface NotificationChannel {
  id: string
  name: string
  type: "slack" | "webhook" | "email" | "gmail" | "outlook" | "microsoft"
  description?: string
  enabled: boolean
  created_at: string
  config: Record<string, any>
}

export default function NotificationChannelsPage() {}
