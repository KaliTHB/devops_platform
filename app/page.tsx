"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/components/providers/auth-provider"

export default function HomePage() {
  const { user, isLoading } = useAuth()
  const router = useRouter()
  const [checkingSetup, setCheckingSetup] = useState(true)
  const [setupError, setSetupError] = useState<string | null>(null)

  useEffect(() => {
    const checkSetupStatus = async () => {
      try {
        const response = await fetch("/api/setup/status", {
          method: "GET",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
        })

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`)
        }

        const contentType = response.headers.get("content-type")
        if (!contentType || !contentType.includes("application/json")) {
          throw new Error("Server returned non-JSON response")
        }

        const result = await response.json()

        if (!result.success || !result.setupCompleted) {
          router.push("/setup")
          return
        }

        setCheckingSetup(false)

        if (!isLoading) {
          if (user) {
            router.push("/dashboard")
          } else {
            router.push("/login")
          }
        }
      } catch (error) {
        console.error("Setup check failed:", error)
        setSetupError(error instanceof Error ? error.message : "Unknown error")
        setTimeout(() => {
          router.push("/setup")
        }, 2000)
      }
    }

    checkSetupStatus()
  }, [user, isLoading, router])

  if (setupError) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="text-lg text-red-600 mb-2">Setup Check Failed</div>
          <div className="text-sm text-gray-600 mb-4">{setupError}</div>
          <div className="text-sm">Redirecting to setup...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="text-center">
        <div className="text-2xl font-semibold text-gray-800 mb-4">DevOps Platform</div>
        <div className="text-lg">Loading...</div>
      </div>
    </div>
  )
}
