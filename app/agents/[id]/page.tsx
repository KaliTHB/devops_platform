// app/agents/[id]/page.tsx - Enhanced agent detail page with proper token validation
'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from 'sonner'

import {
  Server,
  Settings,
  Terminal,
  Activity,
  Clock,
  MapPin,
  Cpu,
  HardDrive,
  Wifi,
  Shield,
  AlertCircle,
  CheckCircle,
  RefreshCw
} from 'lucide-react'

import { Agent } from '@/models'
import AgentJarManagement from '@/components/agents/agent-jar-management'
import {EmbeddedTerminal} from '@/components/terminal/embedded-terminal'

export default function AgentDetailPage() {
  const params = useParams()
  const agentId = params.id as string

  const [agent, setAgent] = useState<Agent | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Fetch agent data
  const fetchAgent = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/agents/${agentId}`)
      
      if (!response.ok) {
        throw new Error(`Failed to fetch agent: ${response.statusText}`)
      }
      
      const data = await response.json()
      setAgent(data.agent || data)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred'
      setError(errorMessage)
      toast.error(`Error loading agent: ${errorMessage}`)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (agentId) {
      fetchAgent()
    }
  }, [agentId])

  // Enhanced token validation functions
  const isValidToken = (token?: string | null): boolean => {
    return !!(token && typeof token === 'string' && token.trim().length > 0)
  }

  const isTokenExpired = (expiry?: string | null): boolean => {
    if (!expiry) return true
    try {
      const expiryDate = new Date(expiry)
      if (isNaN(expiryDate.getTime())) return true
      return expiryDate <= new Date()
    } catch {
      return true
    }
  }

  const getTokenBadgeVariant = (token?: string | null, expiry?: string | null): "default" | "destructive" | "secondary" => {
    if (!isValidToken(token)) return "destructive"
    if (isTokenExpired(expiry)) return "destructive" 
    return "default"
  }

  const getTokenStatusText = (token?: string | null, expiry?: string | null): string => {
    if (!isValidToken(token)) return "Missing"
    if (isTokenExpired(expiry)) return "Expired"
    return "Active"
  }

  // Format date helper
  const formatDate = (dateString?: string | null) => {
    if (!dateString) return 'Never'
    try {
      const date = new Date(dateString)
      if (isNaN(date.getTime())) return 'Invalid Date'
      return date.toLocaleString()
    } catch {
      return 'Invalid Date'
    }
  }

  // Get enabled features from feature_config
  const getEnabledFeatures = () => {
    if (!agent?.feature_config?.features) return []
    
    const features = []
    const config = agent.feature_config.features
    
    if (config.scrape_logs?.enabled || config.scrape_nodelogs?.enabled) features.push('Node Logs')
    if (config.scrape_metrics?.enabled || config.scrape_nodemetrics?.enabled) features.push('Node Metrics')
    if (config.scrape_dockerlogs?.enabled) features.push('Docker Logs')
    if (config.scrape_dockermetrics?.enabled) features.push('Docker Metrics')
    if (config.monitor_database?.enabled) features.push('Database Monitoring')
    if (config.monitor_services?.enabled) features.push('Service Monitoring')
    
    return features
  }

  // Status color mapping
  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'online': return 'bg-green-500'
      case 'offline': return 'bg-red-500'
      case 'maintenance': return 'bg-yellow-500'
      case 'error': return 'bg-red-500'
      default: return 'bg-gray-500'
    }
  }

  const getStatusBadgeVariant = (status: string): "default" | "destructive" | "secondary" => {
    switch (status?.toLowerCase()) {
      case 'online': return 'default'
      case 'offline': return 'destructive'
      case 'maintenance': return 'secondary'
      case 'error': return 'destructive'
      default: return 'secondary'
    }
  }

  // Handle agent updates
  const handleSetAgent = (updatedAgent: Agent | ((prev: Agent) => Agent)) => {
    if (typeof updatedAgent === 'function') {
      setAgent(prev => prev ? updatedAgent(prev) : null)
    } else {
      setAgent(updatedAgent)
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="w-8 h-8 animate-spin text-gray-400" />
          <span className="ml-2 text-gray-600">Loading agent details...</span>
        </div>
      </div>
    )
  }

  if (error || !agent) {
    return (
      <div className="container mx-auto p-6">
        <Card className="border-red-200 bg-red-50">
          <CardContent className="flex items-center p-6">
            <AlertCircle className="w-8 h-8 text-red-500 mr-4" />
            <div>
              <h3 className="font-semibold text-red-800">Error Loading Agent</h3>
              <p className="text-red-600">{error || 'Agent not found'}</p>
              <Button 
                variant="outline" 
                className="mt-2"
                onClick={() => window.location.reload()}
              >
                Retry
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Server className="w-8 h-8 text-blue-600" />
            <div>
              <h1 className="text-2xl font-bold">{agent.agent_name}</h1>
              <p className="text-gray-600">{agent.hostname}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className={`w-3 h-3 rounded-full ${getStatusColor(agent.status)}`} />
            <Badge variant={getStatusBadgeVariant(agent.status)}>
              {agent.status || 'Unknown'}
            </Badge>
          </div>
        </div>
        <Button variant="outline" onClick={fetchAgent}>
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="jar-management">JAR Management</TabsTrigger>
          <TabsTrigger value="terminal">Terminal</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* System Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Cpu className="w-5 h-5" />
                  System Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="font-medium text-gray-600">Hostname:</span>
                    <div className="font-mono bg-gray-50 px-2 py-1 rounded mt-1">
                      {agent.hostname || 'Unknown'}
                    </div>
                  </div>
                  <div>
                    <span className="font-medium text-gray-600">IP Address:</span>
                    <div className="font-mono bg-gray-50 px-2 py-1 rounded mt-1">
                      {agent.ip_address || 'Unknown'}
                    </div>
                  </div>
                  <div>
                    <span className="font-medium text-gray-600">Port:</span>
                    <div className="font-mono bg-gray-50 px-2 py-1 rounded mt-1">
                      {agent.port || 'N/A'}
                    </div>
                  </div>
                  <div>
                    <span className="font-medium text-gray-600">Version:</span>
                    <div className="font-mono bg-gray-50 px-2 py-1 rounded mt-1">
                      {agent.version || 'Unknown'}
                    </div>
                  </div>
                  <div>
                    <span className="font-medium text-gray-600">OS:</span>
                    <div className="font-mono bg-gray-50 px-2 py-1 rounded mt-1">
                      {agent.os || 'Unknown'}
                    </div>
                  </div>
                  <div>
                    <span className="font-medium text-gray-600">CPU Cores:</span>
                    <div className="font-mono bg-gray-50 px-2 py-1 rounded mt-1">
                      {agent.cpu || 'Unknown'}
                    </div>
                  </div>
                  <div>
                    <span className="font-medium text-gray-600">Memory:</span>
                    <div className="font-mono bg-gray-50 px-2 py-1 rounded mt-1">
                      {agent.memory ? `${agent.memory} GB` : 'Unknown'}
                    </div>
                  </div>
                  <div>
                    <span className="font-medium text-gray-600">Disk:</span>
                    <div className="font-mono bg-gray-50 px-2 py-1 rounded mt-1">
                      {agent.disk ? `${agent.disk} GB` : 'Unknown'}
                    </div>
                  </div>
                </div>

                {/* Environment */}
                <div>
                  <span className="font-medium text-gray-600">Environment:</span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {agent.environment && Array.isArray(agent.environment) && agent.environment.length > 0 ? (
                      agent.environment.map((env, index) => (
                        <Badge key={index} variant="outline" className="text-xs">
                          {env}
                        </Badge>
                      ))
                    ) : agent.environment && typeof agent.environment === 'string' ? (
                      <Badge variant="outline" className="text-xs">
                        {agent.environment}
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-xs">No environment set</Badge>
                    )}
                  </div>
                </div>

                {/* Features */}
                <div>
                  <span className="font-medium text-gray-600">Enabled Features:</span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {getEnabledFeatures().length > 0 ? (
                      getEnabledFeatures().map((feature) => (
                        <Badge key={feature} variant="secondary" className="text-xs">
                          {feature}
                        </Badge>
                      ))
                    ) : (
                      <Badge variant="outline" className="text-xs">No features enabled</Badge>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Status & Security */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="w-5 h-5" />
                  Status & Security
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h4 className="font-semibold mb-2">Timestamps</h4>
                  <div className="space-y-2 text-sm">
                    <div><span className="font-medium">Created:</span> {formatDate(agent.created_at)}</div>
                    <div><span className="font-medium">Updated:</span> {formatDate(agent.updated_at)}</div>
                    <div><span className="font-medium">Last Seen:</span> {formatDate(agent.last_seen)}</div>
                  </div>
                </div>
                <div>
                  <h4 className="font-semibold mb-2">Security</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center">
                      <span className="font-medium mr-2">Auth Token:</span>
                      <Badge 
                        variant={getTokenBadgeVariant(agent.auth_token, agent.token_expires_at)} 
                        className="text-xs"
                      >
                        {getTokenStatusText(agent.auth_token, agent.token_expires_at)}
                      </Badge>
                    </div>
                    <div className="flex items-center">
                      <span className="font-medium mr-2">Download Token:</span>
                      <Badge 
                        variant={getTokenBadgeVariant(agent.download_token, agent.token_expires_at)} 
                        className="text-xs"
                      >
                        {getTokenStatusText(agent.download_token, agent.token_expires_at)}
                      </Badge>
                    </div>
                    <div><span className="font-medium">Token Expires:</span> {formatDate(agent.token_expires_at)}</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="jar-management" className="space-y-6">
          <AgentJarManagement agent={agent} setAgent={handleSetAgent} />
        </TabsContent>

        <TabsContent value="terminal" className="space-y-6">
          <EmbeddedTerminal 
            agentId={agent.agent_id}
            agentName={agent.agent_name}
            agentStatus={agent.status}
            onStatusChange={(status: "online" | "offline" | "maintenance" | "error") => {
              setAgent(prev => prev ? { ...prev, status } : null)
            }}
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}