"use client"

import type React from "react"
import { useState, useEffect, useRef } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Terminal, Send, Square, Trash2, Download, Wifi, WifiOff, AlertTriangle, Clock } from "lucide-react"
import { useWebSocket } from "@/lib/websocket"
import { ConnectionStatus } from "./connection-status"

interface LiveTerminalProps {
  agentId: string
  agentName: string
}

interface TerminalLine {
  id: string
  type: "input" | "output" | "error" | "system"
  content: string
  timestamp: string
}

interface AgentStatus {
  status: "online" | "offline" | "warning" | "error"
  lastSeen: string | null
  agent?: {
    id: string
    name: string
    sshHost?: string
    sshPort?: number
    tunnelStatus?: string
  }
}

export function LiveTerminal({ agentId, agentName }: LiveTerminalProps) {
  const [lines, setLines] = useState<TerminalLine[]>([])
  const [currentInput, setCurrentInput] = useState("")
  const [isSessionActive, setIsSessionActive] = useState(false)
  const [agentStatus, setAgentStatus] = useState<AgentStatus | null>(null)
  const [isCheckingStatus, setIsCheckingStatus] = useState(true)
  const [sessionError, setSessionError] = useState<string | null>(null)
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const { isConnected, connectionStatus, sendMessage } = useWebSocket({
    url: `ws://localhost:3001/terminal/${agentId}`,
    onMessage: (message) => {
      switch (message.type) {
        case "terminal_output":
          setLines((prev) => [
            ...prev,
            {
              id: `${Date.now()}-${Math.random()}`,
              type: "output",
              content: message.data.output,
              timestamp: message.timestamp,
            },
          ])
          break

        case "terminal_error":
          setLines((prev) => [
            ...prev,
            {
              id: `${Date.now()}-${Math.random()}`,
              type: "error", 
              content: message.data.error,
              timestamp: message.timestamp,
            },
          ])
          break

        case "session_started":
          setIsSessionActive(true)
          setSessionError(null)
          setLines((prev) => [
            ...prev,
            {
              id: `${Date.now()}-${Math.random()}`,
              type: "system",
              content: `Terminal session started on ${message.data.agentName || agentName}`,
              timestamp: message.timestamp,
            },
          ])
          break

        case "session_ended":
          setIsSessionActive(false)
          setLines((prev) => [
            ...prev,
            {
              id: `${Date.now()}-${Math.random()}`,
              type: "system",
              content: `Terminal session ended${message.data.reason ? `: ${message.data.reason}` : ''}`,
              timestamp: message.timestamp,
            },
          ])
          break

        case "session_error":
          setIsSessionActive(false)
          setSessionError(message.data.error)
          if (message.data.agentStatus) {
            setAgentStatus(prev => prev ? { ...prev, status: message.data.agentStatus } : null)
          }
          setLines((prev) => [
            ...prev,
            {
              id: `${Date.now()}-${Math.random()}`,
              type: "error",
              content: `Session Error: ${message.data.error}`,
              timestamp: message.timestamp,
            },
          ])
          break

        case "agent_status":
          setAgentStatus(message.data)
          setIsCheckingStatus(false)
          break

        default:
          console.log("Unknown message type:", message.type)
      }
    },
    onConnect: () => {
      // Check agent status when connected
      checkAgentStatus()
    }
  })

  useEffect(() => {
    // Auto-scroll to bottom when new lines are added
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight
    }
  }, [lines])

  useEffect(() => {
    // Check agent status on component mount and periodically
    if (isConnected) {
      checkAgentStatus()
      const interval = setInterval(checkAgentStatus, 30000) // Check every 30 seconds
      return () => clearInterval(interval)
    }
  }, [isConnected])

  const checkAgentStatus = () => {
    if (isConnected) {
      setIsCheckingStatus(true)
      sendMessage({
        type: "check_agent_status",
        data: { agentId }
      })
    }
  }

  const startSession = () => {
    if (!agentStatus || agentStatus.status === 'offline') {
      setSessionError("Cannot start session: Agent is offline")
      return
    }
    
    setSessionError(null)
    sendMessage({
      type: "start_session",
      data: { agentId },
    })
  }

  const endSession = () => {
    sendMessage({
      type: "end_session",
      data: { agentId },
    })
  }

  const sendCommand = () => {
    if (!currentInput.trim() || !isSessionActive) return

    const command = currentInput.trim()
    setLines((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random()}`,
        type: "input",
        content: `$ ${command}`,
        timestamp: new Date().toISOString(),
      },
    ])

    sendMessage({
      type: "execute_command",
      data: { command },
    })

    setCurrentInput("")
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      sendCommand()
    }
  }

  const clearTerminal = () => {
    setLines([])
    setSessionError(null)
  }

  const downloadLog = () => {
    const logContent = lines
      .map((line) => `[${new Date(line.timestamp).toLocaleString()}] ${line.content}`)
      .join("\n")

    const blob = new Blob([logContent], { type: "text/plain" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `terminal-${agentName}-${new Date().toISOString().split("T")[0]}.log`
    a.click()
    URL.revokeObjectURL(url)
  }

  const getAgentStatusIcon = () => {
    if (!agentStatus) return <Clock className="h-4 w-4" />
    
    switch (agentStatus.status) {
      case 'online':
        return <Wifi className="h-4 w-4" />
      case 'offline':
        return <WifiOff className="h-4 w-4" />
      case 'warning':
        return <AlertTriangle className="h-4 w-4" />
      case 'error':
        return <WifiOff className="h-4 w-4" />
      default:
        return <Clock className="h-4 w-4" />
    }
  }

  const getAgentStatusColor = () => {
    if (!agentStatus) return "bg-gray-100 text-gray-800"
    
    switch (agentStatus.status) {
      case 'online':
        return "bg-green-100 text-green-800"
      case 'offline':
        return "bg-red-100 text-red-800" 
      case 'warning':
        return "bg-yellow-100 text-yellow-800"
      case 'error':
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getLastSeenText = () => {
    if (!agentStatus?.lastSeen) return "Never"
    
    const lastSeen = new Date(agentStatus.lastSeen)
    const now = new Date()
    const diffMs = now.getTime() - lastSeen.getTime()
    const diffMins = Math.floor(diffMs / (1000 * 60))
    
    if (diffMins < 1) return "Just now"
    if (diffMins < 60) return `${diffMins} minutes ago`
    
    const diffHours = Math.floor(diffMins / 60)
    if (diffHours < 24) return `${diffHours} hours ago`
    
    const diffDays = Math.floor(diffHours / 24)
    return `${diffDays} days ago`
  }

  return (
    <div className="space-y-4">
      {/* Agent Status Alert */}
      {agentStatus && agentStatus.status === 'offline' && (
        <Alert>
          <WifiOff className="h-4 w-4" />
          <AlertDescription>
            <strong>Agent Offline:</strong> The agent "{agentName}" is currently offline. 
            Last seen: {getLastSeenText()}. Terminal sessions cannot be started while the agent is offline.
          </AlertDescription>
        </Alert>
      )}

      {sessionError && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>Session Error:</strong> {sessionError}
          </AlertDescription>
        </Alert>
      )}

      <Card className="h-full">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Terminal className="h-5 w-5" />
              Terminal - {agentName}
            </CardTitle>
            <div className="flex items-center gap-2">
              <ConnectionStatus status={connectionStatus} />
              
              {/* Agent Status Badge */}
              <Badge className={`flex items-center gap-1 ${getAgentStatusColor()}`}>
                {getAgentStatusIcon()}
                <span>
                  {isCheckingStatus ? "Checking..." : 
                   agentStatus ? agentStatus.status.charAt(0).toUpperCase() + agentStatus.status.slice(1) : 
                   "Unknown"}
                </span>
              </Badge>

              {/* Session Status Badge */}
              {isSessionActive && (
                <Badge className="bg-blue-100 text-blue-800">
                  <Terminal className="h-3 w-3 mr-1" />
                  Session Active
                </Badge>
              )}
            </div>
          </div>
          
          {/* Agent Details */}
          {agentStatus?.agent && (
            <div className="text-sm text-gray-600 flex items-center gap-4">
              <span>ID: {agentStatus.agent.id.substring(0, 8)}...</span>
              {agentStatus.agent.sshHost && (
                <span>SSH: {agentStatus.agent.sshHost}:{agentStatus.agent.sshPort || 22}</span>
              )}
              <span>Last Seen: {getLastSeenText()}</span>
            </div>
          )}
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Terminal Controls */}
          <div className="flex items-center gap-2">
            {!isSessionActive ? (
              <Button 
                onClick={startSession} 
                disabled={!isConnected || !agentStatus || agentStatus.status === 'offline'} 
                size="sm"
              >
                Start Session
              </Button>
            ) : (
              <Button onClick={endSession} variant="outline" size="sm">
                <Square className="h-3 w-3 mr-1" />
                End Session
              </Button>
            )}
            
            <Button onClick={clearTerminal} variant="outline" size="sm">
              <Trash2 className="h-3 w-3 mr-1" />
              Clear
            </Button>
            
            <Button onClick={downloadLog} variant="outline" size="sm" disabled={lines.length === 0}>
              <Download className="h-3 w-3 mr-1" />
              Download
            </Button>

            <Button onClick={checkAgentStatus} variant="outline" size="sm" disabled={isCheckingStatus}>
              {getAgentStatusIcon()}
              {isCheckingStatus ? "Checking..." : "Refresh Status"}
            </Button>
          </div>

          {/* Terminal Output */}
          <div className="bg-black text-green-400 rounded-md p-4 font-mono text-sm h-96">
            <ScrollArea className="h-full" ref={scrollAreaRef}>
              <div className="space-y-1">
                {lines.length === 0 && !isSessionActive && (
                  <div className="text-gray-500 text-center py-8">
                    {agentStatus?.status === 'offline' ? (
                      <>
                        <WifiOff className="h-8 w-8 mx-auto mb-2" />
                        <div>Agent is offline</div>
                        <div className="text-xs mt-1">Terminal unavailable until agent reconnects</div>
                      </>
                    ) : (
                      <>
                        <Terminal className="h-8 w-8 mx-auto mb-2" />
                        <div>Click "Start Session" to begin</div>
                      </>
                    )}
                  </div>
                )}
                
                {lines.map((line) => (
                  <div
                    key={line.id}
                    className={`
                      ${line.type === "input" ? "text-white" : ""}
                      ${line.type === "error" ? "text-red-400" : ""}
                      ${line.type === "system" ? "text-yellow-400" : ""}
                    `}
                  >
                    {line.content}
                  </div>
                ))}
                
                {isSessionActive && (
                  <div className="flex items-center">
                    <span className="text-white">$ </span>
                    <span className="animate-pulse">_</span>
                  </div>
                )}
              </div>
            </ScrollArea>
          </div>

          {/* Command Input */}
          <div className="flex gap-2">
            <Input
              ref={inputRef}
              value={currentInput}
              onChange={(e) => setCurrentInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={
                !agentStatus ? "Checking agent status..." :
                agentStatus.status === 'offline' ? "Agent is offline" :
                isSessionActive ? "Enter command..." : 
                "Start a session to execute commands"
              }
              disabled={!isSessionActive || !agentStatus || agentStatus.status === 'offline'}
              className="font-mono"
            />
            <Button 
              onClick={sendCommand} 
              disabled={!isSessionActive || !currentInput.trim() || !agentStatus || agentStatus.status === 'offline'} 
              size="icon"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}