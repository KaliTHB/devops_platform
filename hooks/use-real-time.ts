"use client"

import { useState } from "react"
import { useWebSocket, type WebSocketMessage } from "@/lib/websocket"
import { useAuth } from "@/components/providers/auth-provider"

export interface AgentStatus {
  id: string
  name: string
  status: "online" | "offline" | "maintenance" | "error"
  cpu: string
  memory: string
  disk: string
  lastSeen: string
}

export interface JobUpdate {
  id: string
  name: string
  status: "pending" | "running" | "completed" | "failed" | "cancelled"
  progress?: number
  output?: string
  exitCode?: number
  startedAt?: string
  completedAt?: string
}

export interface SystemNotification {
  id: string
  type: "info" | "warning" | "error" | "success"
  title: string
  message: string
  timestamp: string
  read: boolean
}

export function useRealTime() {
  const { user } = useAuth()
  const [agents, setAgents] = useState<AgentStatus[]>([])
  const [jobs, setJobs] = useState<JobUpdate[]>([])
  const [notifications, setNotifications] = useState<SystemNotification[]>([])
  const [activities, setActivities] = useState<any[]>([])

  const handleMessage = (message: WebSocketMessage) => {
    switch (message.type) {
      case "agent_status_update":
        setAgents((prev) => {
          const safePrev = prev || []
          const updated = safePrev.filter((a) => a.id !== message.data.id)
          return [...updated, message.data]
        })
        break

      case "job_status_update":
        setJobs((prev) => {
          const safePrev = prev || []
          const updated = safePrev.filter((j) => j.id !== message.data.id)
          return [...updated, message.data]
        })
        break

      case "notification":
        setNotifications((prev) => {
          const safePrev = prev || []
          return [message.data, ...safePrev.slice(0, 49)]
        }) // Keep last 50
        break

      case "activity_feed":
        setActivities((prev) => {
          const safePrev = prev || []
          return [message.data, ...safePrev.slice(0, 99)]
        }) // Keep last 100
        break

      default:
        console.log("Unknown message type:", message.type)
    }
  }

  const { isConnected, connectionStatus, sendMessage } = useWebSocket({
    url: `ws://localhost:3001/ws?userId=${user?.id}`,
    onMessage: handleMessage,
    onConnect: () => {
      console.log("Real-time connection established")
    },
    onDisconnect: () => {
      console.log("Real-time connection lost")
    },
    onError: (error) => {
      console.error("Real-time connection error:", error)
    },
  })

  const markNotificationAsRead = (notificationId: string) => {
    setNotifications((prev) => {
      const safePrev = prev || []
      return safePrev.map((n) => (n.id === notificationId ? { ...n, is_read: true } : n))
    })
    sendMessage({
      type: "mark_notification_read",
      data: { notificationId },
    })
  }

  const clearAllNotifications = () => {
    setNotifications([])
    sendMessage({
      type: "clear_all_notifications",
      data: {},
    })
  }

  return {
    isConnected,
    connectionStatus,
    agents,
    jobs,
    notifications,
    activities,
    markNotificationAsRead,
    clearAllNotifications,
    sendMessage,
  }
}
