"use client"

import { useEffect, useState, useCallback } from "react"
import { StatsCards } from "@/components/dashboard/stats-cards"
import { AgentStatusGrid } from "@/components/dashboard/agent-status-grid"
import { RecentJobsList } from "@/components/dashboard/recent-jobs-list"
import { ActivityFeed } from "@/components/dashboard/activity-feed"
import { AutoRefreshButton } from "@/components/ui/auto-refresh-button"

export default function DashboardPage() {
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [user, setUser] = useState<any>(null)
  const [initialDataLoaded, setInitialDataLoaded] = useState(false)

  // Create refresh handlers for each component
  const [refreshTriggers, setRefreshTriggers] = useState({
    stats: 0,
    agents: 0,
    activities: 0,
    jobs: 0
  })

  // Get user info and trigger initial data load
  useEffect(() => {
    const fetchUserAndInitialize = async () => {
      try {
        const response = await fetch("/api/auth/user")
        if (response.ok) {
          const userData = await response.json()
          setUser(userData)
        } else {
          // Set a default user if auth fails, so dashboard can still load
          setUser({ name: "User", role: "USER" })
        }
      } catch (error) {
        console.error("Error fetching user:", error)
        // Set a default user if auth fails, so dashboard can still load
        setUser({ name: "User", role: "USER" })
      } finally {
        // Trigger initial data load for all components
        if (!initialDataLoaded) {
          console.log("[Dashboard] Triggering initial data load...")
          setRefreshTriggers({
            stats: 1,
            agents: 1,
            activities: 1,
            jobs: 1
          })
          setLastUpdated(new Date())
          setInitialDataLoaded(true)
        }
      }
    }

    fetchUserAndInitialize()
  }, [initialDataLoaded])

  const handleRefresh = useCallback(async () => {
    console.log("[Dashboard] Manual refresh triggered")
    setIsRefreshing(true)
    
    // Trigger refresh for all components by updating their trigger values
    setRefreshTriggers(prev => ({
      stats: prev.stats + 1,
      agents: prev.agents + 1,
      activities: prev.activities + 1,
      jobs: prev.jobs + 1
    }))
    
    setLastUpdated(new Date())
    
    // Simulate a brief loading state
    setTimeout(() => {
      setIsRefreshing(false)
    }, 1000)
  }, [])

  if (!user) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-48 mb-2"></div>
          <div className="h-4 bg-gray-200 rounded w-96"></div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-24 bg-gray-200 rounded animate-pulse"></div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header with Refresh Button */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600 mt-2">
            Welcome back, {user.name || 'User'}. Here's what's happening with your infrastructure.
          </p>
        </div>
        <AutoRefreshButton
          onRefresh={handleRefresh}
          isLoading={isRefreshing}
          lastUpdated={lastUpdated}
          className="mt-1"
        />
      </div>

      {/* Stats Cards - Load immediately on page open */}
      <StatsCards 
        autoRefresh={false} 
        refreshTrigger={refreshTriggers.stats}
      />

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Agent Status - Takes 2 columns on large screens */}
        <div className="lg:col-span-2">
          <AgentStatusGrid 
            autoRefresh={false}
            refreshTrigger={refreshTriggers.agents}
          />
        </div>

        {/* Activity Feed - Takes 1 column */}
        <div>
          <ActivityFeed 
            showSecurityInfo={user?.role === 'ADMIN'}  // Show security info only for admins
            maxItems={8}                               // Show up to 8 items
            autoRefresh={false}                        // Disable auto-refresh
            showFilters={false}                        // Hide filters in dashboard view
            refreshTrigger={refreshTriggers.activities}
          />
        </div>
      </div>

      {/* Recent Jobs */}
      <RecentJobsList 
        autoRefresh={false}
        refreshTrigger={refreshTriggers.jobs}
      />
    </div>
  )
}