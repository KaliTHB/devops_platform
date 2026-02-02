// components/agents/agent-list.tsx - Simplified with actions only in details page
"use client"

import React, { useState, useEffect } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { 
  Server, 
  Building2, 
  MoreHorizontal,
  Settings,
  Trash2,
  AlertTriangle,
  Eye,
  Play,
  Pause,
  FileCode
} from 'lucide-react'
import Link from 'next/link'
import { Agent } from '@/models'

interface AgentListProps {
  agents: Agent[]
  onAgentUpdated?: (updatedAgent: Agent) => void
}

export default function AgentList({ agents, onAgentUpdated }: AgentListProps) {
  const [filteredAgents, setFilteredAgents] = useState<Agent[]>(agents)
  const [selectedAgents, setSelectedAgents] = useState<string[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 12

  // Safe arrays to prevent hydration mismatches
  const safeAgents = agents || []
  const safeSelectedAgents = selectedAgents || []

  const statusColors = {
    online: "bg-green-100 text-green-800 hover:bg-green-200",
    offline: "bg-red-100 text-red-800 hover:bg-red-200", 
    maintenance: "bg-yellow-100 text-yellow-800 hover:bg-yellow-200",
    error: "bg-red-100 text-red-800 hover:bg-red-200"
  }

  const getStatusIcon = (status: string) => {
    const iconClass = "h-3 w-3"
    switch (status.toLowerCase()) {
      case 'online': return <div className={`${iconClass} bg-green-500 rounded-full`} />
      case 'offline': return <div className={`${iconClass} bg-red-500 rounded-full`} />
      case 'maintenance': return <div className={`${iconClass} bg-yellow-500 rounded-full`} />
      case 'error': return <div className={`${iconClass} bg-red-500 rounded-full`} />
      default: return <div className={`${iconClass} bg-gray-500 rounded-full`} />
    }
  }

  // Filter and search logic
  useEffect(() => {
    let filtered = safeAgents

    if (searchTerm) {
      filtered = filtered.filter(agent =>
        agent.agent_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        agent.hostname?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        agent.ip_address?.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(agent => 
        agent.status?.toLowerCase() === statusFilter.toLowerCase()
      )
    }

    setFilteredAgents(filtered)
    setCurrentPage(1)
  }, [searchTerm, statusFilter, safeAgents])

  const totalPages = Math.ceil(filteredAgents.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const paginatedAgents = filteredAgents.slice(startIndex, startIndex + itemsPerPage)

  // Agent selection functions
  const toggleAgent = (agentId: string) => {
    setSelectedAgents(prev => 
      prev.includes(agentId) 
        ? prev.filter(id => id !== agentId)
        : [...prev, agentId]
    )
  }

  // Get enabled features count from feature_config (for display only)
  const getEnabledFeaturesCount = (agent: Agent) => {
    if (!agent.feature_config?.features) return 0
    
    const config = agent.feature_config.features
    let count = 0
    
    if (config.scrape_logs?.enabled || config.scrape_nodelogs?.enabled) count++
    if (config.scrape_metrics?.enabled || config.scrape_nodemetrics?.enabled) count++
    if (config.scrape_dockerlogs?.enabled) count++
    if (config.scrape_dockermetrics?.enabled) count++
    if (config.monitor_database?.enabled) count++
    if (config.monitor_services?.enabled) count++
    
    return count
  }

  // Check token status (for display only)
  const hasValidTokens = (agent: Agent) => {
    return agent.auth_token && 
           agent.download_token && 
           (!agent.token_expires_at || new Date(agent.token_expires_at) > new Date())
  }

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
  }

  if (!safeAgents.length) {
    return (
      <div className="text-center py-8">
        <Server className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-gray-600">No agents found</h3>
        <p className="text-gray-500">Get started by adding your first agent.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Search and Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <Input
            placeholder="Search agents by name, hostname, or IP..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full"
          />
        </div>
        <div className="flex gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md bg-white"
          >
            <option value="all">All Status</option>
            <option value="online">Online</option>
            <option value="offline">Offline</option>
            <option value="maintenance">Maintenance</option>
            <option value="error">Error</option>
          </select>
        </div>
      </div>

      {/* Bulk Actions Bar */}
      {safeSelectedAgents.length > 0 && (
        <Card className="bg-blue-50 border-blue-200">
          <div className="flex items-center justify-between p-4">
            <span className="text-sm font-medium text-blue-800">
              {safeSelectedAgents.length} agent{safeSelectedAgents.length !== 1 ? "s" : ""} selected
            </span>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm">
                <Play className="h-4 w-4 mr-2" />
                Start
              </Button>
              <Button variant="outline" size="sm">
                <Pause className="h-4 w-4 mr-2" />
                Stop
              </Button>
              <Button variant="outline" size="sm">
                <Settings className="h-4 w-4 mr-2" />
                Configure
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Agents Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {paginatedAgents.map((agent) => {
          const enabledFeaturesCount = getEnabledFeaturesCount(agent)
          const tokensValid = hasValidTokens(agent)
          
          return (
            <Card key={agent.agent_id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={safeSelectedAgents.includes(agent.agent_id)}
                      onChange={() => toggleAgent(agent.agent_id)}
                      className="rounded border-gray-300"
                    />
                    <div>
                      {agent.client && (
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                            <Building2 className="h-3 w-3 mr-1" />
                            {agent.client.name}
                          </Badge>
                        </div>
                      )}
                      <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                        <Server className="h-4 w-4" />
                        {agent.agent_name}
                      </h3>
                      <p className="text-sm text-gray-500">{agent.hostname}</p>
                      {agent.ip_address && <p className="text-xs text-gray-400">{agent.ip_address}</p>}
                      <p className="text-xs text-gray-400">ID: {agent.agent_id.substring(0, 8)}...</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={statusColors[agent.status as keyof typeof statusColors] || statusColors.offline}>
                      {getStatusIcon(agent.status)}
                      <span className="ml-1">{agent.status}</span>
                    </Badge>
                    
                    {/* Simplified Action Dropdown - Remove Terminal, Token, and JAR actions */}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        {/* View and Edit Options Only */}
                        <DropdownMenuItem asChild>
                          <Link href={`/agents/${agent.agent_id}`} className="flex items-center">
                            <Eye className="h-4 w-4 mr-2" />
                            View Details
                          </Link>
                        </DropdownMenuItem>
                        
                        <DropdownMenuItem asChild>
                          <Link href={`/agents/${agent.agent_id}/edit`} className="flex items-center">
                            <Settings className="h-4 w-4 mr-2" />
                            Edit Configuration
                          </Link>
                        </DropdownMenuItem>
                        
                        <DropdownMenuSeparator />
                        
                        {/* Delete Option */}
                        <DropdownMenuItem className="text-red-600">
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete Agent
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>

                {/* Agent Info Display */}
                <div className="space-y-2 text-sm">
                  {/* Features Display */}
                  {enabledFeaturesCount > 0 && (
                    <div className="flex items-center gap-2">
                      <FileCode className="h-3 w-3 text-blue-600" />
                      <span className="text-blue-700 font-medium">
                        {enabledFeaturesCount} feature{enabledFeaturesCount !== 1 ? 's' : ''} enabled
                      </span>
                    </div>
                  )}
                  
                  {/* Token Status Indicator */}
                  {!tokensValid && (
                    <div className="flex items-center gap-2 text-yellow-600">
                      <AlertTriangle className="h-3 w-3" />
                      <span className="text-sm">Tokens need attention</span>
                    </div>
                  )}
                  
                  {/* System Info */}
                  <div className="text-xs text-gray-500 space-y-1">
                    <span>
                      Last seen: {agent.last_seen 
                        ? `${Math.floor((new Date().getTime() - new Date(agent.last_seen).getTime()) / (1000 * 60))} minutes ago`
                        : "Never"}
                    </span>
                    <span>Created: {agent.created_at ? new Date(agent.created_at).toLocaleDateString() : 'Unknown'}</span>
                  </div>
                </div>

                {/* Quick Action Buttons - Keep only Details, remove JAR generation */}
                <div className="flex gap-2 mt-4">
                  <Link href={`/agents/${agent.agent_id}`} className="flex-1">
                    <Button variant="outline" size="sm" className="w-full">
                      <Eye className="h-4 w-4 mr-2" />
                      View Details
                    </Button>
                  </Link>
                  <Link href={`/agents/${agent.agent_id}/edit`} className="flex-1">
                    <Button variant="outline" size="sm" className="w-full">
                      <Settings className="h-4 w-4 mr-2" />
                      Edit
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">
            Showing {startIndex + 1} to {Math.min(startIndex + itemsPerPage, filteredAgents.length)} of {filteredAgents.length} agents
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
            >
              Previous
            </Button>
            <span className="text-sm">
              Page {currentPage} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}