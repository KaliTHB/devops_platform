"use client"

import React from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Copy, RefreshCw } from 'lucide-react'
import { SafeSelect } from '@/components/ui/safe-select'
import { AgentFormData, Client } from '@/models/forms'

interface AgentBasicInfoProps {
  formData: AgentFormData
  agentUuid: string              // ✅ ADD: Separate UUID prop
  clients: Client[]
  isLoadingClients: boolean
  isLoading: boolean
  onInputChange: (field: string, value: any) => void
  onUuidChange: (uuid: string) => void  // ✅ ADD: UUID change handler
  onGenerateUUID: () => void
  onCopyUUID: () => void
  onNavigateToClients: () => void
}

export function AgentBasicInfo({
  formData,
  agentUuid,                    // ✅ Use separate UUID
  clients,
  isLoadingClients,
  isLoading,
  onInputChange,
  onUuidChange,                 // ✅ UUID change handler
  onGenerateUUID,
  onCopyUUID,
  onNavigateToClients
}: AgentBasicInfoProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Agent Information</CardTitle>
        <CardDescription>
          Basic details about your monitoring agent
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* UUID Field */}
        <div className="space-y-2">
          <Label htmlFor="uuid">Agent UUID</Label>
          <div className="flex space-x-2">
            <Input
              id="uuid"
              value={agentUuid}                    // ✅ FIXED: Use agentUuid prop
              onChange={(e) => onUuidChange(e.target.value)}  // ✅ FIXED: Use UUID change handler
              placeholder="Auto-generated UUID"
              disabled={isLoading}
              className="font-mono text-sm"
            />
            <Button
              type="button"
              variant="outline"
              onClick={onGenerateUUID}
              disabled={isLoading}
              size="icon"
              title="Generate new UUID"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onCopyUUID}
              disabled={isLoading}
              size="icon"
              title="Copy UUID to clipboard"
            >
              <Copy className="h-4 w-4" />
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Unique identifier for this agent instance
          </p>
        </div>

        {/* Agent Name */}
        <div className="space-y-2">
          <Label htmlFor="agent_name">Agent Name *</Label>
          <Input
            id="agent_name"
            placeholder="e.g., Production-Server-01"
            value={formData.agent_name}
            onChange={(e) => onInputChange('agent_name', e.target.value)}
            required
            disabled={isLoading}
          />
          <p className="text-xs text-muted-foreground">
            Descriptive name for easy identification
          </p>
        </div>

        {/* Hostname */}
        <div className="space-y-2">
          <Label htmlFor="hostname">Hostname *</Label>
          <Input
            id="hostname"
            placeholder="e.g., web-server-01.company.com"
            value={formData.hostname}
            onChange={(e) => onInputChange('hostname', e.target.value)}
            required
            disabled={isLoading}
          />
          <p className="text-xs text-muted-foreground">
            Server hostname or FQDN
          </p>
        </div>

        {/* IP Address and Port */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="ip_address">IP Address *</Label>
            <Input
              id="ip_address"
              placeholder="e.g., 192.168.1.100"
              value={formData.ip_address}
              onChange={(e) => onInputChange('ip_address', e.target.value)}
              required
              disabled={isLoading}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="port">Port</Label>
            <Input
              id="port"
              type="number"
              placeholder="22"
              value={formData.port}
              onChange={(e) => onInputChange('port', parseInt(e.target.value) || 22)}
              min="1"
              max="65535"
              disabled={isLoading}
            />
          </div>
        </div>

        {/* Description */}
        <div className="space-y-2">
          <Label htmlFor="description">Description *</Label>
          <Textarea
            id="description"
            placeholder="Describe what this agent monitors..."
            value={formData.description}
            onChange={(e) => onInputChange('description', e.target.value)}
            required
            disabled={isLoading}
            rows={3}
          />
        </div>

        {/* Client Selection */}
        <div className="space-y-2">
          <Label htmlFor="client_uuid">Client *</Label>
          <SafeSelect
            data={clients}
            valueField="uuid"
            labelField="name"
            value={formData.client_uuid}
            onValueChange={(value) => onInputChange('client_uuid', value)}
            disabled={isLoading || isLoadingClients}
            placeholder={isLoadingClients ? 'Loading clients...' : 'Select a client'}
            noDataMessage="No clients available"
            noDataAction={{
              label: 'Add Client',
              onClick: onNavigateToClients
            }}
          />
          <p className="text-xs text-muted-foreground">
            Select the client environment this agent will belong to
          </p>
        </div>
      </CardContent>
    </Card>
  )
}