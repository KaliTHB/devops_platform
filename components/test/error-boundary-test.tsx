"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { ErrorBoundary } from "@/components/error-boundary/error-boundary"
import { FormErrorBoundary } from "@/components/error-boundary/form-error-boundary"
import { DataErrorBoundary } from "@/components/error-boundary/data-error-boundary"
import { Bug, AlertTriangle } from "lucide-react"

function ErrorTrigger({ errorType }: { errorType: string }) {
  const [shouldError, setShouldError] = useState(false)

  if (shouldError) {
    throw new Error(`Test ${errorType} error triggered`)
  }

  return (
    <div className="p-4 border rounded">
      <p className="mb-2">This component will throw an error when triggered.</p>
      <Button onClick={() => setShouldError(true)} variant="destructive" size="sm">
        <Bug className="h-4 w-4 mr-2" />
        Trigger {errorType} Error
      </Button>
    </div>
  )
}

function AsyncErrorTrigger() {
  const [loading, setLoading] = useState(false)

  const triggerAsyncError = async () => {
    setLoading(true)
    try {
      // Simulate async operation that fails
      await new Promise((_, reject) => setTimeout(() => reject(new Error("Async operation failed")), 1000))
    } catch (error) {
      setLoading(false)
      throw error
    }
  }

  return (
    <div className="p-4 border rounded">
      <p className="mb-2">This will trigger an async error.</p>
      <Button onClick={triggerAsyncError} variant="destructive" size="sm" disabled={loading}>
        <Bug className="h-4 w-4 mr-2" />
        {loading ? "Loading..." : "Trigger Async Error"}
      </Button>
    </div>
  )
}

export function ErrorBoundaryTest() {
  const [resetKey, setResetKey] = useState(0)

  const resetBoundaries = () => {
    setResetKey((prev) => prev + 1)
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5" />
            Error Boundary Testing
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Alert className="mb-4">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Use these components to test error boundaries. Each error boundary should catch and display appropriate
              fallback UI when errors occur.
            </AlertDescription>
          </Alert>

          <Button onClick={resetBoundaries} className="mb-4">
            Reset All Boundaries
          </Button>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Generic Error Boundary Test */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Generic Error Boundary</CardTitle>
          </CardHeader>
          <CardContent>
            <ErrorBoundary key={`generic-${resetKey}`} context="Generic Test Component">
              <ErrorTrigger errorType="Generic" />
            </ErrorBoundary>
          </CardContent>
        </Card>

        {/* Form Error Boundary Test */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Form Error Boundary</CardTitle>
          </CardHeader>
          <CardContent>
            <FormErrorBoundary formName="Test Form" key={`form-${resetKey}`}>
              <ErrorTrigger errorType="Form" />
            </FormErrorBoundary>
          </CardContent>
        </Card>

        {/* Data Error Boundary Test */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Data Error Boundary</CardTitle>
          </CardHeader>
          <CardContent>
            <DataErrorBoundary dataType="test data" key={`data-${resetKey}`}>
              <ErrorTrigger errorType="Data" />
            </DataErrorBoundary>
          </CardContent>
        </Card>

        {/* Async Error Test */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Async Error Boundary</CardTitle>
          </CardHeader>
          <CardContent>
            <ErrorBoundary key={`async-${resetKey}`} context="Async Test Component">
              <AsyncErrorTrigger />
            </ErrorBoundary>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
