'use client'

import React, { useState, useCallback, useEffect, useMemo } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { toast } from '@/components/ui/use-toast'
import { 
  ChevronDown, 
  ChevronRight, 
  Settings, 
  Info, 
  Search,
  Filter,
  CheckCircle,
  XCircle,
  AlertTriangle
} from 'lucide-react'

// Import types and functions from feature-list
import { 
  FeatureDefinition, 
  AVAILABLE_FEATURES, 
  FEATURE_CATEGORIES,
  getDefaultFeatureConfig,
  validateFeatureConfig,
  getFeatureStatistics 
} from '@/lib/feature-list'

// Type definitions for type safety
type FeatureConfig = {
  enabled: boolean;
  interval?: number;
  config?: Record<string, any>;
  description?: string;
  displayName?: string;
  category?: string;
  className?: string;
  version?: string;
  author?: string;
  tags?: string[];
  dependencies?: string[];
  [key: string]: any; // This allows additional properties
};

type FeaturesConfig = Record<string, FeatureConfig>;

interface AgentFeatureConfigProps {
  formData: {
    feature_config?: {
      features?: FeaturesConfig;
      global_config?: Record<string, any>;
      version?: string;
      [key: string]: any;
    };
    [key: string]: any;
  };
  isLoading: boolean;
  onInputChange: (key: string, value: any) => void;
}

// Helper function to get category info
const getCategoryInfo = (categoryKey: string) => {
  const category = FEATURE_CATEGORIES.find(c => c.key === categoryKey)
  return category || {
    key: categoryKey,
    label: categoryKey.charAt(0).toUpperCase() + categoryKey.slice(1),
    color: 'bg-gray-500',
    description: `${categoryKey} features`
  }
}

export function AgentFeatureConfig({
  formData,
  isLoading,
  onInputChange
}: AgentFeatureConfigProps) {
  // ✅ DYNAMIC: Use AVAILABLE_FEATURES directly
  const [features] = useState<FeatureDefinition[]>(AVAILABLE_FEATURES)
  const [loadingFeatures, setLoadingFeatures] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  // Simple state management instead of Collapsible
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(() => {
    // ✅ DYNAMIC: Default expand first two categories from FEATURE_CATEGORIES
    const defaultCategories = FEATURE_CATEGORIES.slice(0, 2).map(c => c.key)
    return new Set(defaultCategories)
  })
  const [expandedFeatures, setExpandedFeatures] = useState<Set<string>>(new Set())
  
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')

  // ✅ DYNAMIC: Get enabled features from form data using feature-list functions
  const getEnabledFeatures = (): string[] => {
    if (!formData.feature_config?.features) {
      return []
    }
    
    return Object.entries(formData.feature_config.features)
      .filter(([_, config]: [string, any]) => config?.enabled === true)
      .map(([key, _]) => key)
  }

  // ✅ FIXED: Check if a feature is enabled with proper typing
  const isFeatureEnabled = (featureKey: string): boolean => {
    const features = formData.feature_config?.features as FeaturesConfig | undefined;
    return features?.[featureKey]?.enabled === true;
  };

  // ✅ DYNAMIC: Get feature metadata from AVAILABLE_FEATURES
  const getFeatureMetadata = (featureKey: string) => {
    const feature = AVAILABLE_FEATURES.find(f => f.name === featureKey)
    if (!feature) return {}
    
    return {
      description: feature.description,
      displayName: feature.displayName,
      category: feature.category,
      className: feature.className,
      version: feature.version,
      author: feature.author,
      tags: feature.tags,
      config: feature.config || {}
    }
  }

  // ✅ FIXED: Handle feature toggle using feature-list validation with proper typing
  const handleFeatureToggle = (featureKey: string, enabled: boolean) => {
    const currentConfig = formData.feature_config || getDefaultFeatureConfig()
    const currentFeatures = currentConfig.features as FeaturesConfig | undefined;
    
    // Update the feature configuration with proper typing
    const updatedConfig = {
      ...currentConfig,
      features: {
        // ✅ FIXED: Add fallback for undefined features with proper typing
        ...(currentFeatures || {}),
        [featureKey]: {
          // ✅ FIXED: Add fallback for undefined feature with proper typing
          ...(currentFeatures?.[featureKey] || {}),
          enabled,
          // Include feature metadata from AVAILABLE_FEATURES
          ...getFeatureMetadata(featureKey)
        } as FeatureConfig
      }
    };
    
    // Validate the configuration
    if (validateFeatureConfig(updatedConfig)) {
      onInputChange('feature_config', updatedConfig);
      
      const feature = features.find(f => f.name === featureKey);
      toast({
        title: "Feature Updated",
        description: `${feature?.displayName || featureKey} ${enabled ? 'enabled' : 'disabled'}`,
      });
    } else {
      toast({
        title: "Error",
        description: "Invalid feature configuration",
        variant: "destructive"
      });
    }
  };

  // ✅ FIXED: Helper function for safer feature config updates with proper typing
  const updateFeatureConfig = useCallback((featureKey: string, updates: any) => {
    const currentConfig = formData.feature_config || getDefaultFeatureConfig();
    const currentFeatures = currentConfig.features as FeaturesConfig | undefined;
    
    onInputChange('feature_config', {
      ...currentConfig,
      features: {
        // ✅ Add fallback for undefined features with proper typing
        ...(currentFeatures || {}),
        [featureKey]: {
          // ✅ Add fallback for undefined feature with proper typing
          ...(currentFeatures?.[featureKey] || {}),
          ...updates
        } as FeatureConfig
      }
    });
  }, [formData.feature_config, onInputChange]);

  // ✅ FIXED: Get feature config safely with proper typing
  const getFeatureConfig = (featureKey: string) => {
    const features = formData.feature_config?.features as FeaturesConfig | undefined;
    return features?.[featureKey];
  };

  // Toggle category expansion
  const toggleCategoryExpansion = (categoryKey: string) => {
    const newExpanded = new Set(expandedCategories)
    if (newExpanded.has(categoryKey)) {
      newExpanded.delete(categoryKey)
    } else {
      newExpanded.add(categoryKey)
    }
    setExpandedCategories(newExpanded)
  }

  // Toggle feature expansion
  const toggleFeatureExpansion = (featureKey: string) => {
    const newExpanded = new Set(expandedFeatures)
    if (newExpanded.has(featureKey)) {
      newExpanded.delete(featureKey)
    } else {
      newExpanded.add(featureKey)
    }
    setExpandedFeatures(newExpanded)
  }

  // Filter features based on search and category
  const filteredFeatures = useMemo(() => {
    return features.filter(feature => {
      const matchesSearch = !searchQuery || 
        feature.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        feature.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        feature.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        feature.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
      
      const matchesCategory = selectedCategory === 'all' || feature.category === selectedCategory
      
      return matchesSearch && matchesCategory
    })
  }, [features, searchQuery, selectedCategory])

  // Group features by category
  const featuresByCategory = useMemo(() => {
    const grouped: Record<string, FeatureDefinition[]> = {}
    filteredFeatures.forEach(feature => {
      if (!grouped[feature.category]) {
        grouped[feature.category] = []
      }
      grouped[feature.category].push(feature)
    })
    return grouped
  }, [filteredFeatures])

  // Get statistics
  const stats = useMemo(() => {
    const config = formData.feature_config || { features: {} }
    return getFeatureStatistics(config)
  }, [formData.feature_config])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Agent Features</h2>
          <p className="text-muted-foreground">
            Configure which features your agent will have enabled
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary">
            {stats.total_enabled} / {stats.total_available} enabled
          </Badge>
          <Badge variant="outline">
            {stats.percentage_enabled}%
          </Badge>
        </div>
      </div>

      {/* Search and Filter Controls */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="Search features..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
        <div className="flex gap-2">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 border rounded-md bg-background"
          >
            <option value="all">All Categories</option>
            {FEATURE_CATEGORIES.map(category => (
              <option key={category.key} value={category.key}>
                {category.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Feature Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="flex items-center p-4">
            <CheckCircle className="h-8 w-8 text-green-500 mr-3" />
            <div>
              <p className="text-2xl font-bold">{stats.total_enabled}</p>
              <p className="text-xs text-muted-foreground">Enabled</p>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="flex items-center p-4">
            <XCircle className="h-8 w-8 text-gray-400 mr-3" />
            <div>
              <p className="text-2xl font-bold">{stats.total_disabled}</p>
              <p className="text-xs text-muted-foreground">Disabled</p>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="flex items-center p-4">
            <Filter className="h-8 w-8 text-blue-500 mr-3" />
            <div>
              <p className="text-2xl font-bold">{Object.keys(featuresByCategory).length}</p>
              <p className="text-xs text-muted-foreground">Categories</p>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="flex items-center p-4">
            <AlertTriangle className="h-8 w-8 text-yellow-500 mr-3" />
            <div>
              <p className="text-2xl font-bold">{stats.percentage_enabled}%</p>
              <p className="text-xs text-muted-foreground">Coverage</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Feature Categories */}
      <div className="space-y-6">
        {Object.entries(featuresByCategory).map(([categoryKey, categoryFeatures]) => {
          const categoryInfo = getCategoryInfo(categoryKey)
          const isExpanded = expandedCategories.has(categoryKey)
          const enabledCount = categoryFeatures.filter(f => isFeatureEnabled(f.name)).length
          
          return (
            <Card key={categoryKey}>
              <CardHeader 
                className="cursor-pointer"
                onClick={() => toggleCategoryExpansion(categoryKey)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {isExpanded ? (
                      <ChevronDown className="h-5 w-5 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    )}
                    <CardTitle className="text-lg">{categoryInfo.label}</CardTitle>
                    <Badge variant="outline">
                      {enabledCount} / {categoryFeatures.length}
                    </Badge>
                  </div>
                </div>
                {categoryInfo.description && (
                  <CardDescription>{categoryInfo.description}</CardDescription>
                )}
              </CardHeader>
              
              {isExpanded && (
                <CardContent>
                  <div className="space-y-4">
                    {categoryFeatures.map((feature) => {
                      const isEnabled = isFeatureEnabled(feature.name)
                      const featureConfig = getFeatureConfig(feature.name)
                      const isFeatureExpanded = expandedFeatures.has(feature.name)
                      
                      return (
                        <div key={feature.name} className="border rounded-lg p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <h4 className="font-medium">{feature.displayName}</h4>
                                {feature.tags && feature.tags.length > 0 && (
                                  <div className="flex gap-1">
                                    {feature.tags.slice(0, 2).map(tag => (
                                      <Badge key={tag} variant="secondary" className="text-xs">
                                        {tag}
                                      </Badge>
                                    ))}
                                  </div>
                                )}
                              </div>
                              <p className="text-sm text-muted-foreground">
                                {feature.description}
                              </p>
                              {feature.version && (
                                <p className="text-xs text-muted-foreground mt-1">
                                  Version: {feature.version}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              {Object.keys(feature.config || {}).length > 0 && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => toggleFeatureExpansion(feature.name)}
                                >
                                  <Settings className="h-4 w-4" />
                                </Button>
                              )}
                              <Switch
                                checked={isEnabled}
                                onCheckedChange={(checked) => handleFeatureToggle(feature.name, checked)}
                                disabled={isLoading}
                              />
                            </div>
                          </div>

                          {/* Feature Configuration */}
                          {isFeatureExpanded && isEnabled && Object.keys(feature.config || {}).length > 0 && (
                            <div className="mt-4 pt-4 border-t">
                              <h5 className="text-sm font-medium mb-3">Configuration</h5>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {Object.entries(feature.config || {}).map(([key, value]) => (
                                  <div key={key} className="space-y-1">
                                    <Label className="text-xs font-medium">
                                      {key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                                    </Label>
                                    <Input
                                      value={featureConfig?.config?.[key] || value}
                                      onChange={(e) => updateFeatureConfig(feature.name, {
                                        config: {
                                          ...featureConfig?.config,
                                          [key]: e.target.value
                                        }
                                      })}
                                      className="text-xs"
                                      placeholder={`Default: ${value}`}
                                    />
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Dependencies */}
                          {feature.dependencies && feature.dependencies.length > 0 && (
                            <div className="mt-3 pt-3 border-t">
                              <p className="text-xs text-muted-foreground">
                                <strong>Dependencies:</strong> {feature.dependencies.join(', ')}
                              </p>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              )}
            </Card>
          )
        })}
      </div>

      {/* No Results */}
      {Object.keys(featuresByCategory).length === 0 && (
        <Card>
          <CardContent className="text-center py-8">
            <p className="text-muted-foreground">
              No features found matching your search criteria.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}