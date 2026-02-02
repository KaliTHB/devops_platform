// components/agents/edit/agent-edit-form.tsx - Using existing base-url.ts
"use client"

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Checkbox } from '@/components/ui/checkbox'
import { AlertCircle, Loader2, Save, Settings, Download, RefreshCw, X } from 'lucide-react'
import { toast } from 'sonner'
import { JsonEditor } from '@/components/ui/json-editor'
import { validateFeatureConfig, getDefaultFeatureConfig } from '@/lib/feature-list'

interface Agent {
  agent_id: string
  agent_name: string
  hostname: string
  ip_address: string
  port: number
  description: string
  environment: string[]
  client_uuid: string
  status: string
  feature_config: any
  version?: string
  last_seen?: string
  created_at: string
  updated_at: string
}

interface Client {
  uuid: string
  name: string
  description?: string
}

// Environment options
const environmentOptions = [
  { value: 'production', label: 'Production', color: 'bg-red-500' },
  { value: 'staging', label: 'Staging', color: 'bg-yellow-500' },
  { value: 'development', label: 'Development', color: 'bg-blue-500' },
  { value: 'testing', label: 'Testing', color: 'bg-purple-500' }
]

interface AgentEditFormProps {
  agentId: string
}

/**
 * Client-side base URL resolver - Simplified and more robust
 */
function getClientBaseUrl(): string {
  // Always use window.location in the browser - this is the most reliable approach
  if (typeof window !== 'undefined') {
    const baseUrl = `${window.location.protocol}//${window.location.host}`
    console.log('✅ Using window location:', baseUrl)
    return baseUrl
  }
  
  // Server-side fallback (should rarely be used for client components)
  if (process.env.NEXT_PUBLIC_API_URL) {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL.replace(/\/$/, '')
    console.log('✅ Using NEXT_PUBLIC_API_URL:', apiUrl)
    
    if (!apiUrl.startsWith('http://') && !apiUrl.startsWith('https://')) {
      const isIP = /^(\d{1,3}\.){3}\d{1,3}(:\d+)?$/.test(apiUrl)
      const isLocalhost = apiUrl.includes('localhost') || apiUrl.includes('127.0.0.1')
      const protocol = (isIP || isLocalhost) ? 'http' : 'https'
      return `${protocol}://${apiUrl}`
    }
    return apiUrl
  }
  
  // Development fallback
  if (process.env.NODE_ENV === 'development') {
    console.log('✅ Using development fallback')
    return 'http://localhost:3000'
  }
  
  // This should never happen in practice
  throw new Error('Unable to determine base URL - this should not happen in a browser environment')
}

export function AgentEditForm({ agentId }: AgentEditFormProps) {
  const router = useRouter()
  
  const [isLoading, setIsLoading] = useState(false)
  const [isLoadingAgent, setIsLoadingAgent] = useState(true)
  const [isLoadingClients, setIsLoadingClients] = useState(true)
  const [isRegeneratingJar, setIsRegeneratingJar] = useState(false)
  const [agent, setAgent] = useState<Agent | null>(null)
  const [clients, setClients] = useState<Client[]>([])
  const [error, setError] = useState<string | null>(null)
  const [hasChanges, setHasChanges] = useState(false)
  
  const [formData, setFormData] = useState({
    agent_name: '',
    hostname: '', // Now editable
    client_uuid: '', // Now editable
    description: '',
    environment: [] as string[], // Add environment array
    feature_config: getDefaultFeatureConfig()
  })

  // Get base URL for API calls
  const baseUrl = getClientBaseUrl()

  // Load agent data
  useEffect(() => {
    const fetchAgent = async () => {
      try {
        setIsLoadingAgent(true)
        
        // Debug API configuration in development
        if (process.env.NODE_ENV === 'development') {
          console.log(' API Base URL:', baseUrl)
        }
        
        const response = await fetch(`${baseUrl}/api/agents/${agentId}`)
        
        if (!response.ok) {
          throw new Error(`Failed to load agent: ${response.status} ${response.statusText}`)
        }
        
        const data = await response.json()
        
        if (data.success && data.agent) {
          setAgent(data.agent)
          setFormData({
            agent_name: data.agent.agent_name,
            hostname: data.agent.hostname, // Now editable
            client_uuid: data.agent.client_uuid, // Now editable
            description: data.agent.description || '', // Optional
            environment: data.agent.environment || data.agent.environments || [], // Handle both field names
            feature_config: data.agent.feature_config || getDefaultFeatureConfig()
          })
        } else {
          throw new Error('Agent not found')
        }
      } catch (error) {
        console.error('Error fetching agent:', error)
        setError('Failed to load agent')
        toast.error('Failed to load agent')
      } finally {
        setIsLoadingAgent(false)
      }
    }

    const fetchClients = async () => {
      try {
        setIsLoadingClients(true)
        const response = await fetch(`${baseUrl}/api/clients`)
        
        if (!response.ok) {
          throw new Error(`Failed to load clients: ${response.status} ${response.statusText}`)
        }
        
        const data = await response.json()
        setClients(data.clients || [])
      } catch (error) {
        console.error('Error fetching clients:', error)
        toast.error('Failed to load clients')
      } finally {
        setIsLoadingClients(false)
      }
    }

    fetchAgent()
    fetchClients()
  }, [agentId, baseUrl])

  // Handle input changes
  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
    setHasChanges(true)
  }

  // Handle feature config change from JSON editor
  const handleFeatureConfigChange = (newConfig: any) => {
    setFormData(prev => ({
      ...prev,
      feature_config: newConfig || getDefaultFeatureConfig()
    }))
    setHasChanges(true)
  }

  // Reset feature config to default
  const resetFeatureConfig = () => {
    const defaultConfig = getDefaultFeatureConfig()
    setFormData(prev => ({
      ...prev,
      feature_config: defaultConfig
    }))
    setHasChanges(true)
    toast.success('Feature configuration reset to defaults')
  }

  // Handle environment changes
  const handleEnvironmentChange = (env: string, checked: boolean) => {
    const newEnvironments = checked 
      ? [...formData.environment, env]
      : formData.environment.filter(e => e !== env)
    
    setFormData(prev => ({
      ...prev,
      environment: newEnvironments
    }))
    setHasChanges(true)
  }

  // Remove environment
  const removeEnvironment = (env: string) => {
    const newEnvironments = formData.environment.filter(e => e !== env)
    setFormData(prev => ({
      ...prev,
      environment: newEnvironments
    }))
    setHasChanges(true)
  }

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!hasChanges) {
      toast.info('No changes to save')
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch(`${baseUrl}/api/agents/${agentId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          agent_name: formData.agent_name,
          hostname: formData.hostname, // Now allowed to change
          client_uuid: formData.client_uuid, // Now allowed to change
          description: formData.description || null, // Optional - can be null/empty
          environment: formData.environment, // Include environment
          feature_config: formData.feature_config
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || `Failed to update agent: ${response.status} ${response.statusText}`)
      }

      const data = await response.json()
      
      if (data.success) {
        setHasChanges(false)
        toast.success('Agent updated successfully')
        // Redirect to agents list after successful update
        setTimeout(() => {
          router.push('/agents')
        }, 1000) // Small delay to show the success message
      } else {
        throw new Error(data.message || 'Failed to update agent')
      }
    } catch (error) {
      console.error('Error updating agent:', error)
      setError(error instanceof Error ? error.message : 'Failed to update agent')
      toast.error('Failed to update agent')
    } finally {
      setIsLoading(false)
    }
  }

  // Handle JAR regeneration
  const handleRegenerateJar = async () => {
    setIsRegeneratingJar(true)
    
    try {
      const response = await fetch(`${baseUrl}/api/agents/${agentId}/jar`, {
        method: 'POST',
      })

      if (!response.ok) {
        throw new Error(`Failed to regenerate JAR file: ${response.status} ${response.statusText}`)
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `agent-${agent?.agent_name || agentId}.jar`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      toast.success('JAR file regenerated and downloaded')
    } catch (error) {
      console.error('Error regenerating JAR:', error)
      toast.error('Failed to regenerate JAR file')
    } finally {
      setIsRegeneratingJar(false)
    }
  }

  if (isLoadingAgent) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  if (!agent) {
    return (
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>Agent not found</AlertDescription>
      </Alert>
    )
  }

  const selectedClient = clients.find(c => c.uuid === formData.client_uuid)

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Tabs defaultValue="basic" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="basic">Basic Settings</TabsTrigger>
          <TabsTrigger value="features">Feature Configuration</TabsTrigger>
        </TabsList>

        {/* Basic Settings Tab */}
        <TabsContent value="basic" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Agent Information</CardTitle>
              <CardDescription>
                Update basic agent configuration and connection details
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="agent_name">Agent Name *</Label>
                  <Input
                    id="agent_name"
                    value={formData.agent_name}
                    onChange={(e) => handleInputChange('agent_name', e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="hostname">Hostname *</Label>
                  <Input
                    id="hostname"
                    value={formData.hostname}
                    onChange={(e) => handleInputChange('hostname', e.target.value)}
                    placeholder="e.g., web-server-01.company.com"
                    required
                  />
                  <p className="text-xs text-muted-foreground">
                    Hostname can now be changed after creation
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="client">Client Environment *</Label>
                <Select 
                  value={formData.client_uuid} 
                  onValueChange={(value) => handleInputChange('client_uuid', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={isLoadingClients ? "Loading clients..." : "Select client environment"} />
                  </SelectTrigger>
                  <SelectContent>
                    {clients.map((client) => (
                      <SelectItem key={client.uuid} value={client.uuid}>
                        {client.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Client assignment can now be changed after creation
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  placeholder="Optional description of this agent's purpose"
                  rows={3}
                />
                <p className="text-xs text-muted-foreground">
                  Description is optional and can be left empty
                </p>
              </div>

              {/* Environment Selection */}
              <div className="space-y-3">
                <Label>Environment(s)</Label>
                <div className="grid grid-cols-2 gap-3">
                  {environmentOptions.map((env) => (
                    <div key={env.value} className="flex items-center space-x-2">
                      <Checkbox
                        id={`env-${env.value}`}
                        checked={formData.environment.includes(env.value)}
                        onCheckedChange={(checked) => 
                          handleEnvironmentChange(env.value, checked as boolean)
                        }
                        disabled={isLoading}
                      />
                      <Label htmlFor={`env-${env.value}`} className="flex items-center space-x-2 cursor-pointer">
                        <div className={`w-3 h-3 rounded-full ${env.color}`}></div>
                        <span>{env.label}</span>
                      </Label>
                    </div>
                  ))}
                </div>
                
                {/* Selected Environments Display */}
                {formData.environment.length > 0 && (
                  <div className="space-y-2">
                    <Label className="text-sm text-muted-foreground">Selected Environments:</Label>
                    <div className="flex flex-wrap gap-2">
                      {formData.environment.map((env) => {
                        const envOption = environmentOptions.find(e => e.value === env)
                        return (
                          <Badge key={env} variant="outline" className="flex items-center space-x-1">
                            <div className={`w-2 h-2 rounded-full ${envOption?.color || 'bg-gray-500'}`}></div>
                            <span>{envOption?.label || env}</span>
                            <X 
                              className="h-3 w-3 cursor-pointer hover:text-red-500 ml-1" 
                              onClick={() => removeEnvironment(env)}
                            />
                          </Badge>
                        )
                      })}
                    </div>
                  </div>
                )}

                {formData.environment.length === 0 && (
                  <p className="text-sm text-muted-foreground italic">
                    No environments selected - agent will use default environment settings.
                  </p>
                )}
              </div>

              {/* Agent Status Information */}
              <div className="mt-6 pt-4 border-t">
                <h4 className="font-medium mb-2">Current Status</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="font-medium">Status:</span>
                    <Badge className="ml-2" variant={agent.status === 'online' ? 'default' : 'secondary'}>
                      {agent.status}
                    </Badge>
                  </div>
                  <div>
                    <span className="font-medium">Last Seen:</span> {agent.last_seen ? new Date(agent.last_seen).toLocaleString() : 'Never'}
                  </div>
                  <div>
                    <span className="font-medium">Version:</span> {agent.version || 'Unknown'}
                  </div>
                  <div>
                    <span className="font-medium">Created:</span> {new Date(agent.created_at).toLocaleDateString()}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Features Tab */}
        <TabsContent value="features" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Feature Configuration
              </CardTitle>
              <CardDescription>
                Configure agent capabilities and data collection features
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">Configuration JSON</h4>
                    <p className="text-sm text-muted-foreground">
                      Advanced feature configuration using JSON editor
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={resetFeatureConfig}
                  >
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Reset to Defaults
                  </Button>
                </div>
                
                <JsonEditor
                  value={formData.feature_config}
                  onChange={handleFeatureConfigChange}
                  className="min-h-[300px]"
                />
                
                {!validateFeatureConfig(formData.feature_config) && (
                  <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      Invalid feature configuration. Please check the JSON syntax and structure.
                    </AlertDescription>
                  </Alert>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Error Display */}
      {error && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Submit Buttons */}
      <div className="flex justify-between">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push('/agents')}
          disabled={isLoading}
        >
          Cancel
        </Button>
        
        <div className="flex gap-2">
          
          <Button type="submit" disabled={isLoading || !hasChanges}>
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </>
            )}
          </Button>
        </div>
      </div>
    </form>
  )
}