// components/agents/feature-configuration.tsx
// COMPLETE FILE - No collapsible dependency, using simple show/hide instead

'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
// Removed collapsible import - using simple show/hide instead
import { ChevronDown, ChevronRight, Settings, Info, Plus, Trash2 } from 'lucide-react'
import { FeatureDefinition, AVAILABLE_FEATURES, getDefaultFeatureConfig } from '@/lib/feature-list'
import { FeatureManager } from '@/lib/feature-manager'

interface FeatureConfigurationProps {
  initialConfig?: string // JSON string of FeatureConfig
  onChange?: (config: string) => void // Callback when configuration changes
  className?: string
}

export function FeatureConfiguration({ initialConfig, onChange, className = '' }: FeatureConfigurationProps) {
  const [featureManager, setFeatureManager] = useState<FeatureManager>(() => {
    const manager = new FeatureManager()
    if (initialConfig) {
      try {
        const config = JSON.parse(initialConfig)
        manager.importConfig(config)
      } catch (error) {
        console.error('Error loading initial config:', error)
      }
    }
    return manager
  })

  const [features, setFeatures] = useState<FeatureDefinition[]>(featureManager.getAllFeatures())
  
  // ✅ REPLACED: Simple state management instead of Collapsible
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(['logging', 'monitoring']))
  const [expandedFeatures, setExpandedFeatures] = useState<Set<string>>(new Set())
  const [searchQuery, setSearchQuery] = useState('')

  // Update parent when features change
  useEffect(() => {
    if (onChange) {
      const config = featureManager.exportConfig()
      onChange(JSON.stringify(config, null, 2))
    }
  }, [features, onChange, featureManager])

  // Filter features based on search
  const filteredFeatures = searchQuery
    ? features.filter(feature =>
        feature.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        feature.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        feature.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        feature.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : features

  // Group features by category
  const featuresByCategory = filteredFeatures.reduce((acc, feature) => {
    if (!acc[feature.category]) {
      acc[feature.category] = []
    }
    acc[feature.category].push(feature)
    return acc
  }, {} as Record<string, FeatureDefinition[]>)

  // ✅ REPLACED: Simple toggle functions instead of Collapsible
  const toggleCategoryExpansion = (category: string) => {
    setExpandedCategories(prev => {
      const newSet = new Set(prev)
      if (newSet.has(category)) {
        newSet.delete(category)
      } else {
        newSet.add(category)
      }
      return newSet
    })
  }

  const toggleFeatureExpansion = (featureName: string) => {
    setExpandedFeatures(prev => {
      const newSet = new Set(prev)
      if (newSet.has(featureName)) {
        newSet.delete(featureName)
      } else {
        newSet.add(featureName)
      }
      return newSet
    })
  }

  const handleFeatureToggle = (featureName: string, enabled: boolean) => {
    featureManager.toggleFeature(featureName, enabled)
    setFeatures([...featureManager.getAllFeatures()])
  }

  const handleConfigChange = (featureName: string, configKey: string, value: any) => {
    const currentConfig = featureManager.getFeature(featureName)?.config || {}
    featureManager.updateFeatureConfig(featureName, {
      ...currentConfig,
      [configKey]: value
    })
    setFeatures([...featureManager.getAllFeatures()])
  }

  const handleAddConfigField = (featureName: string) => {
    const key = prompt('Enter configuration key:')
    const value = prompt('Enter configuration value:')
    if (key && value !== null) {
      handleConfigChange(featureName, key, value)
    }
  }

  const handleRemoveConfigField = (featureName: string, configKey: string) => {
    const feature = featureManager.getFeature(featureName)
    if (feature && feature.config) {
      const newConfig = { ...feature.config }
      delete newConfig[configKey]
      featureManager.updateFeatureConfig(featureName, newConfig)
      setFeatures([...featureManager.getAllFeatures()])
    }
  }

  const resetToDefaults = () => {
    if (confirm('Reset all features to default configuration? This will lose any custom changes.')) {
      featureManager.resetToDefaults()
      setFeatures([...featureManager.getAllFeatures()])
    }
  }

  const enabledCount = features.filter(f => f.enabled).length
  const totalCount = features.length

  return (
    <div className={`space-y-6 ${className}`}>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Feature Configuration
              </CardTitle>
              <CardDescription>
                Configure and customize agent features. {enabledCount} of {totalCount} features enabled.
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline">
                {enabledCount}/{totalCount} enabled
              </Badge>
              <Button
                variant="outline"
                size="sm"
                onClick={resetToDefaults}
              >
                Reset to Defaults
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Search */}
          <div className="relative">
            <Input
              placeholder="Search features..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-4"
            />
          </div>

          {/* Statistics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-3 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">{totalCount}</div>
              <div className="text-sm text-blue-600">Total Features</div>
            </div>
            <div className="text-center p-3 bg-green-50 rounded-lg">
              <div className="text-2xl font-bold text-green-600">{enabledCount}</div>
              <div className="text-sm text-green-600">Enabled</div>
            </div>
            <div className="text-center p-3 bg-orange-50 rounded-lg">
              <div className="text-2xl font-bold text-orange-600">{totalCount - enabledCount}</div>
              <div className="text-sm text-orange-600">Disabled</div>
            </div>
            <div className="text-center p-3 bg-purple-50 rounded-lg">
              <div className="text-2xl font-bold text-purple-600">{Object.keys(featuresByCategory).length}</div>
              <div className="text-sm text-purple-600">Categories</div>
            </div>
          </div>

          <Separator />

          {/* Features by Category */}
          <div className="space-y-4">
            {Object.entries(featuresByCategory).map(([category, categoryFeatures]) => {
              const isExpanded = expandedCategories.has(category)
              const enabledInCategory = categoryFeatures.filter(f => f.enabled).length
              
              return (
                <div key={category} className="border rounded-lg overflow-hidden">
                  {/* ✅ REPLACED: Simple button instead of CollapsibleTrigger */}
                  <button
                    type="button"
                    onClick={() => toggleCategoryExpansion(category)}
                    className="w-full px-4 py-3 flex items-center justify-between bg-gray-50 hover:bg-gray-100 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      {isExpanded ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                      <div className="text-left">
                        <div className="font-medium capitalize">{category}</div>
                        <div className="text-sm text-gray-500">
                          {enabledInCategory} of {categoryFeatures.length} enabled
                        </div>
                      </div>
                    </div>
                    <Badge variant="secondary">
                      {categoryFeatures.length}
                    </Badge>
                  </button>

                  {/* ✅ REPLACED: Simple conditional rendering instead of CollapsibleContent */}
                  {isExpanded && (
                    <div className="p-4 space-y-4 bg-white">
                      {categoryFeatures.map(feature => {
                        const isFeatureExpanded = expandedFeatures.has(feature.name)
                        
                        return (
                          <div key={feature.name} className="border rounded-lg p-4">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-3">
                                  <Switch
                                    checked={feature.enabled}
                                    onCheckedChange={(checked) => handleFeatureToggle(feature.name, checked)}
                                  />
                                  <div>
                                    <h4 className="font-medium">{feature.displayName}</h4>
                                    <p className="text-sm text-gray-600 mt-1">{feature.description}</p>
                                    <div className="flex gap-1 mt-2">
                                      <Badge variant="outline" className="text-xs">
                                        {feature.name}
                                      </Badge>
                                      <Badge variant="secondary" className="text-xs">
                                        v{feature.version}
                                      </Badge>
                                      {feature.tags.map(tag => (
                                        <Badge key={tag} variant="outline" className="text-xs">
                                          {tag}
                                        </Badge>
                                      ))}
                                    </div>
                                  </div>
                                </div>
                              </div>
                              
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => toggleFeatureExpansion(feature.name)}
                                className="ml-2"
                              >
                                {isFeatureExpanded ? (
                                  <ChevronDown className="h-4 w-4" />
                                ) : (
                                  <ChevronRight className="h-4 w-4" />
                                )}
                              </Button>
                            </div>

                            {/* ✅ REPLACED: Simple conditional rendering for feature details */}
                            {isFeatureExpanded && (
                              <div className="mt-4 pt-4 border-t space-y-4">
                                {/* Feature Details */}
                                <div className="grid grid-cols-2 gap-4 text-sm">
                                  <div>
                                    <Label className="text-xs text-gray-500">Java Class</Label>
                                    <p className="font-mono text-xs">{feature.className}</p>
                                  </div>
                                  <div>
                                    <Label className="text-xs text-gray-500">Author</Label>
                                    <p className="text-xs">{feature.author}</p>
                                  </div>
                                  <div>
                                    <Label className="text-xs text-gray-500">Template Path</Label>
                                    <p className="text-xs font-mono">{feature.templatePath}</p>
                                  </div>
                                  <div>
                                    <Label className="text-xs text-gray-500">DB Field</Label>
                                    <p className="text-xs font-mono">{feature.dbFieldName}</p>
                                  </div>
                                </div>

                                {/* Dependencies */}
                                {feature.dependencies && feature.dependencies.length > 0 && (
                                  <div>
                                    <Label className="text-sm font-medium">Dependencies</Label>
                                    <div className="flex gap-1 mt-1">
                                      {feature.dependencies.map(dep => (
                                        <Badge key={dep} variant="outline" className="text-xs">
                                          {dep}
                                        </Badge>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                {/* Configuration */}
                                <div>
                                  <div className="flex items-center justify-between mb-2">
                                    <Label className="text-sm font-medium">Configuration</Label>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => handleAddConfigField(feature.name)}
                                    >
                                      <Plus className="h-3 w-3 mr-1" />
                                      Add Field
                                    </Button>
                                  </div>
                                  
                                  <div className="space-y-2">
                                    {Object.entries(feature.config || {}).map(([key, value]) => (
                                      <div key={key} className="flex items-center gap-2">
                                        <Label className="text-xs w-24">{key}:</Label>
                                        <Input
                                          value={String(value)}
                                          onChange={(e) => handleConfigChange(feature.name, key, e.target.value)}
                                          className="text-xs flex-1"
                                        />
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => handleRemoveConfigField(feature.name, key)}
                                        >
                                          <Trash2 className="h-3 w-3" />
                                        </Button>
                                      </div>
                                    ))}
                                    
                                    {Object.keys(feature.config || {}).length === 0 && (
                                      <p className="text-xs text-gray-500 italic">No configuration options</p>
                                    )}
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {/* Summary */}
          {enabledCount > 0 && (
            <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-start gap-2">
                <Info className="h-5 w-5 text-blue-600 mt-0.5" />
                <div>
                  <h4 className="font-medium text-blue-900">Configuration Summary</h4>
                  <p className="text-sm text-blue-700 mt-1">
                    {enabledCount} features are currently enabled and will be included in the agent configuration.
                  </p>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {features.filter(f => f.enabled).map(feature => (
                      <Badge key={feature.name} variant="secondary" className="text-xs">
                        {feature.displayName}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}