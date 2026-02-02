// components/agents/agent-details.tsx
"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Server,
  Terminal,
  Settings,
  Trash2,
  Play,
  Pause,
  RefreshCw,
  Copy,
  Hash,
  Building2,
  Download,
  Shield,
  Key,
} from "lucide-react"
import Link from "next/link"
import { useState } from "react"

interface Agent {
  id: string
  agentNumber?: number
  name: string
  hostname: string
  ipAddress: string
  status: "online" | "offline" | "maintenance" | "error"
  os: string
  version: string
  lastSeen: string
  uptime: string
  description?: string
  tags?: string[]
  // FIXED: environment should be an array
  environment?: string[] | string
  environments?: string[] // Alternative field name from database
  client?: {
    id: string
    name: string
  }
  // Security fields
  authToken?: string
  downloadToken?: string
  tokenExpiry?: string
  securityLevel?: "HIGH" | "MEDIUM" | "LOW"
}

interface AgentDetailsProps {
  agent: Agent
}

const statusColors = {
  online: "bg-green-100 text-green-800",
  offline: "bg-red-100 text-red-800",
  maintenance: "bg-yellow-100 text-yellow-800",
  error: "bg-red-100 text-red-800",
}

const environmentColors = {
  production: "bg-red-100 text-red-800 border-red-200",
  staging: "bg-yellow-100 text-yellow-800 border-yellow-200",
  development: "bg-blue-100 text-blue-800 border-blue-200",
  testing: "bg-purple-100 text-purple-800 border-purple-200",
}

// FIXED: Helper function to get environments array
const getEnvironments = (agent: Agent): string[] => {
  // Try environments field first (from agent_status_view)
  if (agent.environments && Array.isArray(agent.environments)) {
    return agent.environments
  }
  
  // Fallback to environment field
  if (agent.environment) {
    if (Array.isArray(agent.environment)) {
      return agent.environment
    }
    if (typeof agent.environment === 'string') {
      return [agent.environment]
    }
  }
  
  // Default fallback
  return ['production']
}

export function AgentDetails({ agent }: AgentDetailsProps) {
  const [isDownloading, setIsDownloading] = useState(false)
  const [downloadError, setDownloadError] = useState<string | null>(null)
  const [securityInfo, setSecurityInfo] = useState<any>(null)

  // FIXED: Get environments as array
  const environments = getEnvironments(agent)

  const copyUUID = () => {
    if (typeof window !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(agent.id)
    }
  }

  const copyClientId = () => {
    if (agent.client?.id && typeof window !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(agent.client.id)
    }
  }

  const handleDownload = async () => {
    setIsDownloading(true)
    setDownloadError(null)
    
    try {
      const response = await fetch(`/api/agents/${agent.id}/download`, {
        method: 'POST'
      })
      
      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.style.display = 'none'
        a.href = url
        a.download = `agent-${agent.name}.jar`
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
      } else {
        throw new Error('Failed to download agent')
      }
    } catch (error) {
      console.error('Download failed:', error)
      setDownloadError('Failed to download agent. Please try again.')
    } finally {
      setIsDownloading(false)
    }
  }

  const handleGetSecurityInfo = async () => {
    try {
      const response = await fetch(`/api/agents/${agent.id}/security`)
      if (response.ok) {
        const data = await response.json()
        setSecurityInfo(data)
      }
    } catch (error) {
      console.error("Failed to get security info:", error)
    }
  }

  const testConnection = async () => {
    try {
      const response = await fetch(`/api/agents/${agent.id}/test-connection`, {
        method: 'POST'
      })
      
      if (response.ok) {
        const data = await response.json()
        alert(`Connection test successful: ${JSON.stringify(data)}`)
      } else {
        throw new Error(`Connection test failed: ${response.status}`)
      }
    } catch (error) {
      console.error("Connection test failed:", error)
      alert("Connection test failed. Please check agent status.")
    }
  }

  return (
    <div className="space-y-6">
      {/* Agent Information Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Server className="h-5 w-5" />
              {agent.name}
              {agent.securityLevel === "HIGH" && (
                <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                  <Shield className="h-3 w-3 mr-1" />
                  Secure
                </Badge>
              )}
            </CardTitle>
            <div className="flex items-center gap-2">
              <Badge className={statusColors[agent.status]}>
                {agent.status.toUpperCase()}
              </Badge>
              {/* FIXED: Display all environments */}
              {environments.map((env) => (
                <Badge 
                  key={env}
                  variant="outline" 
                  className={environmentColors[env as keyof typeof environmentColors] || "bg-gray-100 text-gray-800 border-gray-200"}
                >
                  {env.toUpperCase()}
                </Badge>
              ))}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Hash className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">Agent UUID:</span>
                <code className="text-xs bg-muted px-2 py-1 rounded font-mono">
                  {agent.id}
                </code>
                <Button variant="ghost" size="sm" onClick={copyUUID}>
                  <Copy className="h-3 w-3" />
                </Button>
              </div>
              
              {agent.client && (
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Client:</span>
                  <code className="text-xs bg-muted px-2 py-1 rounded font-mono">
                    {agent.client.name}
                  </code>
                  <Button variant="ghost" size="sm" onClick={copyClientId}>
                    <Copy className="h-3 w-3" />
                  </Button>
                </div>
              )}

              <div className="text-sm">
                <span className="font-medium">Hostname:</span> {agent.hostname}
              </div>
              <div className="text-sm">
                <span className="font-medium">IP Address:</span> {agent.ipAddress}
              </div>
              <div className="text-sm">
                <span className="font-medium">OS:</span> {agent.os}
              </div>
              
              {/* FIXED: Display environments nicely */}
              <div className="text-sm">
                <span className="font-medium">Environment{environments.length > 1 ? 's' : ''}:</span> 
                <span className="ml-1">{environments.join(', ')}</span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-sm">
                <span className="font-medium">Version:</span> {agent.version}
              </div>
              <div className="text-sm">
                <span className="font-medium">Last Seen:</span> {agent.lastSeen}
              </div>
              <div className="text-sm">
                <span className="font-medium">Uptime:</span> {agent.uptime}
              </div>
              {agent.tokenExpiry && (
                <div className="text-sm">
                  <span className="font-medium">Token Expires:</span>{" "}
                  <span className={new Date(agent.tokenExpiry) < new Date() ? "text-red-600" : ""}>
                    {new Date(agent.tokenExpiry).toLocaleString()}
                  </span>
                </div>
              )}
              {agent.tags && agent.tags.length > 0 && (
                <div className="text-sm">
                  <span className="font-medium">Tags:</span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {agent.tags.map((tag, index) => (
                      <Badge key={index} variant="secondary" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {agent.description && (
            <div className="mt-4">
              <span className="text-sm font-medium">Description:</span>
              <p className="text-sm text-muted-foreground mt-1">{agent.description}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Actions Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Agent Actions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            <Link href={`/agents/${agent.id}/edit`}>
              <Button variant="outline" size="sm">
                <Settings className="h-4 w-4 mr-2" />
                Configure
              </Button>
            </Link>
            
            <Link href={`/terminal?agent=${agent.id}`}>
              <Button variant="outline" size="sm">
                <Terminal className="h-4 w-4 mr-2" />
                Terminal
              </Button>
            </Link>

            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleDownload}
              disabled={isDownloading}
            >
              {isDownloading ? (
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Download className="h-4 w-4 mr-2" />
              )}
              {isDownloading ? 'Downloading...' : 'Download JAR'}
            </Button>

            <Button variant="outline" size="sm" onClick={testConnection}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Test Connection
            </Button>

            <Button variant="outline" size="sm" onClick={handleGetSecurityInfo}>
              <Key className="h-4 w-4 mr-2" />
              Security Info
            </Button>

            {agent.status === "online" ? (
              <Button variant="outline" size="sm">
                <Pause className="h-4 w-4 mr-2" />
                Pause Agent
              </Button>
            ) : (
              <Button variant="outline" size="sm">
                <Play className="h-4 w-4 mr-2" />
                Start Agent
              </Button>
            )}

            <Button variant="destructive" size="sm">
              <Trash2 className="h-4 w-4 mr-2" />
              Delete
            </Button>
          </div>

          {downloadError && (
            <div className="mt-2 text-sm text-red-600">
              {downloadError}
            </div>
          )}

          {securityInfo && (
            <div className="mt-4 p-3 bg-muted rounded">
              <div className="text-sm font-medium mb-2">Security Information:</div>
              <pre className="text-xs overflow-auto">
                {JSON.stringify(securityInfo, null, 2)}
              </pre>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}