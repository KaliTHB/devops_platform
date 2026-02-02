// components/agents/create/agent-environment-config.tsx
"use client"

import React from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { X } from 'lucide-react'
import { AgentFormData } from '@/models/forms'

interface AgentEnvironmentConfigProps {
  formData: AgentFormData
  isLoading: boolean
  onInputChange: (field: string, value: any) => void
}

const environmentOptions = [
  { value: 'production', label: 'Production', color: 'bg-red-500' },
  { value: 'staging', label: 'Staging', color: 'bg-yellow-500' },
  { value: 'development', label: 'Development', color: 'bg-blue-500' },
  { value: 'testing', label: 'Testing', color: 'bg-purple-500' }
]

export function AgentEnvironmentConfig({
  formData,
  isLoading,
  onInputChange
}: AgentEnvironmentConfigProps) {
  
  const handleEnvironmentChange = (env: string, checked: boolean) => {
    const newEnvironments = checked 
      ? [...formData.environment, env]
      : formData.environment.filter(e => e !== env)
    
    onInputChange('environment', newEnvironments)
  }

  const removeEnvironment = (env: string) => {
    const newEnvironments = formData.environment.filter(e => e !== env)
    onInputChange('environment', newEnvironments)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Environment Configuration</CardTitle>
        <CardDescription>
          Select the environments where this agent will operate
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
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
  )
}