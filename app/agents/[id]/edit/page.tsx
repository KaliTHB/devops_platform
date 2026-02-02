// app/agents/[id]/edit/page.tsx - Agent edit page
import { Suspense } from 'react'
import { notFound } from 'next/navigation'
import { requireAuth } from '@/lib/auth-actions'
import { AgentEditForm } from '@/components/agents/edit/agent-edit-form'

interface AgentEditPageProps {
  params: {
    id: string
  }
}

function EditFormSkeleton() {
  return (
    <div className="space-y-6 w-full max-w-4xl mx-auto">
      {/* Header Skeleton */}
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-8 w-64 bg-gray-200 animate-pulse rounded" />
          <div className="h-4 w-48 bg-gray-200 animate-pulse rounded" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-6 w-16 bg-gray-200 animate-pulse rounded" />
          <div className="h-4 w-32 bg-gray-200 animate-pulse rounded" />
        </div>
      </div>

      {/* Tabs Skeleton */}
      <div className="space-y-4">
        <div className="flex space-x-1 border-b">
          <div className="h-10 w-32 bg-gray-200 animate-pulse rounded" />
          <div className="h-10 w-24 bg-gray-200 animate-pulse rounded" />
          <div className="h-10 w-28 bg-gray-200 animate-pulse rounded" />
        </div>

        {/* Configuration Form Skeleton */}
        <div className="border rounded-lg">
          <div className="p-6 space-y-4">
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

            <div className="space-y-2">
              <div className="h-4 w-24 bg-gray-200 animate-pulse rounded" />
              <div className="h-10 w-full bg-gray-200 animate-pulse rounded" />
            </div>

            <div className="space-y-2">
              <div className="h-4 w-20 bg-gray-200 animate-pulse rounded" />
              <div className="h-24 w-full bg-gray-200 animate-pulse rounded" />
            </div>
          </div>
        </div>

        {/* Buttons Skeleton */}
        <div className="flex justify-between">
          <div className="h-10 w-20 bg-gray-200 animate-pulse rounded" />
          <div className="flex gap-2">
            <div className="h-10 w-32 bg-gray-200 animate-pulse rounded" />
            <div className="h-10 w-32 bg-gray-200 animate-pulse rounded" />
          </div>
        </div>
      </div>
    </div>
  )
}

// Validate agent ID format
function isValidAgentId(id: string): boolean {
  // Check if it's a valid UUID format
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  return uuidRegex.test(id)
}

export default async function AgentEditPage({ params }: AgentEditPageProps) {
  // Ensure user is authenticated
  await requireAuth()
  
  // Validate agent ID format
  if (!isValidAgentId(params.id)) {
    notFound()
  }
  
  return (
    <div className="container mx-auto py-6">
      <Suspense fallback={<EditFormSkeleton />}>
        <AgentEditForm agentId={params.id} />
      </Suspense>
    </div>
  )
}

// Generate static params for known agents (optional optimization)
export async function generateStaticParams() {
  // This could fetch agent IDs from the database
  // For now, we'll return empty array to generate pages on-demand
  return []
}

// Generate metadata dynamically based on agent
export async function generateMetadata({ params }: AgentEditPageProps) {
  try {
    // Fetch agent name for better metadata (optional)
    const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/agents/${params.id}`, {
      cache: 'no-store'
    })
    
    if (response.ok) {
      const data = await response.json()
      if (data.success && data.agent) {
        return {
          title: `Edit ${data.agent.agent_name} - DevOps Platform`,
          description: `Edit configuration for agent ${data.agent.agent_name} (${data.agent.hostname})`,
        }
      }
    }
  } catch (error) {
    console.error('Error generating metadata:', error)
  }
  
  // Fallback metadata if API call fails
  return {
    title: 'Edit Agent - DevOps Platform',
    description: 'Edit agent configuration and JSON-based features',
  }
}