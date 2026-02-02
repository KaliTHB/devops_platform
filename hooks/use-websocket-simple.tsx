// hooks/use-websocket-simple.tsx
"use client"

import { useEffect, useRef, useState, useCallback } from 'react'

interface UseWebSocketOptions {
  url?: string
  onMessage?: (message: any) => void
  onConnect?: () => void
  onDisconnect?: () => void
  onError?: (error: Event) => void
  reconnectAttempts?: number
  reconnectInterval?: number
  enabled?: boolean
}

interface WebSocketHookReturn {
  isConnected: boolean
  connectionStatus: 'connecting' | 'connected' | 'disconnected' | 'error'
  sendMessage: (message: any) => void
  connect: () => void
  disconnect: () => void
  reconnect: () => void
}

export function useWebSocket(options: UseWebSocketOptions): WebSocketHookReturn {
  const {
    url,
    onMessage,
    onConnect,
    onDisconnect,
    onError,
    reconnectAttempts = 3,
    reconnectInterval = 2000,
    enabled = true
  } = options

  const [isConnected, setIsConnected] = useState(false)
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected' | 'error'>('disconnected')
  const [currentReconnectAttempts, setCurrentReconnectAttempts] = useState(0)

  const wsRef = useRef<WebSocket | null>(null)
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>()
  const messageQueueRef = useRef<any[]>([])

  const sendMessage = useCallback((message: any) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(typeof message === 'string' ? message : JSON.stringify(message))
    } else {
      // Queue message for when connection is established
      messageQueueRef.current.push(message)
    }
  }, [])

  const connect = useCallback(() => {
    if (!url || !enabled) return
    
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      return
    }

    try {
      setConnectionStatus('connecting')
      wsRef.current = new WebSocket(url)

      wsRef.current.onopen = () => {
        setIsConnected(true)
        setConnectionStatus('connected')
        setCurrentReconnectAttempts(0)
        onConnect?.()

        // Send any queued messages
        while (messageQueueRef.current.length > 0) {
          const queuedMessage = messageQueueRef.current.shift()
          sendMessage(queuedMessage)
        }
      }

      wsRef.current.onmessage = (event) => {
        try {
          const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data
          onMessage?.(data)
        } catch (error) {
          console.error('Failed to parse WebSocket message:', error)
          onMessage?.({ type: 'error', error: 'Failed to parse message' })
        }
      }

      wsRef.current.onclose = (event) => {
        setIsConnected(false)
        setConnectionStatus('disconnected')
        onDisconnect?.()

        // Attempt reconnection if not a clean close and attempts remain
        if (event.code !== 1000 && currentReconnectAttempts < reconnectAttempts && enabled) {
          reconnectTimeoutRef.current = setTimeout(() => {
            setCurrentReconnectAttempts(prev => prev + 1)
            connect()
          }, reconnectInterval * (currentReconnectAttempts + 1))
        }
      }

      wsRef.current.onerror = (error) => {
        setConnectionStatus('error')
        onError?.(error)
      }

    } catch (error) {
      setConnectionStatus('error')
      console.error('WebSocket connection failed:', error)
    }
  }, [url, enabled, onConnect, onMessage, onDisconnect, onError, currentReconnectAttempts, reconnectAttempts, reconnectInterval, sendMessage])

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current)
    }
    
    if (wsRef.current) {
      wsRef.current.close(1000, 'Client disconnect')
      wsRef.current = null
    }
    
    setIsConnected(false)
    setConnectionStatus('disconnected')
    setCurrentReconnectAttempts(0)
    messageQueueRef.current = []
  }, [])

  const reconnect = useCallback(() => {
    disconnect()
    setTimeout(connect, 100)
  }, [disconnect, connect])

  // Auto-connect on mount if enabled
  useEffect(() => {
    if (enabled && url) {
      connect()
    }

    return () => {
      disconnect()
    }
  }, [enabled, url]) // Only reconnect when url or enabled changes

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current)
      }
      if (wsRef.current) {
        wsRef.current.close(1000, 'Component unmounting')
      }
    }
  }, [])

  return {
    isConnected,
    connectionStatus,
    sendMessage,
    connect,
    disconnect,
    reconnect
  }
}