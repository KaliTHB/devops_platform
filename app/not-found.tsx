"use client"

import { useEffect } from "react"
import { logger } from "@/lib/logger"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { FileQuestion, Home, ArrowLeft, Search } from "lucide-react"
import { useRouter } from "next/navigation"
import Link from "next/link"

export default function NotFound() {
  const router = useRouter()

  useEffect(() => {
    if (typeof window !== "undefined" && typeof navigator !== "undefined") {
      logger.warn("Page not found", {
        url: window.location.href,
        userAgent: navigator.userAgent,
        timestamp: new Date().toISOString(),
        notFound: true,
      })
    }
  }, [])

  const handleGoBack = () => {
    router.back()
  }

  const handleGoHome = () => {
    router.push("/")
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-gray-800">
            <FileQuestion className="h-5 w-5" />
            Page Not Found
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-gray-700">The page you're looking for doesn't exist or has been moved.</p>

          <div className="bg-gray-100 p-3 rounded border">
            <p className="text-sm text-gray-600">
              <strong>URL:</strong> {typeof window !== "undefined" ? window.location.pathname : ""}
            </p>
          </div>

          <div className="space-y-3">
            <p className="text-sm text-gray-600">Here are some helpful links:</p>
            <div className="grid grid-cols-2 gap-2">
              <Link href="/dashboard">
                <Button variant="outline" size="sm" className="w-full bg-transparent">
                  Dashboard
                </Button>
              </Link>
              <Link href="/agents">
                <Button variant="outline" size="sm" className="w-full bg-transparent">
                  Agents
                </Button>
              </Link>
              <Link href="/jobs">
                <Button variant="outline" size="sm" className="w-full bg-transparent">
                  Jobs
                </Button>
              </Link>
              <Link href="/clients">
                <Button variant="outline" size="sm" className="w-full bg-transparent">
                  Clients
                </Button>
              </Link>
            </div>
          </div>

          <div className="flex gap-2 flex-wrap">
            <Button onClick={handleGoBack} size="sm" variant="outline">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Go Back
            </Button>
            <Button onClick={handleGoHome} size="sm" variant="outline">
              <Home className="h-4 w-4 mr-2" />
              Home
            </Button>
            <Link href="/search">
              <Button size="sm" variant="outline">
                <Search className="h-4 w-4 mr-2" />
                Search
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
