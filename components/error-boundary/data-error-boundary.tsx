"use client"

import type React from "react"
import { ErrorBoundary } from "./error-boundary"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Database, RefreshCw } from "lucide-react"

interface DataErrorBoundaryProps {
  children: React.ReactNode
  dataType?: string
  onRetry?: () => void
}

export function DataErrorBoundary({ children, dataType, onRetry }: DataErrorBoundaryProps) {
  const fallbackUI = (
    <Card className="border-blue-200 bg-blue-50">
      <CardContent className="pt-6">
        <div className="text-center space-y-4">
          <Database className="h-12 w-12 text-blue-500 mx-auto" />
          <div>
            <h3 className="text-lg font-medium text-blue-800">Data Loading Error</h3>
            <p className="text-blue-700 mt-1">{dataType ? `Failed to load ${dataType} data` : "Failed to load data"}</p>
          </div>
          <div className="flex justify-center gap-2">
            <Button onClick={onRetry || (() => window.location.reload())} size="sm" variant="outline">
              <RefreshCw className="h-4 w-4 mr-2" />
              Retry Loading
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )

  return (
    <ErrorBoundary
      fallback={fallbackUI}
      context={dataType ? `${dataType} Data Component` : "Data Component"}
      showDetails={process.env.NODE_ENV === "development"}
    >
      {children}
    </ErrorBoundary>
  )
}
