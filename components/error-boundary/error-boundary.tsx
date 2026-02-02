"use client"

import { Component, type ErrorInfo, type ReactNode } from "react"
import { logger } from "@/lib/logger"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { AlertTriangle, RefreshCw, Home, Bug } from "lucide-react"

interface Props {
  children: ReactNode
  fallback?: ReactNode
  showDetails?: boolean
  context?: string
}

interface State {
  hasError: boolean
  error: Error | null
  errorInfo: ErrorInfo | null
  errorId: string | null
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, error: null, errorInfo: null, errorId: null }
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return {
      hasError: true,
      error,
      errorInfo: null,
      errorId:
        typeof window !== "undefined" && typeof crypto !== "undefined" ? crypto.randomUUID() : Date.now().toString(),
    }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.setState({ errorInfo })

    logger.error("React Error Boundary caught error", error, {
      context: this.props.context || "Unknown component",
      componentStack: errorInfo.componentStack,
      errorBoundary: true,
      errorId: this.state.errorId,
      timestamp: new Date().toISOString(),
    })
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null, errorInfo: null, errorId: null })
  }

  handleReload = () => {
    if (typeof window !== "undefined") {
      window.location.reload()
    }
  }

  handleCopyError = async () => {
    if (this.state.error && this.state.errorId && typeof window !== "undefined" && typeof navigator !== "undefined") {
      const errorDetails = {
        errorId: this.state.errorId,
        message: this.state.error.message,
        stack: this.state.error.stack,
        context: this.props.context,
        timestamp: new Date().toISOString(),
      }

      try {
        if (navigator.clipboard) {
          await navigator.clipboard.writeText(JSON.stringify(errorDetails, null, 2))
          console.log("Error details copied to clipboard")
        }
      } catch (err) {
        console.error("Failed to copy error details:", err)
      }
    }
  }

  render() {
    if (this.state.hasError) {
      // Use custom fallback if provided
      if (this.props.fallback) {
        return this.props.fallback
      }

      // Default error UI
      return (
        <Card className="border-red-200 bg-red-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-800">
              <AlertTriangle className="h-5 w-5" />
              Something went wrong
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-red-700">
              {this.props.context ? `Error in ${this.props.context}` : "An unexpected error occurred"}
            </p>

            {this.state.errorId && <p className="text-xs text-red-600 font-mono">Error ID: {this.state.errorId}</p>}

            {this.props.showDetails && this.state.error && (
              <details className="bg-red-100 p-3 rounded border">
                <summary className="cursor-pointer font-medium text-red-800 mb-2">Error Details</summary>
                <div className="text-sm text-red-700 font-mono whitespace-pre-wrap">
                  {this.state.error.message}
                  {this.state.error.stack && <div className="mt-2 text-xs">{this.state.error.stack}</div>}
                </div>
              </details>
            )}

            <div className="flex gap-2 flex-wrap">
              <Button onClick={this.handleRetry} size="sm" variant="outline">
                <RefreshCw className="h-4 w-4 mr-2" />
                Try Again
              </Button>
              <Button onClick={this.handleReload} size="sm" variant="outline">
                <Home className="h-4 w-4 mr-2" />
                Reload Page
              </Button>
              {process.env.NODE_ENV === "development" && (
                <>
                  <Button
                    onClick={() => console.error("Error details:", this.state.error, this.state.errorInfo)}
                    size="sm"
                    variant="outline"
                  >
                    <Bug className="h-4 w-4 mr-2" />
                    Log Details
                  </Button>
                  <Button onClick={this.handleCopyError} size="sm" variant="outline">
                    Copy Error
                  </Button>
                </>
              )}
            </div>
          </CardContent>
        </Card>
      )
    }

    return this.props.children
  }
}
