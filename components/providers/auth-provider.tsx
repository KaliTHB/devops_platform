"use client"

import type React from "react"
import { createContext, useContext, useEffect, useState } from "react"
import { useRouter } from "next/navigation"

interface User {
  id: string
  email: string
  name: string
  role: string
}

interface AuthContextType {
  user: User | null
  isLoading: boolean
  signIn: (email: string, password: string, authType?: string) => Promise<User | null>
  signOut: () => void
  hasRole: (role: string) => boolean
  isAdmin: () => boolean
  isAuthenticated: () => boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

interface AuthProviderProps {
  children: React.ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isHydrated, setIsHydrated] = useState(false)
  const router = useRouter()

  useEffect(() => {
    setIsHydrated(true)
  }, [])

  useEffect(() => {
    if (!isHydrated) return

    const fetchSession = async () => {
      try {
        setIsLoading(true)
        console.log("[v0] [AUTH_PROVIDER] Fetching session...")

        const response = await fetch("/api/auth/session", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        })

        console.log("[v0] [AUTH_PROVIDER] Session response:", response.status, response.statusText)

        if (response.ok) {
          const sessionData = await response.json()
          console.log("[v0] [AUTH_PROVIDER] Session data:", sessionData)

          if (sessionData.isLoggedIn) {
            const userData = {
              id: sessionData.userId,
              email: sessionData.email,
              name: sessionData.name,
              role: sessionData.role,
            }
            console.log("[v0] [AUTH_PROVIDER] Setting user from session:", userData)
            setUser(userData)
          } else {
            console.log("[v0] [AUTH_PROVIDER] No active session")
            setUser(null)
          }
        } else {
          console.log("[v0] [AUTH_PROVIDER] Session fetch failed:", response.status)
          setUser(null)
        }
      } catch (error) {
        console.error("[v0] [AUTH_PROVIDER] Session fetch error:", error)
        setUser(null)
      } finally {
        setIsLoading(false)
      }
    }

    fetchSession()
  }, [isHydrated])

  const signIn = async (email: string, password: string, authType = "DEFAULT") => {
    try {
      console.log("[v0] [AUTH_PROVIDER] Attempting login:", { email, authType, password: password ? "***" : "empty" })
      setIsLoading(true)

      const requestBody = {
        email,
        password,
        authType, // Pass auth type to API
      }

      console.log("[v0] [AUTH_PROVIDER] Request body:", { ...requestBody, password: "***" })

      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(requestBody),
      })

      console.log("[v0] [AUTH_PROVIDER] Response status:", response.status, response.statusText)

      const contentType = response.headers.get("content-type")
      if (!contentType || !contentType.includes("application/json")) {
        console.error("[v0] [AUTH_PROVIDER] Server returned non-JSON response:", {
          status: response.status,
          statusText: response.statusText,
          contentType,
        })
        return null
      }

      const data = await response.json()
      console.log("[v0] [AUTH_PROVIDER] Response data:", data)

      if (!response.ok) {
        console.error("[v0] [AUTH_PROVIDER] Sign in error:", data.error || "Login failed")
        return null
      }

      if (data.success && data.user) {
        const authenticatedUser = {
          id: data.user.id.toString(), // Ensure ID is string
          email: data.user.email,
          name: data.user.name,
          role: data.user.role,
        }
        console.log("[v0] [AUTH_PROVIDER] Setting authenticated user:", authenticatedUser)
        setUser(authenticatedUser)
        return authenticatedUser
      }
      return null
    } catch (error) {
      console.error("[v0] [AUTH_PROVIDER] Sign in error:", error)
      return null
    } finally {
      setIsLoading(false)
    }
  }

  const signOut = async () => {
    try {
      console.log("[v0] [AUTH_PROVIDER] Signing out...")
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      })
      setUser(null)
      console.log("[v0] [AUTH_PROVIDER] Signed out, redirecting to login")
      router.push("/login")
    } catch (error) {
      console.error("[v0] [AUTH_PROVIDER] Sign out error:", error)
    }
  }

  const hasRole = (role: string) => {
    return user?.role === role
  }

  const isAdmin = () => {
    return hasRole("ADMIN")
  }

  const isAuthenticated = () => {
    return user !== null
  }

  if (!isHydrated) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        signIn,
        signOut,
        hasRole,
        isAdmin,
        isAuthenticated,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
