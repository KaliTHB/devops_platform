'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { 
  Monitor, 
  FileText, 
  Shield, 
  Zap, 
  Settings,
  Check,
  AlertCircle,
  ChevronDown,
  ChevronRight,
  RotateCcw
} from 'lucide-react'
import { FeatureDefinition, getFeatureStatistics } from '@/lib/feature-list'
import { FeatureManager } from '@/lib/feature-manager'

interface FeatureSelectorProps {
  initialConfig?: string
  onChange?: (config: string) => void
  className?: string
}

const categoryInfo = {
  monitoring: {
    icon: Monitor,
    color: 'bg-blue-100 text-blue-800 border-blue-200',
    description: 'System and performance monitoring'
  },
  logging: {
    icon: FileText,
    color: 'bg-green-100 text-green-800 border-green-200',
    description: 'Log collection and processing'
  },
  security: {
    icon: Shield,
    color: 'bg-red-100 text-red-800 border-red-200',
    description: 'Security scanning and monitoring'
  },
  performance: {
    icon: Zap,
    color: 'bg-purple-100 text-purple-800 border-purple-200',
    description: 'Performance optimization'
  },
  custom: {
    icon: Settings,
    color: 'bg-gray-100 text-gray-800 border-gray-200',
    description: 'Custom features'
  }
}

export function FeatureSelector({ initialConfig, onChange, className = '' }: FeatureSelectorProps) {
  const [featureManager] = useState<FeatureManager>(() => {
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
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(['logging', 'monitoring']))
  const [showAdvanced, setShowAdvanced] = useState(false)

  // Update parent when features change
  useEffect(() => {
    if (onChange) {
      const config = featureManager.exportConfig()
      onChange(JSON.stringify(config, null, 2))
    }
  }, [features, onChange, featureManager])

  // Group features by category
  const featuresByCategory = features.reduce((acc, feature) => {
    if (!acc[feature.category]) {
      acc[feature.category] = []
    }
    acc[feature.category].push(feature)
    return acc
  }, {} as Record<string, FeatureDefinition[]>)

  const handleFeatureToggle = (featureName: string, enabled: boolean) => {
    featureManager.toggleFeature(featureName, enabled)
    setFeatures([...featureManager.getAllFeatures()])
  }

  const handleConfigChange = (featureName: string, configKey: string, value: any) => {
    const currentConfig = featureManager.getFeature(featureName)?.config || {}
    
    // Auto-convert types
    let convertedValue = value
    if (value === 'true') convertedValue = true
    else if (value === 'false') convertedValue = false
    else if (!isNaN(value) && value !== '' && typeof value === 'string') convertedValue = Number(value)
    
    featureManager.updateFeatureConfig(featureName, {
      ...currentConfig,
      [configKey]: convertedValue
    })
    setFeatures([...featureManager.getAllFeatures()])
  }

  const toggleCategory = (category: string) => {
    const newExpanded = new Set(expandedCategories)
    if (newExpanded.has(category)) {
      newExpanded.delete(category)
    } else {
      newExpanded.add(category)
    }
    setExpandedCategories(newExpanded)
  }

  const enableAllInCategory = (category: string) => {
    featuresByCategory[category]?.forEach(feature => {
      featureManager.toggleFeature(feature.name, true)
    })
    setFeatures([...featureManager.getAllFeatures()])
  }

  const disableAllInCategory = (category: string) => {
    featuresByCategory[category]?.forEach(feature => {
      featureManager.toggleFeature(feature.name, false)
    })
    setFeatures([...featureManager.getAllFeatures()])
  }

  const resetToDefaults = () => {
    if (confirm('Reset all features to default configuration? This will lose any custom changes.')) {
      featureManager.resetToDefaults()
      setFeatures([...featureManager.getAllFeatures()])
    }
  }

  // Create a config object from the feature manager
const createConfigFromManager = (manager: FeatureManager) => {
  const allFeatures = manager.getAllFeatures()
  const features: Record<string, any> = {}
  
  allFeatures.forEach(feature => {
    features[feature.name] = {
      enabled: feature.enabled,
      displayName: feature.displayName,
      description: feature.description,
      category: feature.category,
      config: feature.config || {}
    }
  })
  
  return { features }
}

const stats = getFeatureStatistics(createConfigFromManager(featureManager))

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="text-center">
        <h3 className="text-xl font-semibold mb-2">Choose Your Agent Features</h3>
        <p className="text-muted-foreground">
          Select the capabilities you want your agent to have
        </p>
      </div>

      {/* Quick Stats */}
      <div className="flex justify-center">
        <div className="flex items-center gap-4 px-4 py-2 bg-gray-50 rounded-lg">
          <div className="text-center">
            <div className="font-bold text-green-600">{stats.total_enabled}</div>
            <div className="text-xs text-muted-foreground">Selected</div>
          </div>
          <div className="w-px h-8 bg-gray-300"></div>
          <div className="text-center">
            <div className="font-bold">{stats.total_available}</div>
            <div className="text-xs text-muted-foreground">Available</div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="flex justify-center">
        <Button
          variant="outline"
          size="sm"
          onClick={resetToDefaults}
          className="flex items-center gap-2"
        >
          <RotateCcw className="w-4 h-4" />
          Reset to Defaults
        </Button>
      </div>

      {/* Feature Categories */}
      <div className="space-y-4">
        {Object.entries(featuresByCategory).map(([category, categoryFeatures]) => {
          const categoryConfig = categoryInfo[category as keyof typeof categoryInfo]
          const Icon = categoryConfig.icon
          const isExpanded = expandedCategories.has(category)
          const enabledCount = categoryFeatures.filter(f => f.enabled).length

          return (
            <Card key={category} className="overflow-hidden">
              {/* Category Header */}
              <CardHeader 
                className="cursor-pointer hover:bg-gray-50 transition-colors"
                onClick={() => toggleCategory(category)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${categoryConfig.color}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <CardTitle className="text-lg capitalize">{category}</CardTitle>
                      <CardDescription>{categoryConfig.description}</CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="text-sm font-medium">
                        {enabledCount}/{categoryFeatures.length} enabled
                      </div>
                      <div className="flex gap-1 mt-1">
                        {enabledCount < categoryFeatures.length && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation()
                              enableAllInCategory(category)
                            }}
                            className="h-6 px-2 text-xs"
                          >
                            Enable All
                          </Button>
                        )}
                        {enabledCount > 0 && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation()
                              disableAllInCategory(category)
                            }}
                            className="h-6 px-2 text-xs"
                          >
                            Disable All
                          </Button>
                        )}
                      </div>
                    </div>
                    {isExpanded ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                  </div>
                </div>
              </CardHeader>

              {/* Category Features */}
              {isExpanded && (
                <CardContent className="pt-0">
                  <div className="space-y-4">
                    {categoryFeatures.map((feature) => (
                      <div key={feature.name} className={`border rounded-lg p-4 space-y-3 transition-colors ${
                        feature.enabled ? 'bg-green-50 border-green-200' : 'bg-gray-50'
                      }`}>
                        {/* Feature Toggle */}
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="font-medium">{feature.displayName}</h4>
                              <Badge variant="outline" className="text-xs">{feature.version}</Badge>
                              {feature.enabled && (
                                <Badge variant="default" className="text-xs bg-green-600">
                                  <Check className="w-3 h-3 mr-1" />
                                  Enabled
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground">{feature.description}</p>
                            <div className="flex gap-1 mt-2">
                              {feature.tags.map(tag => (
                                <Badge key={tag} variant="secondary" className="text-xs px-2 py-0.5">
                                  {tag}
                                </Badge>
                              ))}
                            </div>
                          </div>
                          <Switch
                            checked={feature.enabled}
                            onCheckedChange={(enabled) => handleFeatureToggle(feature.name, enabled)}
                          />
                        </div>

                        {/* Dependencies Warning */}
                        {feature.dependencies && feature.dependencies.length > 0 && feature.enabled && (
                          <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded text-sm">
                            <AlertCircle className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
                            <div>
                              <span className="font-medium text-amber-800">Dependencies required:</span>
                              <span className="text-amber-700 ml-1">
                                {feature.dependencies.join(', ')}
                              </span>
                            </div>
                          </div>
                        )}

                        {/* Feature Configuration */}
                        {feature.enabled && Object.keys(feature.config || {}).length > 0 && (
                          <>
                            <Separator />
                            <div className="space-y-3">
                              <div className="flex items-center gap-2">
                                <Settings className="w-4 h-4 text-muted-foreground" />
                                <span className="text-sm font-medium">Configuration</span>
                              </div>
                              
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {Object.entries(feature.config || {}).map(([key, value]) => (
                                  <div key={key} className="space-y-1">
                                    <Label className="text-sm font-medium capitalize">
                                      {key.replace(/([A-Z])/g, ' $1').toLowerCase()}
                                    </Label>
                                    {typeof value === 'boolean' ? (
                                      <div className="flex items-center space-x-2">
                                        <Switch
                                          checked={value}
                                          onCheckedChange={(newValue) => handleConfigChange(feature.name, key, newValue)}
                                        />
                                        <span className="text-sm text-muted-foreground">
                                          {value ? 'Enabled' : 'Disabled'}
                                        </span>
                                      </div>
                                    ) : (
                                      <Input
                                        value={String(value)}
                                        onChange={(e) => handleConfigChange(feature.name, key, e.target.value)}
                                        className="h-8 text-sm"
                                        placeholder={`Enter ${key.toLowerCase().replace(/([A-Z])/g, ' $1')}`}
                                      />
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              )}
            </Card>
          )
        })}
      </div>

      {/* Summary Card */}
      {stats.total_enabled > 0 && (
        <Card className="bg-green-50 border-green-200">
          <CardContent className="py-4">
            <div className="flex items-start gap-3">
              <Check className="w-5 h-5 text-green-600 mt-0.5" />
              <div>
                <h4 className="font-medium text-green-800 mb-1">
                  Great! You've selected {stats.total_enabled} feature{stats.total_enabled !== 1 ? 's' : ''}
                </h4>
                <p className="text-sm text-green-700">
                  Your agent will be equipped with: {featureManager.getEnabledFeatures().map(f => f.displayName).join(', ')}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Advanced Options Toggle */}
      <div className="text-center">
        <Button
          variant="ghost"
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="text-sm"
        >
          {showAdvanced ? 'Hide' : 'Show'} Advanced Options
        </Button>
      </div>

      {/* Advanced Options */}
      {showAdvanced && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Advanced Configuration</CardTitle>
            <CardDescription>
              Raw JSON configuration (for advanced users)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <pre className="text-xs bg-gray-50 p-3 rounded border overflow-auto max-h-40">
              {JSON.stringify(featureManager.exportConfig(), null, 2)}
            </pre>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export default FeatureSelector