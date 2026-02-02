"use client"

import type React from "react"
import { useEffect } from "react"
import { LayoutErrorBoundary } from "./layout-error-boundary"
import { useErrorHandler } from "@/lib/client-error-handler"
import { useAuth } from "@/components/providers/auth-provider"

interface GlobalErrorBoundaryProps {
  children: React.ReactNode
}

export function GlobalErrorBoundary({ children }: GlobalErrorBoundaryProps) {
  const { reportError, setUserId } = useErrorHandler()
  const { user } = useAuth()

  useEffect(() => {
    if (user?.id) {
      setUserId(user.id.toString())
    }
  }, [user?.id, setUserId])

  return <LayoutErrorBoundary layoutName="Application">{children}</LayoutErrorBoundary>
}
