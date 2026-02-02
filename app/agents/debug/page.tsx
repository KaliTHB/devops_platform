"use client"

import React, { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { 
  RefreshCw, 
  CheckCircle, 
  XCircle, 
  AlertCircle, 
  Server, 
  Database,
  Network,
  Eye,
  Copy,
  ExternalLink
} from "lucide-react"
import { toast } from "sonner"

interface DebugResponse {
  success: boolean
  agents: any[]
  count: number
  pagination?: any
  meta?: any
  error?: string
}

interface ApiTest {
  name: string
  description: string
  endpoint: string
  params?: Record<string, string>
}

const API_TESTS: ApiTest[] = [
  {
    name: "Basic Fetch",
    description: "Fetch all agents without filters",
    endpoint: "/api/agents"
  },
  {
    name: "Online Agents",
    description: "Fetch only online agents",
    endpoint: "/api/agents",
    params: { status: "online" }
  },
  {
    name: "Offline Agents", 
    description: "Fetch only offline agents",
    endpoint: "/api/agents",
    params: { status: "offline" }
  },
  {
    name: "With Pagination",
    description: "Fetch with pagination (page 1, limit 5)",
    endpoint: "/api/agents",
    params: { page: "1", limit: "5" }
  },
  {
    name: "Search Test",
    description: "Search for agents containing 'test'",
    endpoint: "/api/agents",
    params: { search: "test" }
  }
]

export default function AgentsDebugPage() {
  const [loading, setLoading] = useState(false)
  const [response, setResponse] = useState<DebugResponse | null>(null)
  const [error, setError] = useState<string>("")
  const [selectedTest, setSelectedTest] = useState<ApiTest | null>(null)
  
  // Manual test parameters
  const [status, setStatus] = useState("")
  const [search, setSearch] = useState("")
  const [page, setPage] = useState("1")
  const [limit, setLimit] = useState("10")
  const [clientId, setClientId] = useState("")

  const runTest = async (test: ApiTest) => {
    setLoading(true)
    setError("")
    setResponse(null)
    setSelectedTest(test)

    try {
      const params = new URLSearchParams(test.params || {})
      const url = `${test.endpoint}?${params.toString()}`
      
      console.log(`Running test: ${test.name}`)
      console.log(`URL: ${url}`)

      const res = await fetch(url)
      const data = await res.json()

      console.log(`Response for ${test.name}:`, data)
      setResponse(data)

      if (!res.ok) {
        setError(`HTTP ${res.status}: ${data.error || 'Unknown error'}`)
      } else {
        toast.success(`${test.name} completed successfully`)
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error'
      setError(errorMsg)
      console.error(`Test ${test.name} failed:`, err)
      toast.error(`${test.name} failed`)
    } finally {
      setLoading(false)
    }
  }

  const runManualTest = async () => {
    setLoading(true)
    setError("")
    setResponse(null)
    setSelectedTest(null)

    try {
      const params = new URLSearchParams()
      if (status) params.append('status', status)
      if (search) params.append('search', search)
      if (page) params.append('page', page)
      if (limit) params.append('limit', limit)
      if (clientId) params.append('client_id', clientId)

      const url = `/api/agents?${params.toString()}`
      console.log("Running manual test:", url)

      const res = await fetch(url)
      const data = await res.json()

      console.log("Manual test response:", data)
      setResponse(data)

      if (!res.ok) {
        setError(`HTTP ${res.status}: ${data.error || 'Unknown error'}`)
      } else {
        toast.success("Manual test completed successfully")
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error'
      setError(errorMsg)
      console.error("Manual test failed:", err)
      toast.error("Manual test failed")
    } finally {
      setLoading(false)
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    toast.success("Copied to clipboard")
  }

  const testDatabaseConnection = async () => {
    setLoading(true)
    try {
      // This would be a simple endpoint to test database connectivity
      const res = await fetch('/api/health')
      const data = await res.json()
      
      if (res.ok) {
        toast.success("Database connection successful")
      } else {
        toast.error("Database connection failed")
      }
    } catch (err) {
      toast.error("Failed to test database connection")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Agents API Debug Tool</h1>
          <p className="text-gray-600">Test and debug the agents API endpoints</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={testDatabaseConnection} disabled={loading}>
            <Database className="w-4 h-4 mr-2" />
            Test DB Connection
          </Button>
          <Button variant="outline" onClick={() => window.open('/api/agents', '_blank')}>
            <ExternalLink className="w-4 h-4 mr-2" />
            Open API in New Tab
          </Button>
        </div>
      </div>

      <Tabs defaultValue="preset" className="space-y-4">
        <TabsList>
          <TabsTrigger value="preset">Preset Tests</TabsTrigger>
          <TabsTrigger value="manual">Manual Test</TabsTrigger>
        </TabsList>

        {/* Preset Tests Tab */}
        <TabsContent value="preset">
          <Card>
            <CardHeader>
              <CardTitle>Predefined API Tests</CardTitle>
              <CardDescription>
                Run common API test scenarios to verify functionality
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {API_TESTS.map((test, index) => (
                  <Card key={index} className="cursor-pointer hover:shadow-md transition-shadow">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-3">
                        <h3 className="font-semibold">{test.name}</h3>
                        <Button
                          size="sm"
                          onClick={() => runTest(test)}
                          disabled={loading}
                        >
                          {loading && selectedTest === test ? (
                            <RefreshCw className="w-3 h-3 animate-spin" />
                          ) : (
                            "Run"
                          )}
                        </Button>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">{test.description}</p>
                      <div className="text-xs bg-gray-100 p-2 rounded">
                        <strong>URL:</strong> {test.endpoint}
                        {test.params && (
                          <div className="mt-1">
                            <strong>Params:</strong> {JSON.stringify(test.params)}
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Manual Test Tab */}
        <TabsContent value="manual">
          <Card>
            <CardHeader>
              <CardTitle>Custom API Test</CardTitle>
              <CardDescription>
                Configure and run custom API tests with your own parameters
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Test Parameters */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Status Filter</label>
                  <Select value={status} onValueChange={setStatus}>
                    <SelectTrigger>
                      <SelectValue placeholder="Any Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">Any Status</SelectItem>
                      <SelectItem value="online">online</SelectItem>
                      <SelectItem value="offline">offline</SelectItem>
                      <SelectItem value="warning">warning</SelectItem>
                      <SelectItem value="error">error</SelectItem>
                      <SelectItem value="maintenance">maintenance</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Search</label>
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search term..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Page</label>
                  <Input
                    type="number"
                    value={page}
                    onChange={(e) => setPage(e.target.value)}
                    min="1"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Limit</label>
                  <Input
                    type="number"
                    value={limit}
                    onChange={(e) => setLimit(e.target.value)}
                    min="1"
                    max="100"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Client ID</label>
                  <Input
                    value={clientId}
                    onChange={(e) => setClientId(e.target.value)}
                    placeholder="Client UUID..."
                  />
                </div>
              </div>

              {/* Test URL Preview */}
              <div className="bg-gray-100 p-3 rounded">
                <div className="flex items-center justify-between mb-2">
                  <strong className="text-sm">Test URL:</strong>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => copyToClipboard(`/api/agents?${new URLSearchParams({
                      ...(status && { status }),
                      ...(search && { search }),
                      ...(page && { page }),
                      ...(limit && { limit }),
                      ...(clientId && { client_id: clientId })
                    }).toString()}`)}
                  >
                    <Copy className="w-3 h-3" />
                  </Button>
                </div>
                <code className="text-sm break-all">
                  /api/agents?{new URLSearchParams({
                    ...(status && { status }),
                    ...(search && { search }),
                    ...(page && { page }),
                    ...(limit && { limit }),
                    ...(clientId && { client_id: clientId })
                  }).toString()}
                </code>
              </div>

              {/* Run Test Button */}
              <Button 
                onClick={runManualTest} 
                disabled={loading}
                className="w-full"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    Running Test...
                  </>
                ) : (
                  <>
                    <Eye className="w-4 h-4 mr-2" />
                    Run Custom Test
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Error Display */}
      {error && (
        <Card className="border-red-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-600">
              <XCircle className="w-5 h-5" />
              Error
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-red-600 font-mono">{error}</p>
          </CardContent>
        </Card>
      )}

      {/* Response Display */}
      {response && (
        <div className="space-y-4">
          {/* Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {response.success ? (
                  <>
                    <CheckCircle className="w-5 h-5 text-green-600" />
                    API Response Summary
                  </>
                ) : (
                  <>
                    <XCircle className="w-5 h-5 text-red-600" />
                    API Response Summary
                  </>
                )}
                <Badge variant={response.success ? "default" : "destructive"}>
                  {response.success ? "Success" : "Failed"}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center p-3 bg-blue-50 rounded">
                  <p className="text-sm text-gray-600">Agents Returned</p>
                  <p className="text-2xl font-bold text-blue-600">{response.agents?.length || 0}</p>
                </div>
                <div className="text-center p-3 bg-green-50 rounded">
                  <p className="text-sm text-gray-600">Total Count</p>
                  <p className="text-2xl font-bold text-green-600">{response.count || 0}</p>
                </div>
                {response.pagination && (
                  <>
                    <div className="text-center p-3 bg-purple-50 rounded">
                      <p className="text-sm text-gray-600">Total in DB</p>
                      <p className="text-2xl font-bold text-purple-600">{response.pagination.total || 0}</p>
                    </div>
                    <div className="text-center p-3 bg-orange-50 rounded">
                      <p className="text-sm text-gray-600">Current Page</p>
                      <p className="text-2xl font-bold text-orange-600">{response.pagination.page || 1}</p>
                    </div>
                  </>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Meta Statistics */}
          {response.meta && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Server className="w-5 h-5" />
                  Agent Statistics
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
                  <div className="text-center p-3 bg-gray-50 rounded">
                    <p className="text-sm text-gray-600">Total</p>
                    <p className="text-xl font-bold">{response.meta.totalAgents || 0}</p>
                  </div>
                  <div className="text-center p-3 bg-green-50 rounded">
                    <p className="text-sm text-gray-600">Online</p>
                    <p className="text-xl font-bold text-green-600">{response.meta.onlineAgents || 0}</p>
                  </div>
                  <div className="text-center p-3 bg-red-50 rounded">
                    <p className="text-sm text-gray-600">Offline</p>
                    <p className="text-xl font-bold text-red-600">{response.meta.offlineAgents || 0}</p>
                  </div>
                  <div className="text-center p-3 bg-yellow-50 rounded">
                    <p className="text-sm text-gray-600">Warning</p>
                    <p className="text-xl font-bold text-yellow-600">{response.meta.warningAgents || 0}</p>
                  </div>
                  <div className="text-center p-3 bg-red-50 rounded">
                    <p className="text-sm text-gray-600">Error</p>
                    <p className="text-xl font-bold text-red-600">{response.meta.errorAgents || 0}</p>
                  </div>
                  <div className="text-center p-3 bg-blue-50 rounded">
                    <p className="text-sm text-gray-600">Maintenance</p>
                    <p className="text-xl font-bold text-blue-600">{response.meta.maintenanceAgents || 0}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Agents List */}
          {response.agents && response.agents.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Returned Agents ({response.agents.length})</span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => copyToClipboard(JSON.stringify(response.agents, null, 2))}
                  >
                    <Copy className="w-3 h-3 mr-1" />
                    Copy JSON
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 max-h-96 overflow-auto">
                  {response.agents.map((agent, index) => (
                    <div key={agent.agent_id || index} className="border rounded p-3 hover:bg-gray-50">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-semibold">{agent.agent_name || agent.name || 'Unknown'}</h4>
                        <Badge className={
                          agent.status === 'online' ? 'bg-green-500 text-white' :
                          agent.status === 'offline' ? 'bg-red-500 text-white' :
                          agent.status === 'warning' ? 'bg-yellow-500 text-white' :
                          'bg-gray-500 text-white'
                        }>
                          {agent.status?.toUpperCase() || 'UNKNOWN'}
                        </Badge>
                      </div>
                      <div className="text-sm text-gray-600 grid grid-cols-2 gap-2">
                        <div><strong>ID:</strong> <code className="text-xs">{agent.agent_id || agent.id || 'N/A'}</code></div>
                        <div><strong>Hostname:</strong> {agent.hostname || 'N/A'}</div>
                        <div><strong>IP:</strong> {agent.ip_address || 'N/A'}</div>
                        <div><strong>Last Seen:</strong> {agent.last_seen ? new Date(agent.last_seen).toLocaleString() : 'Never'}</div>
                        {agent.client && (
                          <div className="col-span-2"><strong>Client:</strong> {agent.client.name}</div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Raw Response */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Raw API Response</span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => copyToClipboard(JSON.stringify(response, null, 2))}
                >
                  <Copy className="w-3 h-3 mr-1" />
                  Copy
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <pre className="bg-gray-100 p-4 rounded text-xs overflow-auto max-h-96 border">
                {JSON.stringify(response, null, 2)}
              </pre>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}