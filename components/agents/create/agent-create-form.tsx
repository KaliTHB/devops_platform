// components/agents/create/agent-create-form.tsx - Using existing base-url.ts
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
import { AlertCircle, Loader2, RefreshCw, X } from 'lucide-react'
import { toast } from 'sonner'
import { JsonEditor } from '@/components/ui/json-editor'
import { validateFeatureConfig, getDefaultFeatureConfig, getFeatureStatistics } from '@/lib/feature-list'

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

export function AgentCreateForm() {
  const router = useRouter()
  
  const [isLoading, setIsLoading] = useState(false)
  const [isLoadingClients, setIsLoadingClients] = useState(true)
  const [clients, setClients] = useState<Client[]>([])
  const [error, setError] = useState<string | null>(null)
  
  const [formData, setFormData] = useState({
    agent_name: '',
    hostname: '',
    ip_address: '',
    port: 22,
    client_uuid: '',
    description: '', // Optional field
    environment: [] as string[], // Add environment array
    feature_config: getDefaultFeatureConfig()
  })

  // Get base URL for API calls
  const baseUrl = getClientBaseUrl()

  // Load clients
  useEffect(() => {
    const fetchClients = async () => {
      try {
        setIsLoadingClients(true)
        
        // Debug API configuration in development
        if (process.env.NODE_ENV === 'development') {
          console.log(' API Base URL:', baseUrl)
        }
        
        const response = await fetch(`${baseUrl}/api/clients`)
        
        if (!response.ok) {
          throw new Error(`Failed to load clients: ${response.status} ${response.statusText}`)
        }
        
        const data = await response.json()
        setClients(data.clients || [])
      } catch (error) {
        console.error('Error fetching clients:', error)
        setError('Failed to load clients')
        toast.error('Failed to load clients')
      } finally {
        setIsLoadingClients(false)
      }
    }

    fetchClients()
  }, [baseUrl])

  // Handle input changes
  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  // Handle feature config change from JSON editor
  const handleFeatureConfigChange = (newConfig: any) => {
    setFormData(prev => ({
      ...prev,
      feature_config: newConfig || getDefaultFeatureConfig()
    }))
  }

  // Reset feature config to default
  const resetFeatureConfig = () => {
    const defaultConfig = getDefaultFeatureConfig()
    setFormData(prev => ({
      ...prev,
      feature_config: defaultConfig
    }))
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
  }

  // Remove environment
  const removeEnvironment = (env: string) => {
    const newEnvironments = formData.environment.filter(e => e !== env)
    setFormData(prev => ({
      ...prev,
      environment: newEnvironments
    }))
  }

  // Get enabled features count for summary
  const getEnabledFeaturesCount = () => {
    if (!formData.feature_config?.features) return 0
    return Object.values(formData.feature_config.features)
      .filter((feature: any) => feature?.enabled === true).length
  }

  // Get feature statistics
  const getStats = () => {
    return getFeatureStatistics(formData.feature_config)
  }

  // Get selected client
  const selectedClient = clients.find(c => c.uuid === formData.client_uuid)

  // Validate form
  const validateForm = (): string | null => {
    if (!formData.agent_name.trim()) {
      return 'Agent name is required'
    }
    if (!formData.hostname.trim()) {
      return 'Hostname is required'
    }
    if (!formData.ip_address.trim()) {
      return 'IP address is required'
    }
    if (!formData.client_uuid) {
      return 'Client selection is required'
    }
    if (formData.environment.length === 0) {
      return 'At least one environment must be selected'
    }
    if (!validateFeatureConfig(formData.feature_config)) {
      return 'Feature configuration is invalid'
    }
    return null
  }

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    const validationError = validateForm()
    if (validationError) {
      setError(validationError)
      toast.error(validationError)
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch(`${baseUrl}/api/agents`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          description: formData.description || null // Allow empty description
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || `Failed to create agent: ${response.status} ${response.statusText}`)
      }

      const data = await response.json()
      
      if (data.success && data.agent) {
        toast.success('Agent created successfully')
        router.push(`/agents/${data.agent.agent_id}`)
      } else {
        throw new Error(data.message || 'Failed to create agent')
      }
    } catch (error) {
      console.error('Error creating agent:', error)
      setError(error instanceof Error ? error.message : 'Failed to create agent')
      toast.error('Failed to create agent')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Tabs defaultValue="basic" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="basic">Basic Information</TabsTrigger>
          <TabsTrigger value="features">Feature Configuration</TabsTrigger>
        </TabsList>

        {/* Basic Information Tab */}
        <TabsContent value="basic" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Agent Details</CardTitle>
              <CardDescription>
                Configure the basic agent information and connection details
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
                    placeholder="e.g., prod-web-server-01"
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
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="ip_address">IP Address *</Label>
                  <Input
                    id="ip_address"
                    value={formData.ip_address}
                    onChange={(e) => handleInputChange('ip_address', e.target.value)}
                    placeholder="e.g., 192.168.1.100"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="port">Port</Label>
                  <Input
                    id="port"
                    type="number"
                    value={formData.port}
                    onChange={(e) => handleInputChange('port', parseInt(e.target.value) || 22)}
                    placeholder="22"
                    min="1"
                    max="65535"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="client_uuid">Client Environment *</Label>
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
                <Label>Environment(s) *</Label>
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
                    Please select at least one environment where this agent will run.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Features Tab */}
        <TabsContent value="features" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Feature Configuration</CardTitle>
              <CardDescription>
                Configure which capabilities this agent should have enabled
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

          {/* Feature Statistics */}
          {validateFeatureConfig(formData.feature_config) && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Feature Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 text-sm">
                  <div className="flex gap-4">
                    <span><strong>Total:</strong> {getStats().total_available}</span>
                    <span><strong>Enabled:</strong> {getStats().total_enabled}</span>
                    <span><strong>Disabled:</strong> {getStats().total_disabled}</span>
                  </div>
                  {getStats().enabled_features.length > 0 && (
                    <div>
                      <strong>Enabled Features:</strong>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {getStats().enabled_features.map(feature => (
                          <Badge key={feature} variant="secondary" className="text-xs">
                            {feature}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Configuration Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Configuration Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-medium">Agent:</span> {formData.agent_name || 'Unnamed'}
              </div>
              <div>
                <span className="font-medium">Target:</span> {formData.hostname || 'Not specified'}
              </div>
              <div>
                <span className="font-medium">Client:</span> {selectedClient?.name || 'Not selected'}
              </div>
              <div>
                <span className="font-medium">Environments:</span> {formData.environment.length > 0 ? formData.environment.join(', ') : 'None selected'}
              </div>
              <div>
                <span className="font-medium">Features:</span> {getEnabledFeaturesCount()} enabled
              </div>
            </div>
            
            {validateFeatureConfig(formData.feature_config) && (
              <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-sm text-green-800">
                  ✅ Configuration is valid and ready for agent creation
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Error Display */}
      {error && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Submit Button */}
      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push('/agents')}
          disabled={isLoading}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Creating Agent...
            </>
          ) : (
            'Create Agent'
          )}
        </Button>
      </div>
    </form>
  )
}