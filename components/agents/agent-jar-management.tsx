// components/agents/agent-jar-management.tsx - Enhanced with proper token validation
import React, { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'

import { 
  Package, 
  Download, 
  RefreshCw, 
  AlertTriangle, 
  CheckCircle,
  Copy,
  Settings,
  Clock,
  Shield,
  FileCode,
  RotateCcw
} from 'lucide-react'
import { Agent, JarInfo } from '@/models'

interface AgentJarManagementProps {
  agent: Agent
  setAgent: (agent: Agent | ((prev: Agent) => Agent)) => void
}

export default function AgentJarManagement({ agent, setAgent }: AgentJarManagementProps) {
  const [isGenerating, setIsGenerating] = useState(false)
  const [isRegeneratingTokens, setIsRegeneratingTokens] = useState(false)
  const [showInstructions, setShowInstructions] = useState(false)
  const [jarInfo, setJarInfo] = useState<JarInfo | null>(null)

  // Get enabled features from feature_config
  const getEnabledFeatures = () => {
    if (!agent.feature_config?.features) return []
    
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

  // FIXED: Enhanced token validation
  const isValidToken = (token?: string | null): boolean => {
    return !!(token && typeof token === 'string' && token.trim().length > 0)
  }

  // FIXED: Enhanced token expiry validation
  const isTokenExpired = (expiry?: string | null): boolean => {
    if (!expiry) return true
    try {
      const expiryDate = new Date(expiry)
      const now = new Date()
      // Check if date is valid
      if (isNaN(expiryDate.getTime())) return true
      return expiryDate <= now
    } catch {
      return true
    }
  }

  // Format token expiry date
  const formatTokenExpiry = (expiry?: string) => {
    if (!expiry) return 'Unknown'
    try {
      const date = new Date(expiry)
      const now = new Date()
      const isExpired = date < now
      const formatted = date.toLocaleDateString() + ' ' + date.toLocaleTimeString()
      return isExpired ? `${formatted} (EXPIRED)` : formatted
    } catch {
      return 'Invalid Date'
    }
  }

  // FIXED: Enhanced token status logic with debugging
  const getTokenStatus = (token?: string | null, expiry?: string | null) => {
    console.log('[DEBUG] Token validation:', { 
      token: token ? `${token.substring(0, 8)}...` : 'null/undefined',
      tokenType: typeof token,
      tokenLength: token?.length || 0,
      expiry,
      expiryValid: expiry ? !isNaN(new Date(expiry).getTime()) : false
    })

    // Check if token exists and is valid
    if (!isValidToken(token)) {
      console.log('[DEBUG] Token missing or invalid')
      return { 
        status: 'missing' as const, 
        color: 'destructive' as const,
        message: 'Token is missing'
      }
    }
    
    // Check if token is expired
    if (isTokenExpired(expiry)) {
      console.log('[DEBUG] Token expired:', expiry)
      return { 
        status: 'expired' as const, 
        color: 'destructive' as const,
        message: 'Token has expired'
      }
    }
    
    console.log('[DEBUG] Token is active')
    return { 
      status: 'active' as const, 
      color: 'default' as const,
      message: 'Token is active'
    }
  }

  // FIXED: Apply proper token validation to both tokens
  const authTokenStatus = getTokenStatus(agent.auth_token, agent.token_expires_at)
  const downloadTokenStatus = getTokenStatus(agent.download_token, agent.token_expires_at)
  const enabledFeatures = getEnabledFeatures()

  // Regenerate authentication tokens
  const handleRegenerateTokens = async () => {
    setIsRegeneratingTokens(true)
    try {
      const response = await fetch(`/api/agents/${agent.agent_id}/regenerate-tokens`, {
        method: 'POST',
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || errorData.message || `Failed to regenerate tokens: ${response.statusText}`)
      }

      const result = await response.json()
      
      if (result.success && result.agent) {
        // Update agent state with new tokens
        setAgent((prev: Agent) => ({
          ...prev,
          auth_token: result.agent.auth_token,
          download_token: result.agent.download_token,
          token_expires_at: result.agent.token_expires_at
        }))
        
        toast.success('Authentication tokens regenerated successfully!')
      } else {
        throw new Error(result.message || 'Failed to regenerate tokens')
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred'
      console.error('[REGENERATE-TOKENS] Error:', errorMessage)
      toast.error(`Failed to regenerate tokens: ${errorMessage}`)
    } finally {
      setIsRegeneratingTokens(false)
    }
  }

  // Generate and download JAR
  const handleGenerateJar = async () => {
    setIsGenerating(true)
    try {
      const response = await fetch(`/api/agents/${agent.agent_id}/download-jar`, {
        method: 'POST',
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || errorData.message || `Failed to generate JAR: ${response.statusText}`)
      }

      const blob = await response.blob()
      const filename = `${agent.agent_name}-agent.jar`
      
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      
      toast.success('JAR file generated and downloaded successfully!')
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred'
      console.error('[GENERATE-JAR] Error:', errorMessage)
      toast.error(`Failed to generate JAR: ${errorMessage}`)
    } finally {
      setIsGenerating(false)
    }
  }

  // Copy installation commands
  const copyInstallationCommands = () => {
    const filename = `${agent.agent_name}-agent.jar`
    const commands = [
      `# Download JAR file`,
      `curl -X POST -L -o "${filename}" "${window.location.origin}/api/agents/${agent.agent_id}/download-jar"`,
      ``,
      `# Copy to target server`,
      `scp "${filename}" user@target-server:/opt/`,
      ``,
      `# Run agent`,
      `java -jar "/opt/${filename}"`,
      ``,
      `# Verify connection`,
      `curl "${window.location.origin}/api/agents/${agent.agent_id}/status"`
    ].join('\n')
    
    navigator.clipboard.writeText(commands)
    toast.success('Installation commands copied to clipboard!')
  }

  // FIXED: Enhanced Token Status Badge Component
  const TokenStatusBadge = ({ 
    tokenType, 
    status 
  }: { 
    tokenType: string
    status: { status: string, color: string, message: string }
  }) => (
    <div className="flex items-center gap-2">
      <span className="text-sm font-medium">{tokenType}:</span>
      <Badge 
        variant={status.color as any}
        className="text-xs"
        title={status.message}
      >
        {status.status === 'active' ? 'Active' : 
         status.status === 'expired' ? 'Expired' : 'Missing'}
      </Badge>
    </div>
  )

  return (
    <div className="space-y-6">
      {/* JAR Management Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="w-5 h-5" />
            JAR File Management
            <Badge variant="outline" className="ml-2">Template-Based</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Token Status Alert with Regenerate Button */}
          {(authTokenStatus.status !== 'active' || downloadTokenStatus.status !== 'active') && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex items-start justify-between">
                <div className="flex items-start">
                  <AlertTriangle className="w-5 h-5 text-yellow-600 mr-3 mt-0.5" />
                  <div>
                    <h4 className="font-medium text-yellow-800">Security Tokens Need Attention</h4>
                    <p className="text-sm text-yellow-700 mt-1">
                      {authTokenStatus.status === 'missing' || downloadTokenStatus.status === 'missing'
                        ? 'Authentication tokens are missing. Click "Regenerate Tokens" to create new secure tokens.'
                        : 'Authentication tokens have expired. Click "Regenerate Tokens" to renew tokens.'
                      }
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Security Status Card */}
          <Card className="bg-gray-50">
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 mb-3">
                <Shield className="w-4 h-4 text-gray-600" />
                <h4 className="font-medium text-gray-800">Security Status</h4>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                <TokenStatusBadge tokenType="Auth Token" status={authTokenStatus} />
                <TokenStatusBadge tokenType="Download Token" status={downloadTokenStatus} />
                <div className="flex items-center gap-2 md:col-span-2">
                  <Clock className="w-4 h-4 text-gray-500" />
                  <span className="font-medium">Expires:</span>
                  <span className="text-gray-600">{formatTokenExpiry(agent.token_expires_at)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Feature Configuration Status */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start">
              <Settings className="w-5 h-5 text-blue-600 mr-3 mt-0.5" />
              <div className="flex-1">
                <h4 className="font-medium text-blue-800">Feature Configuration</h4>
                <div className="mt-2">
                  {enabledFeatures.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {enabledFeatures.map((feature) => (
                        <Badge key={feature} variant="secondary" className="text-xs">
                          {feature}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <Badge variant="outline" className="text-xs">No features enabled</Badge>
                  )}
                </div>
                <p className="text-sm text-blue-700 mt-2">
                  JAR will be built with {enabledFeatures.length} enabled feature{enabledFeatures.length !== 1 ? 's' : ''}
                </p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-3">
            <Button 
              onClick={handleRegenerateTokens}
              disabled={isRegeneratingTokens}
              variant="outline"
              className="flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              {isRegeneratingTokens ? 'Regenerating...' : 'Regenerate Tokens'}
            </Button>
            
            <Button 
              onClick={handleGenerateJar}
              disabled={isGenerating || authTokenStatus.status !== 'active' || downloadTokenStatus.status !== 'active'}
              className="flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              {isGenerating ? 'Generating...' : 'Generate & Download JAR'}
            </Button>
            
            <Button 
              variant="outline"
              onClick={copyInstallationCommands}
              className="flex items-center gap-2"
            >
              <Copy className="w-4 h-4" />
              Copy Commands
            </Button>
            
            <Button 
              variant="ghost"
              onClick={() => setShowInstructions(!showInstructions)}
              className="flex items-center gap-2"
            >
              <FileCode className="w-4 h-4" />
              {showInstructions ? 'Hide' : 'Show'} Instructions
            </Button>
          </div>

          {/* Installation Instructions */}
          {showInstructions && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Installation Instructions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h4 className="font-semibold mb-2">Prerequisites:</h4>
                  <ul className="list-disc list-inside text-sm space-y-1 text-gray-600">
                    <li>Java 11 or higher installed on target system</li>
                    <li>Network access to this monitoring server</li>
                    <li>Appropriate permissions to run Java applications</li>
                  </ul>
                </div>
                
                <div>
                  <h4 className="font-semibold mb-2">Deployment Steps:</h4>
                  <ol className="list-decimal list-inside text-sm space-y-2 text-gray-600">
                    <li>Download the generated JAR file using the button above</li>
                    <li>Transfer the JAR file to your target server</li>
                    <li>Run the agent: <code className="bg-gray-100 px-2 py-1 rounded text-xs">java -jar {agent.agent_name}-agent.jar</code></li>
                    <li>Verify the agent appears online in the dashboard</li>
                    <li>Monitor the configured features in the metrics section</li>
                  </ol>
                </div>

                <div className="bg-yellow-50 border border-yellow-200 rounded p-3">
                  <p className="text-sm text-yellow-800">
                    <strong>Security Note:</strong> The JAR contains embedded authentication tokens. 
                    Keep the file secure and regenerate tokens if compromised.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// Export both default and named for flexibility
export { AgentJarManagement }