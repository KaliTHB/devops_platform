"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { LiveTerminal } from "@/components/real-time/live-terminal"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"
import { useAuth } from "@/components/providers/auth-provider"

interface TerminalPageProps {
  params: {
    id: string
  }
}

export default function TerminalPage({ params }: TerminalPageProps) {
  const { user, isLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/login")
    }
  }, [user, isLoading, router])

  if (isLoading) {
    return <div>Loading...</div>
  }

  if (!user) {
    return null
  }

  // In real app, fetch agent data from API
  const agent = {
    id: params.id,
    name: "web-server-01",
    hostname: "web01.company.com",
    status: "online" as const,
  }

  const handleBack = () => {
    router.push(`/agents/${params.id}`)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="sm" onClick={handleBack} className="flex items-center gap-2 bg-transparent">
          <ArrowLeft className="h-4 w-4" />
          Back to Agent
        </Button>
      </div>

      <div>
        <h1 className="text-3xl font-bold text-gray-900">Terminal Access</h1>
        <p className="text-gray-600 mt-2">
          Interactive terminal session with {agent.name} ({agent.hostname})
        </p>
      </div>

      <LiveTerminal agentId={agent.id} agentName={agent.name} />
    </div>
  )
}
