"use client"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/components/providers/auth-provider"
import { usePathname } from "next/navigation"
import Link from "next/link"
import {
  LayoutDashboard,
  Server,
  Briefcase,
  Calendar,
  Settings,
  Activity,
  Users,
  Shield,
  X,
  Building2,
  Building,
  Bell,
  Ticket,
} from "lucide-react"

interface SidebarProps {
  isOpen: boolean
  onClose: () => void
}

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Agents", href: "/agents", icon: Server },
  { name: "Clients", href: "/clients", icon: Building },
  { name: "Jobs", href: "/jobs", icon: Briefcase },
  { name: "Schedule", href: "/schedule", icon: Calendar },
  { name: "Activity", href: "/activity", icon: Activity },
]

const adminNavigation = [
  { name: "User Management", href: "/user-management", icon: Users },
  { name: "Requests", href: "/requests", icon: Ticket },
  { name: "Notification Channels", href: "/notification_channels", icon: Bell }, // Updated route
  { name: "Settings", href: "/settings", icon: Settings },
  { name: "Security", href: "/security", icon: Shield },
]

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { user } = useAuth() // Use user object instead of isAdmin
  const pathname = usePathname()

  const isAdmin = user?.role === "ADMIN"

  return (
    <>
      <div
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-200 transform transition-transform duration-300 ease-in-out lg:translate-x-0",
          isOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <div className="bg-blue-600 p-2 rounded-lg">
                <Building2 className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-semibold text-gray-900">DevOps</h1>
                <p className="text-sm text-gray-500">Orchestration</p>
              </div>
            </div>
            <Button variant="ghost" size="sm" className="lg:hidden" onClick={onClose}>
              <X className="h-5 w-5" />
            </Button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
            <div className="space-y-1">
              {navigation.map((item) => {
                const isActive = pathname === item.href
                return (
                  <Link key={item.name} href={item.href}>
                    <Button
                      variant={isActive ? "secondary" : "ghost"}
                      className={cn(
                        "w-full justify-start gap-3",
                        isActive && "bg-blue-50 text-blue-700 border-blue-200",
                      )}
                    >
                      <item.icon className="h-5 w-5" />
                      {item.name}
                    </Button>
                  </Link>
                )
              })}
            </div>

            {isAdmin && (
              <>
                <div className="pt-6 pb-2">
                  <h3 className="px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Administration</h3>
                </div>
                <div className="space-y-1">
                  {adminNavigation.map((item) => {
                    const isActive =
                      pathname === item.href ||
                      (item.href === "/user-management" && pathname.startsWith("/user-management")) ||
                      (item.href === "/notification_channels" && pathname.startsWith("/notification_channels")) // Added active state for notification channels
                    return (
                      <Link key={item.name} href={item.href}>
                        <Button
                          variant={isActive ? "secondary" : "ghost"}
                          className={cn(
                            "w-full justify-start gap-3",
                            isActive && "bg-blue-50 text-blue-700 border-blue-200",
                          )}
                        >
                          <item.icon className="h-5 w-5" />
                          {item.name}
                        </Button>
                      </Link>
                    )
                  })}
                </div>
              </>
            )}
          </nav>

          {/* Footer */}
          <div className="p-4 border-t border-gray-200">
            <div className="text-xs text-gray-500 text-center">
              <p>DevOps Platform v1.0</p>
              <p>© 2024 Your Company</p>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}