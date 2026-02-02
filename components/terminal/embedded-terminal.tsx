// components/terminal/embedded-terminal.tsx
"use client"

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { 
  Terminal, 
  Send, 
  Square, 
  Trash2, 
  Download, 
  Wifi, 
  WifiOff, 
  AlertTriangle, 
  Clock,
  Maximize2,
  Minimize2,
  Copy,
  RefreshCw
} from "lucide-react"
import { toast } from "sonner"

interface EmbeddedTerminalProps {
  agentId: string
  agentName: string
  agentStatus: "online" | "offline" | "maintenance" | "error"
  onStatusChange?: (status: string) => void
}

interface TerminalLine {
  id: string
  type: "input" | "output" | "error" | "system"
  content: string
  timestamp: string
  user?: string
}

interface WebSocketConnection {
  ws: WebSocket | null
  isConnected: boolean
  reconnectAttempts: number
  maxReconnectAttempts: number
}

export function EmbeddedTerminal({ 
  agentId, 
  agentName, 
  agentStatus, 
  onStatusChange 
}: EmbeddedTerminalProps) {
  const [lines, setLines] = useState<TerminalLine[]>([])
  const [currentInput, setCurrentInput] = useState("")
  const [isSessionActive, setIsSessionActive] = useState(false)
  const [sessionError, setSessionError] = useState<string | null>(null)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [connection, setConnection] = useState<WebSocketConnection>({
    ws: null,
    isConnected: false,
    reconnectAttempts: 0,
    maxReconnectAttempts: 5
  })

  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const terminalRef = useRef<HTMLDivElement>(null)
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>()

  // WebSocket URL configuration
  const getWebSocketUrl = () => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const host = process.env.NODE_ENV === 'development' 
      ? 'localhost:3001' 
      : window.location.host
    return `${protocol}//${host}/terminal/${agentId}`
  }

  // Add terminal line
  const addLine = useCallback((line: Omit<TerminalLine, 'id'>) => {
    setLines(prev => [...prev, {
      ...line,
      id: `${Date.now()}-${Math.random()}`
    }])
  }, [])

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollElement = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]')
      if (scrollElement) {
        scrollElement.scrollTop = scrollElement.scrollHeight
      }
    }
  }, [lines])

  // WebSocket connection management
  const connectWebSocket = useCallback(() => {
    if (connection.ws?.readyState === WebSocket.OPEN) {
      return
    }

    try {
      const ws = new WebSocket(getWebSocketUrl())

      ws.onopen = () => {
        console.log(`Terminal WebSocket connected for agent ${agentId}`)
        setConnection(prev => ({
          ...prev,
          ws,
          isConnected: true,
          reconnectAttempts: 0
        }))
        setSessionError(null)
        
        // Send initial connection message
        ws.send(JSON.stringify({
          type: 'start_session',
          agentId,
          agentName
        }))
      }

      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data)
          handleWebSocketMessage(message)
        } catch (error) {
          console.error('Failed to parse WebSocket message:', error)
          addLine({
            type: 'error',
            content: 'Failed to parse server message',
            timestamp: new Date().toISOString()
          })
        }
      }

      ws.onclose = (event) => {
        console.log(`Terminal WebSocket closed for agent ${agentId}:`, event.code, event.reason)
        setConnection(prev => ({ ...prev, ws: null, isConnected: false }))
        setIsSessionActive(false)
        
        if (event.code !== 1000 && connection.reconnectAttempts < connection.maxReconnectAttempts) {
          // Attempt reconnection unless it was a clean close
          const delay = Math.min(1000 * Math.pow(2, connection.reconnectAttempts), 30000)
          reconnectTimeoutRef.current = setTimeout(() => {
            setConnection(prev => ({ ...prev, reconnectAttempts: prev.reconnectAttempts + 1 }))
            connectWebSocket()
          }, delay)
        }
      }

      ws.onerror = (error) => {
        console.error(`Terminal WebSocket error for agent ${agentId}:`, error)
        addLine({
          type: 'error',
          content: 'WebSocket connection error',
          timestamp: new Date().toISOString()
        })
      }

    } catch (error) {
      console.error('Failed to create WebSocket connection:', error)
      setSessionError('Failed to establish connection')
    }
  }, [agentId, agentName, connection.reconnectAttempts, connection.maxReconnectAttempts, addLine])

  // Handle WebSocket messages
  const handleWebSocketMessage = useCallback((message: any) => {
    switch (message.type) {
      case 'terminal_output':
        addLine({
          type: 'output',
          content: message.data.output || message.output,
          timestamp: message.timestamp || new Date().toISOString()
        })
        break

      case 'terminal_error':
        addLine({
          type: 'error',
          content: message.data.error || message.error,
          timestamp: message.timestamp || new Date().toISOString()
        })
        break

      case 'session_started':
        setIsSessionActive(true)
        setSessionError(null)
        addLine({
          type: 'system',
          content: `Terminal session started on ${agentName}`,
          timestamp: message.timestamp || new Date().toISOString()
        })
        toast.success('Terminal session started')
        break

      case 'session_ended':
        setIsSessionActive(false)
        addLine({
          type: 'system',
          content: `Terminal session ended${message.data?.reason ? `: ${message.data.reason}` : ''}`,
          timestamp: message.timestamp || new Date().toISOString()
        })
        break

      case 'session_error':
        setIsSessionActive(false)
        setSessionError(message.data?.error || message.error || 'Unknown session error')
        addLine({
          type: 'error',
          content: message.data?.error || message.error || 'Terminal session error',
          timestamp: message.timestamp || new Date().toISOString()
        })
        break

      case 'agent_status':
        if (onStatusChange && message.data?.status) {
          onStatusChange(message.data.status)
        }
        break

      default:
        console.log('Unknown terminal message type:', message.type)
    }
  }, [agentName, addLine, onStatusChange])

  // Send command to terminal
  const sendCommand = useCallback(() => {
    if (!connection.ws || !isSessionActive || !currentInput.trim()) return

    const command = currentInput.trim()
    
    // Add command to terminal display
    addLine({
      type: 'input',
      content: `$ ${command}`,
      timestamp: new Date().toISOString(),
      user: 'user'
    })

    // Send command via WebSocket
    connection.ws.send(JSON.stringify({
      type: 'terminal_input',
      command,
      agentId
    }))

    setCurrentInput("")
  }, [connection.ws, isSessionActive, currentInput, agentId, addLine])

  // Start terminal session
  const startSession = useCallback(() => {
    if (agentStatus !== 'online') {
      toast.error('Agent must be online to start terminal session')
      return
    }
    
    if (!connection.isConnected) {
      connectWebSocket()
    } else if (connection.ws && !isSessionActive) {
      connection.ws.send(JSON.stringify({
        type: 'start_session',
        agentId,
        agentName
      }))
    }
  }, [agentStatus, connection.isConnected, connection.ws, isSessionActive, agentId, agentName, connectWebSocket])

  // End terminal session
  const endSession = useCallback(() => {
    if (connection.ws && isSessionActive) {
      connection.ws.send(JSON.stringify({
        type: 'end_session',
        agentId
      }))
    }
    setIsSessionActive(false)
  }, [connection.ws, isSessionActive, agentId])

  // Clear terminal
  const clearTerminal = useCallback(() => {
    setLines([])
  }, [])

  // Copy terminal content
  const copyTerminalContent = useCallback(() => {
    const content = lines.map(line => {
      const timestamp = new Date(line.timestamp).toLocaleTimeString()
      return `[${timestamp}] ${line.content}`
    }).join('\n')
    
    navigator.clipboard.writeText(content).then(() => {
      toast.success('Terminal content copied to clipboard')
    }).catch(() => {
      toast.error('Failed to copy terminal content')
    })
  }, [lines])

  // Download terminal log
  const downloadLog = useCallback(() => {
    const content = lines.map(line => {
      const timestamp = new Date(line.timestamp).toLocaleString()
      return `[${timestamp}] [${line.type.toUpperCase()}] ${line.content}`
    }).join('\n')
    
    const blob = new Blob([content], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `terminal-${agentName}-${new Date().toISOString().split('T')[0]}.log`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    toast.success('Terminal log downloaded')
  }, [lines, agentName])

  // Handle input key press
  const handleInputKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      sendCommand()
    }
  }

  // Initialize WebSocket connection when agent comes online
  useEffect(() => {
    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current)
      }
      if (connection.ws) {
        connection.ws.close(1000, 'Component unmounting')
      }
    }
  }, [])

  // Auto-focus input when session becomes active
  useEffect(() => {
    if (isSessionActive && inputRef.current) {
      inputRef.current.focus()
    }
  }, [isSessionActive])

  const getConnectionStatus = () => {
    if (!connection.isConnected) return { color: 'text-red-500', icon: WifiOff, text: 'Disconnected' }
    if (isSessionActive) return { color: 'text-green-500', icon: Wifi, text: 'Active Session' }
    return { color: 'text-yellow-500', icon: Clock, text: 'Connected' }
  }

  const connectionStatus = getConnectionStatus()

  return (
    <Card className={`${isFullscreen ? 'fixed inset-4 z-50' : 'w-full'} transition-all duration-200`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center text-lg">
            <Terminal className="w-5 h-5 mr-2" />
            Terminal - {agentName}
          </CardTitle>
          
          <div className="flex items-center gap-2">
            {/* Connection Status */}
            <div className="flex items-center gap-1 text-sm">
              <connectionStatus.icon className={`w-4 h-4 ${connectionStatus.color}`} />
              <span className={connectionStatus.color}>{connectionStatus.text}</span>
            </div>
            
            {/* Agent Status */}
            <Badge variant={agentStatus === 'online' ? 'default' : 'secondary'}>
              {agentStatus}
            </Badge>
            
            {/* Action Buttons */}
            <div className="flex gap-1">
              <Button 
                size="sm" 
                variant="outline" 
                onClick={copyTerminalContent}
                disabled={lines.length === 0}
                title="Copy terminal content"
              >
                <Copy className="w-4 h-4" />
              </Button>
              
              <Button 
                size="sm" 
                variant="outline" 
                onClick={downloadLog}
                disabled={lines.length === 0}
                title="Download terminal log"
              >
                <Download className="w-4 h-4" />
              </Button>
              
              <Button 
                size="sm" 
                variant="outline" 
                onClick={clearTerminal}
                disabled={lines.length === 0}
                title="Clear terminal"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
              
              <Button 
                size="sm" 
                variant="outline" 
                onClick={() => setIsFullscreen(!isFullscreen)}
                title={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              >
                {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </Button>
            </div>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="p-0">
        {/* Error Alert */}
        {sessionError && (
          <div className="p-4 pb-0">
            <Alert className="border-red-200 bg-red-50">
              <AlertTriangle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-800">
                {sessionError}
              </AlertDescription>
            </Alert>
          </div>
        )}
        
        {/* Terminal Content */}
        <div className="border rounded-lg m-4 bg-black text-green-400 font-mono">
          {/* Terminal Header */}
          <div className="flex items-center justify-between px-4 py-2 bg-gray-800 border-b border-gray-600">
            <div className="flex items-center gap-2">
              <div className="flex gap-1">
                <div className="w-3 h-3 rounded-full bg-red-500"></div>
                <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                <div className="w-3 h-3 rounded-full bg-green-500"></div>
              </div>
              <span className="text-sm text-gray-300">
                {agentName} - {isSessionActive ? 'Active' : 'Inactive'}
              </span>
            </div>
            
            {/* Session Controls */}
            <div className="flex gap-2">
              {!isSessionActive ? (
                <Button 
                  size="sm" 
                  onClick={startSession}
                  disabled={agentStatus !== 'online' || connection.reconnectAttempts >= connection.maxReconnectAttempts}
                  className="bg-green-600 hover:bg-green-700 text-white"
                >
                  Start Session
                </Button>
              ) : (
                <Button 
                  size="sm" 
                  onClick={endSession}
                  variant="destructive"
                  className="bg-red-600 hover:bg-red-700 text-white"
                >
                  <Square className="w-4 h-4 mr-1" />
                  End Session
                </Button>
              )}
            </div>
          </div>
          
          {/* Terminal Output */}
          <ScrollArea 
            ref={scrollAreaRef}
            className={`${isFullscreen ? 'h-[calc(100vh-250px)]' : 'h-96'} p-4`}
          >
            {lines.length === 0 ? (
              <div className="text-center text-gray-500 py-8">
                <Terminal className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>Terminal ready. {agentStatus === 'online' ? 'Click "Start Session" to begin.' : 'Waiting for agent to come online...'}</p>
              </div>
            ) : (
              <div className="space-y-1">
                {lines.map((line) => (
                  <div key={line.id} className={`text-sm whitespace-pre-wrap ${
                    line.type === 'error' ? 'text-red-400' :
                    line.type === 'system' ? 'text-yellow-400' :
                    line.type === 'input' ? 'text-blue-400' :
                    'text-green-400'
                  }`}>
                    <span className="text-gray-500 text-xs mr-2">
                      {new Date(line.timestamp).toLocaleTimeString()}
                    </span>
                    {line.content}
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
          
          {/* Terminal Input */}
          <div className="border-t border-gray-600 p-4">
            <div className="flex gap-2">
              <span className="text-green-400 pt-2">$</span>
              <Input
                ref={inputRef}
                value={currentInput}
                onChange={(e) => setCurrentInput(e.target.value)}
                onKeyPress={handleInputKeyPress}
                placeholder={isSessionActive ? "Enter command..." : "Start session to enable input"}
                disabled={!isSessionActive}
                className="bg-transparent border-gray-600 text-green-400 placeholder-gray-500 focus:border-green-400"
              />
              <Button
                onClick={sendCommand}
                disabled={!isSessionActive || !currentInput.trim()}
                size="sm"
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}