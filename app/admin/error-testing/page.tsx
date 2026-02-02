"use client"

import { ErrorTestingDashboard } from "@/components/admin/error-testing-dashboard"
import { ErrorBoundaryTest } from "@/components/test/error-boundary-test"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export default function ErrorTestingPage() {
  return (
    <div className="container mx-auto py-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Error Handling Testing</h1>
        <p className="text-gray-600 mt-2">
          Comprehensive testing dashboard for error handling, logging, and monitoring systems.
        </p>
      </div>

      <Tabs defaultValue="dashboard" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="dashboard">Test Dashboard</TabsTrigger>
          <TabsTrigger value="boundaries">Error Boundaries</TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard">
          <ErrorTestingDashboard />
        </TabsContent>

        <TabsContent value="boundaries">
          <ErrorBoundaryTest />
        </TabsContent>
      </Tabs>
    </div>
  )
}
