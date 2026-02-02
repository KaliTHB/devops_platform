"use client"

import type React from "react"

import { useState } from "react"
import { Sidebar } from "@/components/layout/sidebar"
import { Navbar } from "@/components/layout/navbar"
import { cn } from "@/lib/utils"
import { LayoutErrorBoundary } from "@/components/error-boundary/layout-error-boundary"

interface AppLayoutProps {
  children: React.ReactNode
}

export function AppLayout({ children }: AppLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <LayoutErrorBoundary layoutName="App">
      <div className="min-h-screen bg-gray-50">
        {/* Mobile sidebar overlay */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-40 bg-black bg-opacity-50 lg:hidden" onClick={() => setSidebarOpen(false)} />
        )}

        <LayoutErrorBoundary layoutName="Sidebar">
          <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        </LayoutErrorBoundary>

        {/* Main content */}
        <div className={cn("lg:pl-64", "flex flex-col min-h-screen")}>
          <LayoutErrorBoundary layoutName="Navbar">
            <Navbar onMenuClick={() => setSidebarOpen(true)} />
          </LayoutErrorBoundary>
          <main className="flex-1 p-6">{children}</main>
        </div>
      </div>
    </LayoutErrorBoundary>
  )
}
