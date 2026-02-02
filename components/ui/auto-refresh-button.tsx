import React from "react"
import { RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"

interface AutoRefreshButtonProps {
  onRefresh: () => void
  isLoading?: boolean
  lastUpdated?: Date | null
  className?: string
  size?: "sm" | "default" | "lg"
  variant?: "default" | "outline" | "ghost"
}

export function AutoRefreshButton({
  onRefresh,
  isLoading = false,
  lastUpdated = null,
  className = "",
  size = "sm",
  variant = "outline"
}: AutoRefreshButtonProps) {
  const formatLastUpdated = (date: Date) => {
    const now = new Date()
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / 60000)
    
    if (diffInMinutes < 1) return "just now"
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`
    return date.toLocaleTimeString()
  }

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <Button
        onClick={onRefresh}
        disabled={isLoading}
        size={size}
        variant={variant}
        className="flex items-center gap-2"
      >
        <RefreshCw 
          className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} 
        />
        Refresh
      </Button>
      {lastUpdated && (
        <span className="text-xs text-gray-500">
          Updated {formatLastUpdated(lastUpdated)}
        </span>
      )}
    </div>
  )
}