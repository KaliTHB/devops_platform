"use client"

import React from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { CheckCircle, Settings, Terminal, Zap, Container, Server, Database } from 'lucide-react'
import { AgentFormData, Client } from '@/models/forms'
import { getFeatureStatistics } from '@/lib/feature-list'

interface AgentReviewConfigProps {
  formData: AgentFormData
  agentUuid: string          // ✅ ADD: Separate UUID prop instead of accessing formData.uuid
  clients: Client[]
}

const environmentOptions = [
  { value: 'production', label: 'Production', color: 'bg-red-500' },
  { value: 'staging', label: 'Staging', color: 'bg-yellow-500' },
  { value: 'development', label: 'Development', color: 'bg-blue-500' },
  { value: 'testing', label: 'Testing', color: 'bg-purple-500' }
]

// ✅ DYNAMIC: Get feature icon based on name and category (no icon property in FeatureDefinition)
const getFeatureIcon = (featureName: string, category?: string) => {
  // Determine icon based on feature name patterns
  if (featureName.includes('log')) {
    return <Terminal className="h-4 w-4" />
  }
  if (featureName.includes('metric')) {
    return <Zap className="h-4 w-4" />
  }
  if (featureName.includes('docker')) {
    return <Container className="h-4 w-4" />
  }
  if (featureName.includes('security') || featureName.includes('scan')) {
    return <Server className="h-4 w-4" />
  }
  if (featureName.includes('database') || featureName.includes('db')) {
    return <Database className="h-4 w-4" />
  }
  
  // Fallback to category-based icons
  const categoryIcons: Record<string, JSX.Element> = {
    logging: <Terminal className="h-4 w-4" />,
    monitoring: <Zap className="h-4 w-4" />,
    security: <Server className="h-4 w-4" />,
    database: <Database className="h-4 w-4" />,
    performance: <Zap className="h-4 w-4" />,
    custom: <Settings className="h-4 w-4" />
  }
  
  return categoryIcons[category || 'custom'] || <Settings className="h-4 w-4" />
}

export function AgentReviewConfig({
  formData,
  agentUuid,              // ✅ FIXED: Use separate agentUuid prop
  clients
}: AgentReviewConfigProps) {
  
  // Get selected client
  const selectedClient = clients.find(c => c.uuid === formData.client_uuid)
  
  // ✅ DYNAMIC: Get feature statistics using feature-list functions
  const getEnabledFeatures = () => {
    if (!formData.feature_config?.features) return []
    
    return Object.entries(formData.feature_config.features)
      .filter(([_, config]: [string, any]) => config?.enabled === true)
      .map(([name, config]: [string, any]) => ({
        name,
        displayName: config?.displayName || name,
        category: config?.category || 'custom',
        description: config?.description || 'No description available'
      }))
  }

  const enabledFeatures = getEnabledFeatures()
  const stats = getFeatureStatistics(formData.feature_config || {})

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CheckCircle className="h-5 w-5" />
          Review Configuration
        </CardTitle>
        <CardDescription>
          Review all agent settings before creating
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        
        {/* Basic Information */}
        <div>
          <h3 className="font-semibold mb-3 flex items-center gap-2">
            <Settings className="h-4 w-4" />
            Basic Information
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <Label className="text-sm text-muted-foreground">Agent Name</Label>
              <p className="font-medium">{formData.agent_name || 'Not specified'}</p>
            </div>
            <div>
              <Label className="text-sm text-muted-foreground">Hostname</Label>
              <p className="font-mono">{formData.hostname || 'Not specified'}</p>
            </div>
            <div className="md:col-span-2">
              <Label className="text-sm text-muted-foreground">UUID</Label>
              <p className="font-mono text-sm break-all">{agentUuid}</p> {/* ✅ FIXED: Use agentUuid prop */}
            </div>
          </div>
        </div>

        <Separator />

        {/* Network Configuration */}
        <div>
          <h3 className="font-semibold mb-3">Network Configuration</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <Label className="text-sm text-muted-foreground">IP Address</Label>
              <p className="font-mono">{formData.ip_address || 'Not specified'}</p>
            </div>
            <div>
              <Label className="text-sm text-muted-foreground">Port</Label>
              <p>{formData.port || 22}</p>
            </div>
            <div>
              <Label className="text-sm text-muted-foreground">Client</Label>
              <p>{selectedClient?.name || 'Not selected'}</p>
              {selectedClient?.description && (
                <p className="text-xs text-muted-foreground mt-1">{selectedClient.description}</p>
              )}
            </div>
          </div>
        </div>

        <Separator />

        {/* Environment Configuration */}
        <div>
          <h3 className="font-semibold mb-3">Environment Configuration</h3>
          <div className="flex flex-wrap gap-2">
            {formData.environment.map(env => {
              const envOption = environmentOptions.find(opt => opt.value === env)
              return (
                <Badge 
                  key={env} 
                  variant="secondary"
                  className={envOption ? `${envOption.color} text-white` : ''}
                >
                  {envOption?.label || env}
                </Badge>
              )
            })}
          </div>
        </div>

        <Separator />

        {/* Description */}
        {formData.description && (
          <>
            <div>
              <h3 className="font-semibold mb-3">Description</h3>
              <p className="text-sm text-muted-foreground bg-gray-50 p-3 rounded-md">
                {formData.description}
              </p>
            </div>
            <Separator />
          </>
        )}

        {/* ✅ DYNAMIC: Feature Configuration using feature statistics */}
        <div>
          <h3 className="font-semibold mb-3 flex items-center gap-2">
            <Settings className="h-4 w-4" />
            Feature Configuration
          </h3>
          
          {/* Feature Statistics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
            <div className="text-center p-2 bg-blue-50 rounded">
              <div className="font-bold text-blue-600">{stats.total_available}</div>
              <div className="text-xs text-blue-600">Total</div>
            </div>
            <div className="text-center p-2 bg-green-50 rounded">
              <div className="font-bold text-green-600">{stats.total_enabled}</div>
              <div className="text-xs text-green-600">Enabled</div>
            </div>
            <div className="text-center p-2 bg-orange-50 rounded">
              <div className="font-bold text-orange-600">{stats.total_available - stats.total_enabled}</div>
              <div className="text-xs text-orange-600">Disabled</div>
            </div>
            <div className="text-center p-2 bg-purple-50 rounded">
              <div className="font-bold text-purple-600">{Object.keys(stats.category_breakdown).length}</div>
              <div className="text-xs text-purple-600">Categories</div>
            </div>
          </div>

          {/* ✅ DYNAMIC: Enabled Features List */}
          {enabledFeatures.length > 0 ? (
            <div className="space-y-3">
              <div className="text-sm font-medium">Enabled Features ({enabledFeatures.length})</div>
              <div className="grid gap-2">
                {enabledFeatures.map(feature => (
                  <div key={feature.name} className="flex items-start gap-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                    <div className="text-green-600 mt-0.5">
                      {getFeatureIcon(feature.name, feature.category)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-medium text-green-900">{feature.displayName}</h4>
                        <Badge variant="outline" className="text-xs">
                          {feature.name}
                        </Badge>
                        <Badge variant="secondary" className="text-xs">
                          {feature.category}
                        </Badge>
                      </div>
                      <p className="text-sm text-green-700 mt-1">{feature.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Settings className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>No features enabled</p>
              <p className="text-sm">Go back to enable monitoring features</p>
            </div>
          )}

          {/* ✅ DYNAMIC: Category Breakdown */}
          {Object.keys(stats.category_breakdown).length > 0 && (
            <div className="mt-4">
              <div className="text-sm font-medium mb-2">Features by Category</div>
              <div className="flex flex-wrap gap-2">
                {Object.entries(stats.category_breakdown).map(([category, count]) => (
                  <Badge key={category} variant="outline" className="text-xs">
                    {category.charAt(0).toUpperCase() + category.slice(1)}: {count}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ✅ DYNAMIC: Configuration Preview */}
        {formData.feature_config && Object.keys(formData.feature_config).length > 0 && (
          <>
            <Separator />
            <div>
              <h3 className="font-semibold mb-3">Configuration Preview</h3>
              <div className="bg-gray-50 p-3 rounded-md">
                <div className="text-xs text-muted-foreground mb-2">JSON Configuration (first 500 characters)</div>
                <pre className="text-xs font-mono text-gray-700 whitespace-pre-wrap break-all">
                  {JSON.stringify(formData.feature_config, null, 2).substring(0, 500)}
                  {JSON.stringify(formData.feature_config, null, 2).length > 500 && '...'}
                </pre>
              </div>
            </div>
          </>
        )}

        {/* Summary */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start gap-2">
            <CheckCircle className="h-5 w-5 text-blue-600 mt-0.5" />
            <div>
              <h4 className="font-medium text-blue-900">Ready to Create Agent</h4>
              <p className="text-sm text-blue-700 mt-1">
                Your agent configuration is complete. The agent will be deployed with {stats.total_enabled} enabled features 
                and will connect to the {selectedClient?.name || 'selected client'} environment.
              </p>
              {enabledFeatures.length > 0 && (
                <div className="mt-2">
                  <p className="text-xs text-blue-600 font-medium">Active Features:</p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {stats.enabled_features.slice(0, 5).map(featureName => (
                      <Badge key={featureName} variant="secondary" className="text-xs">
                        {featureName}
                      </Badge>
                    ))}
                    {stats.enabled_features.length > 5 && (
                      <Badge variant="outline" className="text-xs">
                        +{stats.enabled_features.length - 5} more
                      </Badge>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}