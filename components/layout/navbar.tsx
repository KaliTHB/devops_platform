"use client"

import { Button } from "@/components/ui/button"
import { UserMenu } from "@/components/auth/user-menu"
import { NotificationCenter } from "@/components/real-time/notification-center"
import { ConnectionStatus } from "@/components/real-time/connection-status"
import { Menu, Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import { useRealTime } from "@/hooks/use-real-time"

interface NavbarProps {
  onMenuClick: () => void
}

export function Navbar({ onMenuClick }: NavbarProps) {
  const { connectionStatus } = useRealTime()

  return (
    <header className="bg-white border-b border-gray-200 px-6 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" className="lg:hidden" onClick={onMenuClick}>
            <Menu className="h-5 w-5" />
          </Button>

          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input placeholder="Search agents, jobs, schedules..." className="pl-10 w-full md:w-80" />
          </div>
        </div>

        <div className="flex items-center gap-4">
          <ConnectionStatus status={connectionStatus} />
          <NotificationCenter />
          <UserMenu />
        </div>
      </div>
    </header>
  )
}
