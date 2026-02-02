"use client"

import type React from "react"
import { useAuth } from "@/components/providers/auth-provider"
import { useRouter } from "next/navigation"
import { useEffect } from "react"
import { Loader2 } from "lucide-react"

interface SessionGuardProps {
  children: React.ReactNode
  requiredRole?: "ADMIN" | "USER"
  fallbackUrl?: string
}

export function SessionGuard({ children, requiredRole, fallbackUrl = "/dashboard" }: SessionGuardProps) {
  const { user, isLoading, hasRole } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (isLoading) return // Still loading

    if (!user) {
      router.push("/login")
      return
    }

    if (requiredRole && !hasRole(requiredRole)) {
      router.push(fallbackUrl)
      return
    }
  }, [user, isLoading, requiredRole, fallbackUrl, router, hasRole])

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  if (requiredRole && !hasRole(requiredRole)) {
    return null
  }

  return <>{children}</>
}
