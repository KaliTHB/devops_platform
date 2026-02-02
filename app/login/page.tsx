"use client"

import type React from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Building2, Shield, Zap, User, Users } from "lucide-react"
import { useAuth } from "@/components/providers/auth-provider"

export default function LoginPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { signIn, user, isLoading } = useAuth()
  const [isSigningIn, setIsSigningIn] = useState(false)
  const [isSigningInAD, setIsSigningInAD] = useState(false)
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")

  console.log("[v0] Login page rendered:", {
    hasUser: !!user,
    isLoading,
    pathname: window.location.pathname,
    searchParams: searchParams.toString(),
  })

  useEffect(() => {
    console.log("[v0] Login page useEffect triggered:", {
      hasUser: !!user,
      isLoading,
      userDetails: user ? { id: user.id, email: user.email } : null,
    })

    if (user && !isLoading) {
      const redirectTo = searchParams.get("redirect") || "/dashboard"
      console.log("[v0] User is logged in, redirecting to:", redirectTo)
      router.replace(redirectTo)
    }
  }, [user, isLoading, router, searchParams])

  if (isLoading) {
    console.log("[v0] Login page showing loading state")
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (user) {
    console.log("[v0] Login page showing loading state (user exists)")
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault()
    console.log("[v0] Default sign in started:", {
      username,
      hasPassword: !!password,
      passwordLength: password.length,
    })

    setIsSigningIn(true)
    setError("")

    try {
      console.log("[v0] Calling signIn function with DEFAULT auth type")
      const authenticatedUser = await signIn(username, password, "DEFAULT")

      console.log("[v0] SignIn function returned:", {
        success: !!authenticatedUser,
        userDetails: authenticatedUser ? { id: authenticatedUser.id, email: authenticatedUser.email } : null,
      })

      if (authenticatedUser) {
        const redirectTo = searchParams.get("redirect") || "/dashboard"
        console.log("[v0] Authentication successful, redirecting to:", redirectTo)
        router.replace(redirectTo)
      } else {
        console.log("[v0] Authentication failed - no user returned")
        setError("Invalid credentials. Please check your login details.")
      }
    } catch (error) {
      console.error("[v0] Sign in error:", error)
      setError("Sign in failed. Please try again.")
    } finally {
      setIsSigningIn(false)
      console.log("[v0] Sign in process completed")
    }
  }

  const handleMicrosoftADLogin = async () => {
    console.log("[v0] Microsoft AD OAuth redirect starting")

    setIsSigningInAD(true)
    setError("")

    try {
      const response = await fetch("/api/auth/microsoft/oauth-url")
      const data = await response.json()

      if (!response.ok) {
        console.error("[v0] Failed to get Microsoft OAuth URL:", data.error)
        setError(data.error || "Microsoft AD authentication is not properly configured")
        return
      }

      console.log("[v0] Redirecting to Microsoft OAuth:", data.url)
      window.location.href = data.url
    } catch (error) {
      console.error("[v0] Microsoft AD redirect error:", error)
      setError("Failed to redirect to Microsoft authentication")
      setIsSigningInAD(false)
    }
  }

  console.log("[v0] Rendering login form")

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <div className="flex justify-center mb-4">
            <div className="bg-blue-600 p-3 rounded-full">
              <Building2 className="h-8 w-8 text-white" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-gray-900">DevOps Platform</h1>
          <p className="text-gray-600 mt-2">Streamline your infrastructure management</p>
        </div>

        <Card>
          <CardHeader className="text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <User className="h-5 w-5 text-blue-600" />
              <CardTitle>User Login</CardTitle>
            </div>
            <CardDescription>Sign in with your email and password</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="mb-6">
              <Button
                type="button"
                variant="outline"
                onClick={handleMicrosoftADLogin}
                disabled={isSigningInAD || isSigningIn}
                className="w-full bg-[#0078d4] hover:bg-[#106ebe] text-white border-[#0078d4] hover:border-[#106ebe]"
                size="lg"
              >
                {isSigningInAD ? (
                  <div className="flex items-center gap-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Signing in with Microsoft...
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4" />
                    Login with Microsoft AD
                  </div>
                )}
              </Button>

              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-white px-2 text-muted-foreground">Or continue with</span>
                </div>
              </div>
            </div>

            <form onSubmit={handleSignIn} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="username" className="flex items-center gap-2">
                  <User className="h-4 w-4" />
                  Username
                </Label>
                <Input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="flex items-center gap-2">
                  <Shield className="h-4 w-4" />
                  Password
                </Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                />
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm">{error}</div>
              )}

              <Button type="submit" disabled={isSigningIn} className="w-full" size="lg">
                {isSigningIn ? (
                  <div className="flex items-center gap-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Signing in...
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4" />
                    Sign In
                  </div>
                )}
              </Button>
            </form>

            <div className="grid grid-cols-3 gap-4 pt-6 border-t mt-6">
              <div className="text-center">
                <Shield className="h-6 w-6 text-blue-600 mx-auto mb-2" />
                <p className="text-sm text-gray-600">Secure Access</p>
              </div>
              <div className="text-center">
                <Zap className="h-6 w-6 text-blue-600 mx-auto mb-2" />
                <p className="text-sm text-gray-600">Real-time Monitoring</p>
              </div>
              <div className="text-center">
                <Users className="h-6 w-6 text-blue-600 mx-auto mb-2" />
                <p className="text-sm text-gray-600">Multi-User Support</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
