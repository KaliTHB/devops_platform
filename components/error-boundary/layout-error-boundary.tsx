"use client"

import type React from "react"
import { ErrorBoundary } from "./error-boundary"
import { Button } from "@/components/ui/button"
import { AlertTriangle, Home, RefreshCw } from "lucide-react"

interface LayoutErrorBoundaryProps {
  children: React.ReactNode
  layoutName?: string
}

export function LayoutErrorBoundary({ children, layoutName }: LayoutErrorBoundaryProps) {
  const handleGoHome = () => {
    if (typeof window !== "undefined") {
      window.location.href = "/"
    }
  }

  const handleReload = () => {
    if (typeof window !== "undefined") {
      window.location.reload()
    }
  }

  const fallbackUI = (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-6 text-center space-y-4">
        <AlertTriangle className="h-16 w-16 text-red-500 mx-auto" />
        <div>
          <h1 className="text-xl font-bold text-gray-900">Layout Error</h1>
          <p className="text-gray-600 mt-2">
            {layoutName ? `The ${layoutName} layout encountered an error` : "The page layout encountered an error"}
          </p>
        </div>
        <div className="flex justify-center gap-2">
          <Button onClick={handleGoHome} size="sm">
            <Home className="h-4 w-4 mr-2" />
            Go Home
          </Button>
          <Button onClick={handleReload} size="sm" variant="outline">
            <RefreshCw className="h-4 w-4 mr-2" />
            Reload Page
          </Button>
        </div>
      </div>
    </div>
  )

  return (
    <ErrorBoundary
      fallback={fallbackUI}
      context={layoutName ? `${layoutName} Layout` : "Layout Component"}
      showDetails={process.env.NODE_ENV === "development"}
    >
      {children}
    </ErrorBoundary>
  )
}
