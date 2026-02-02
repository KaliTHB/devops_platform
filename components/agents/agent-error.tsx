"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { AlertTriangle, RefreshCw } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"

interface AgentErrorProps {
  error: string
  agentId: string
  onRetry?: () => void
}

export function AgentError({ error, agentId, onRetry }: AgentErrorProps) {
  const router = useRouter()

  return (
    <div className="flex items-center justify-center min-h-[400px]">
      <Card className="max-w-md w-full">
        <CardHeader className="text-center">
          <div className="mx-auto w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-4">
            <AlertTriangle className="w-6 h-6 text-red-600" />
          </div>
          <CardTitle className="text-red-900">Failed to Load Agent</CardTitle>
        </CardHeader>
        <CardContent className="text-center space-y-4">
          <p className="text-gray-600 text-sm">
            Unable to load agent details. This could be due to:
          </p>
          <ul className="text-gray-600 text-sm text-left space-y-1">
            <li>• Agent not found</li>
            <li>• Database connection issues</li>
            <li>• Permission restrictions</li>
          </ul>
          
          <div className="bg-gray-50 p-3 rounded-md">
            <p className="text-xs text-gray-500 font-mono">
              Error: {error}
            </p>
          </div>

          <div className="flex gap-2 justify-center">
            {onRetry && (
              <Button onClick={onRetry} variant="outline" size="sm">
                <RefreshCw className="w-4 h-4 mr-2" />
                Try Again
              </Button>
            )}
            
            <Link href="/agents">
              <Button variant="outline" size="sm">
                Back to Agents
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}