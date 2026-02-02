// app/agents/create/page.tsx - Complete agent create page
import { Suspense } from 'react'
import { requireAuth } from '@/lib/auth-actions'
import { AgentCreateForm } from '@/components/agents/create/agent-create-form'
import { Card, CardContent } from '@/components/ui/card'

export const metadata = {
  title: 'Create Agent - DevOps Platform',
  description: 'Create a new monitoring agent with JSON-based feature configuration loaded from feature definitions',
}

function FormSkeleton() {
  return (
    <div className="space-y-6 w-full max-w-4xl mx-auto">
      {/* Header Skeleton */}
      <div className="mb-6">
        <div className="h-8 w-64 bg-gray-200 animate-pulse rounded mb-2" />
        <div className="h-4 w-96 bg-gray-200 animate-pulse rounded" />
      </div>

      {/* Basic Information Skeleton */}
      <Card>
        <CardContent className="p-6 space-y-4">
          <div className="space-y-2">
            <div className="h-6 w-48 bg-gray-200 animate-pulse rounded" />
            <div className="h-4 w-72 bg-gray-200 animate-pulse rounded" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="h-4 w-20 bg-gray-200 animate-pulse rounded" />
              <div className="h-10 w-full bg-gray-200 animate-pulse rounded" />
            </div>
            <div className="space-y-2">
              <div className="h-4 w-20 bg-gray-200 animate-pulse rounded" />
              <div className="h-10 w-full bg-gray-200 animate-pulse rounded" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="h-4 w-24 bg-gray-200 animate-pulse rounded" />
              <div className="h-10 w-full bg-gray-200 animate-pulse rounded" />
            </div>
            <div className="space-y-2">
              <div className="h-4 w-16 bg-gray-200 animate-pulse rounded" />
              <div className="h-10 w-full bg-gray-200 animate-pulse rounded" />
            </div>
          </div>
          <div className="space-y-2">
            <div className="h-4 w-32 bg-gray-200 animate-pulse rounded" />
            <div className="h-10 w-full bg-gray-200 animate-pulse rounded" />
          </div>
          <div className="space-y-2">
            <div className="h-4 w-20 bg-gray-200 animate-pulse rounded" />
            <div className="h-24 w-full bg-gray-200 animate-pulse rounded" />
          </div>
        </CardContent>
      </Card>

      {/* Feature Configuration Skeleton */}
      <Card>
        <CardContent className="p-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <div className="h-6 w-48 bg-gray-200 animate-pulse rounded" />
                <div className="h-4 w-96 bg-gray-200 animate-pulse rounded" />
              </div>
              <div className="flex items-center gap-2">
                <div className="h-6 w-24 bg-gray-200 animate-pulse rounded" />
                <div className="h-8 w-32 bg-gray-200 animate-pulse rounded" />
              </div>
            </div>
            <div className="h-96 w-full bg-gray-200 animate-pulse rounded" />
          </div>
        </CardContent>
      </Card>

      {/* Configuration Summary Skeleton */}
      <Card>
        <CardContent className="p-6">
          <div className="space-y-4">
            <div className="h-6 w-48 bg-gray-200 animate-pulse rounded" />
            <div className="grid grid-cols-2 gap-4">
              <div className="h-4 w-32 bg-gray-200 animate-pulse rounded" />
              <div className="h-4 w-36 bg-gray-200 animate-pulse rounded" />
              <div className="h-4 w-28 bg-gray-200 animate-pulse rounded" />
              <div className="h-4 w-40 bg-gray-200 animate-pulse rounded" />
            </div>
            <div className="h-16 w-full bg-gray-200 animate-pulse rounded" />
          </div>
        </CardContent>
      </Card>

      {/* Submit Button Skeleton */}
      <div className="flex justify-end gap-2">
        <div className="h-10 w-20 bg-gray-200 animate-pulse rounded" />
        <div className="h-10 w-32 bg-gray-200 animate-pulse rounded" />
      </div>
    </div>
  )
}

export default async function AgentCreatePage() {
  // Ensure user is authenticated
  await requireAuth()
  
  return (
    <div className="container mx-auto py-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Create New Agent</h1>
        <p className="text-muted-foreground mt-2">
          Configure a new monitoring agent with JSON-based feature settings loaded from your feature definitions
        </p>
      </div>
      
      <Suspense fallback={<FormSkeleton />}>
        <AgentCreateForm />
      </Suspense>
    </div>
  )
}