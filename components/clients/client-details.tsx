"use client"

import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Copy, Building, Calendar, Users, Server, Loader2 } from "lucide-react"
import Link from "next/link"
import { useState, useEffect } from "react"

interface ClientDetailsProps {
  clientId: string
}

interface Agent {
  id: string
  agent_name: string
  environment: string[]
  status: string
  created_at: string
}

interface ClientData {
  id: number
  uuid: string
  clientname: string
  description: string
  agentCount: number
  created_at: string
  updated_at: string
  agents: Agent[]
}

export function ClientDetails({ clientId }: ClientDetailsProps) {
  const [client, setClient] = useState<ClientData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchClient = async () => {
      try {
        setLoading(true)
        setError(null)

        const response = await fetch(`/api/clients/${clientId}`)

        if (!response.ok) {
          if (response.status === 404) {
            throw new Error("Client not found")
          }
          throw new Error("Failed to fetch client details")
        }

        const clientData = await response.json()
        setClient(clientData)
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load client")
      } finally {
        setLoading(false)
      }
    }

    if (clientId) {
      fetchClient()
    }
  }, [clientId])

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
  }

  const getEnvironmentColor = (env: string) => {
    switch (env) {
      case "production":
        return "bg-red-100 text-red-800"
      case "staging":
        return "bg-yellow-100 text-yellow-800"
      case "development":
        return "bg-blue-100 text-blue-800"
      case "testing":
        return "bg-purple-100 text-purple-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex items-center gap-2">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>Loading client details...</span>
        </div>
      </div>
    )
  }

  if (error || !client) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600 mb-4">{error || "Client not found"}</p>
        <Link href="/clients">
          <Button>Back to Clients</Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">{client.clientname}</h2>
            <p className="text-gray-600">{client.description || "No description provided"}</p>
          </div>
          <Badge variant="default">Active</Badge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
          <div className="flex items-center gap-3">
            <Building className="h-5 w-5 text-gray-400" />
            <div>
              <p className="text-sm text-gray-500">Client UUID</p>
              <div className="flex items-center gap-2">
                <p className="font-mono text-sm">{client.uuid}</p>
                <Button variant="ghost" size="sm" onClick={() => copyToClipboard(client.uuid)} className="h-6 w-6 p-0">
                  <Copy className="h-3 w-3" />
                </Button>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Users className="h-5 w-5 text-gray-400" />
            <div>
              <p className="text-sm text-gray-500">Total Agents</p>
              <p className="font-semibold">{client.agentCount}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Calendar className="h-5 w-5 text-gray-400" />
            <div>
              <p className="text-sm text-gray-500">Created</p>
              <p className="font-semibold">{new Date(client.created_at).toLocaleDateString()}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Calendar className="h-5 w-5 text-gray-400" />
            <div>
              <p className="text-sm text-gray-500">Last Updated</p>
              <p className="font-semibold">{new Date(client.updated_at).toLocaleDateString()}</p>
            </div>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Associated Agents</h3>
          <Link href="/agents">
            <Button variant="outline" size="sm">
              View All Agents
            </Button>
          </Link>
        </div>

        {client.agents.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Server className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p>No agents associated with this client yet.</p>
            <Link href="/agents/create" className="mt-2 inline-block">
              <Button variant="outline" size="sm">
                Create Agent
              </Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {client.agents.map((agent) => (
              <div key={agent.id} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-3">
                  <Server className="h-5 w-5 text-gray-400" />
                  <div>
                    <p className="font-medium">{agent.agent_name}</p>
                    <div className="flex gap-1 mt-1">
                      {(Array.isArray(agent.environment) ? agent.environment : [agent.environment]).map(
                        (env: string) => (
                          <Badge key={env} variant="secondary" className={getEnvironmentColor(env)}>
                            {env}
                          </Badge>
                        ),
                      )}
                    </div>
                  </div>
                </div>
                <Badge variant={agent.status === "online" ? "default" : "secondary"}>{agent.status}</Badge>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
