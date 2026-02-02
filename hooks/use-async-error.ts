"use client"

import { useCallback } from "react"
import { useErrorHandler } from "@/lib/client-error-handler"

export function useAsyncError() {
  const { reportError } = useErrorHandler()

  const throwError = useCallback(
    (error: Error) => {
      reportError(error, { asyncError: true })
      throw error
    },
    [reportError],
  )

  const handleAsyncError = useCallback(
    async (asyncFn: () => Promise<any>, context?: Record<string, any>): Promise<any | null> => {
      try {
        return await asyncFn()
      } catch (error) {
        reportError(error as Error, { ...context, asyncError: true })
        return null
      }
    },
    [reportError],
  )

  return { throwError, handleAsyncError }
}
