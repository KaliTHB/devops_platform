// app/security/page.tsx - Simple version that works with default AuditLogsTab
"use client"
import { SecurityDashboard } from "@/components/admin/security-dashboard"
import { ActivityLogList } from "@/components/activity/activity-log-list"
import { SystemHealthMonitor } from "@/components/admin/system-health-monitor"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { BarChart3, FileText, Activity, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { AuditLogsTab } from '@/components/security/audit-logs-tab'
import { useState } from "react"

export const dynamic = "force-dynamic"

export default function SecurityPage() {
  const [refreshKey, setRefreshKey] = useState(0)

  const handleRefreshAll = () => {
    setRefreshKey(prev => prev + 1)
    // Force refresh by changing key prop
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Security Center</h1>
          <p className="text-gray-600 mt-2">Monitor security events, audit logs, threat detection, and system health</p>
        </div>
        
        {/* Global Refresh Button */}
        <Button 
          onClick={handleRefreshAll}
          variant="outline"
          className="flex items-center gap-2"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh All
        </Button>
      </div>

      {/* Main Tabs */}
      <Tabs defaultValue="charts" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="charts" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Security Analytics
          </TabsTrigger>
          <TabsTrigger value="audit-logs" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Audit Logs
          </TabsTrigger>
          <TabsTrigger value="system-health" className="flex items-center gap-2">
            <Activity className="h-4 w-4" />
            System Health
          </TabsTrigger>
        </TabsList>

        <TabsContent value="charts" className="mt-6">
          <SecurityDashboard key={`dashboard-${refreshKey}`} />
        </TabsContent>

        <TabsContent value="audit-logs" className="mt-6">
          <AuditLogsTab key={`audit-${refreshKey}`} />
        </TabsContent>

        <TabsContent value="system-health" className="mt-6">
          <SystemHealthMonitor key={`health-${refreshKey}`} />
        </TabsContent>
      </Tabs>
    </div>
  )
}