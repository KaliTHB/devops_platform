"use client"

import { useEffect, useRef, useState } from "react"

export interface WebSocketMessage {
  type: string
  data: any
  timestamp: string
}

export interface WebSocketHookOptions {
  url?: string
  onMessage?: (message: WebSocketMessage) => void
  onConnect?: () => void
  onDisconnect?: () => void
  onError?: (error: Event) => void
  reconnectInterval?: number
  maxReconnectAttempts?: number
  enabled?: boolean
}

export function useWebSocket({
  url,
  onMessage,
  onConnect,
  onDisconnect,
  onError,
  reconnectInterval = 3000,
  maxReconnectAttempts = 5,
  enabled,
}: WebSocketHookOptions) {
  const [isConnected, setIsConnected] = useState(false)
  const [connectionStatus, setConnectionStatus] = useState<"connecting" | "connected" | "disconnected" | "error">(
    "disconnected",
  )
  const wsRef = useRef<WebSocket | null>(null)
  const reconnectAttemptsRef = useRef(0)
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  const websocketEnabled = enabled ?? process.env.NEXT_PUBLIC_WEBSOCKET_ENABLED === "true"
  const websocketUrl = url ?? process.env.NEXT_PUBLIC_WEBSOCKET_URL ?? "ws://localhost:3001/ws"

  const shouldConnect =
  websocketEnabled &&
  typeof window !== "undefined" &&
  websocketUrl &&
  (process.env.NODE_ENV !== "development" || process.env.NEXT_PUBLIC_ALLOW_DEV_WS === "true");

  const connect = () => {
    if (!shouldConnect) {
      console.log("WebSocket connection disabled via environment configuration")
      return
    }

    if (wsRef.current?.readyState === WebSocket.OPEN) {
      return
    }

    setConnectionStatus("connecting")

    try {
      wsRef.current = new WebSocket(websocketUrl)

      wsRef.current.onopen = () => {
        setIsConnected(true)
        setConnectionStatus("connected")
        reconnectAttemptsRef.current = 0
        onConnect?.()
      }

      wsRef.current.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data)
          onMessage?.(message)
        } catch (error) {
          console.error("Failed to parse WebSocket message:", error)
        }
      }

      wsRef.current.onclose = () => {
        setIsConnected(false)
        setConnectionStatus("disconnected")
        onDisconnect?.()

        if (shouldConnect && reconnectAttemptsRef.current < maxReconnectAttempts) {
          reconnectAttemptsRef.current++
          reconnectTimeoutRef.current = setTimeout(() => {
            connect()
          }, reconnectInterval)
        }
      }

      wsRef.current.onerror = (error) => {
        setConnectionStatus("error")
        if (shouldConnect) {
          console.warn("WebSocket connection error:", error)
          onError?.(error)
        }
      }
    } catch (error) {
      setConnectionStatus("error")
      if (shouldConnect) {
        console.error("WebSocket connection error:", error)
      }
    }
  }

  const disconnect = () => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current)
    }
    wsRef.current?.close()
    setIsConnected(false)
    setConnectionStatus("disconnected")
  }

  const sendMessage = (message: any) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message))
    } else if (shouldConnect) {
      console.warn("WebSocket is not connected. Message not sent:", message)
    }
  }

  useEffect(() => {
    if (shouldConnect) {
      connect()
    }
    return () => {
      disconnect()
    }
  }, [websocketUrl, shouldConnect])

  return {
    isConnected,
    connectionStatus,
    sendMessage,
    connect,
    disconnect,
  }
}
