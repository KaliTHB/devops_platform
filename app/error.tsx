"use client"

import { useEffect } from "react"
import { logger } from "@/lib/logger"
import { clientErrorHandler } from "@/lib/client-error-handler"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { AlertTriangle, RefreshCw, ArrowLeft, Bug } from "lucide-react"
import { useRouter } from "next/navigation"

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const router = useRouter()

  useEffect(() => {
    // Log the page-level error
    logger.error("Page-level error occurred", error, {
      digest: error.digest,
      pageError: true,
      timestamp: new Date().toISOString(),
      url: typeof window !== "undefined" ? window.location.href : "unknown",
    })

    // Report to client error handler
    if (clientErrorHandler) {
      clientErrorHandler.reportError(error, {
        type: "page_error",
        digest: error.digest,
        url: typeof window !== "undefined" ? window.location.href : "unknown",
      })
    }
  }, [error])

  const handleGoBack = () => {
    router.back()
  }

  const handleGoHome = () => {
    router.push("/")
  }

  const handleCopyError = async () => {
    if (typeof window === "undefined" || typeof navigator === "undefined") return

    const errorDetails = {
      message: error.message,
      stack: error.stack,
      digest: error.digest,
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      url: window.location.href,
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

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <Card className="w-full max-w-lg border-red-200 bg-red-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-red-800">
            <AlertTriangle className="h-5 w-5" />
            Something went wrong
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-red-700">
            An error occurred while loading this page. This has been automatically reported to our team.
          </p>

          {error.digest && (
            <p className="text-xs text-red-600 font-mono bg-red-100 p-2 rounded">Error ID: {error.digest}</p>
          )}

          {process.env.NODE_ENV === "development" && (
            <details className="bg-red-100 p-3 rounded border">
              <summary className="cursor-pointer font-medium text-red-800 mb-2">Error Details (Development)</summary>
              <div className="text-sm text-red-700 font-mono whitespace-pre-wrap">
                {error.message}
                {error.stack && <div className="mt-2 text-xs">{error.stack}</div>}
              </div>
            </details>
          )}

          <div className="flex gap-2 flex-wrap">
            <Button onClick={reset} size="sm" variant="outline">
              <RefreshCw className="h-4 w-4 mr-2" />
              Try Again
            </Button>
            <Button onClick={handleGoBack} size="sm" variant="outline">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Go Back
            </Button>
            <Button onClick={handleGoHome} size="sm" variant="outline">
              Go Home
            </Button>
          </div>

          {process.env.NODE_ENV === "development" && (
            <div className="flex gap-2">
              <Button
                onClick={() => console.error("Page error details:", error)}
                size="sm"
                variant="outline"
                className="flex-1"
              >
                <Bug className="h-4 w-4 mr-2" />
                Log Details
              </Button>
              <Button onClick={handleCopyError} size="sm" variant="outline" className="flex-1 bg-transparent">
                Copy Error
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
