"use client"

import type React from "react"
import { ErrorBoundary } from "./error-boundary"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { AlertTriangle, RefreshCw } from "lucide-react"

interface FormErrorBoundaryProps {
  children: React.ReactNode
  formName?: string
  onRetry?: () => void
}

export function FormErrorBoundary({ children, formName, onRetry }: FormErrorBoundaryProps) {
  const fallbackUI = (
    <Card className="border-orange-200 bg-orange-50">
      <CardContent className="pt-6">
        <div className="text-center space-y-4">
          <AlertTriangle className="h-12 w-12 text-orange-500 mx-auto" />
          <div>
            <h3 className="text-lg font-medium text-orange-800">Form Error</h3>
            <p className="text-orange-700 mt-1">
              {formName ? `The ${formName} form encountered an error` : "The form encountered an error"}
            </p>
          </div>
          <div className="flex justify-center gap-2">
            <Button onClick={onRetry || (() => window.location.reload())} size="sm" variant="outline">
              <RefreshCw className="h-4 w-4 mr-2" />
              Reset Form
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )

  return (
    <ErrorBoundary
      fallback={fallbackUI}
      context={formName ? `${formName} Form` : "Form Component"}
      showDetails={process.env.NODE_ENV === "development"}
    >
      {children}
    </ErrorBoundary>
  )
}
