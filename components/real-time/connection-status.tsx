"use client"

import { Badge } from "@/components/ui/badge"
import { Wifi, WifiOff, AlertCircle, Loader2 } from "lucide-react"

interface ConnectionStatusProps {
  status: "connecting" | "connected" | "disconnected" | "error"
  className?: string
}

export function ConnectionStatus({ status, className }: ConnectionStatusProps) {
  const statusConfig = {
    connecting: {
      icon: Loader2,
      label: "Connecting",
      color: "bg-yellow-100 text-yellow-800",
      iconClass: "animate-spin",
    },
    connected: {
      icon: Wifi,
      label: "Live",
      color: "bg-green-100 text-green-800",
      iconClass: "",
    },
    disconnected: {
      icon: WifiOff,
      label: "Offline",
      color: "bg-gray-100 text-gray-800",
      iconClass: "",
    },
    error: {
      icon: AlertCircle,
      label: "Error",
      color: "bg-red-100 text-red-800",
      iconClass: "",
    },
  }

  const config = statusConfig[status]
  const Icon = config.icon

  return (
    <Badge className={`${config.color} ${className}`}>
      <Icon className={`h-3 w-3 mr-1 ${config.iconClass}`} />
      {config.label}
    </Badge>
  )
}
