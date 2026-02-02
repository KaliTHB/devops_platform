"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import {
  CheckCircle,
  AlertCircle,
  Loader2,
  Database,
  Settings,
  Copy,
  Eye,
  EyeOff,
  Terminal,
  Shield,
} from "lucide-react"

interface SetupStep {
  id: string
  title: string
  description: string
  completed: boolean
  error?: string
}

interface EnvironmentCheck {
  name: string
  value: string | null
  present: boolean
  required: boolean
  description: string
}

export default function SetupPage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [setupComplete, setSetupComplete] = useState(false)
  const [generatedPassword, setGeneratedPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [passwordCopied, setPasswordCopied] = useState(false)
  const [isClient, setIsClient] = useState(false)
  const [bootstrapOutput, setBootstrapOutput] = useState("")
  const [showBootstrapLogs, setShowBootstrapLogs] = useState(false)

  const [steps, setSteps] = useState<SetupStep[]>([
    {
      id: "env-check",
      title: "Environment Variables",
      description: "Checking required environment variables",
      completed: false,
    },
    {
      id: "bootstrap",
      title: "Database Bootstrap",
      description: "Running bootstrap script to initialize database",
      completed: false,
    },
    {
      id: "admin-setup",
      title: "Admin Account",
      description: "Create encrypted admin account (admin@devops.com)",
      completed: false,
    },
  ])

  const [logs, setLogs] = useState<string[]>([])

  // Environment variables to check
  const requiredEnvVars = [
    { name: "POSTGRES_HOST", description: "PostgreSQL server hostname" },
    { name: "POSTGRES_USER", description: "PostgreSQL username" },
    { name: "POSTGRES_PASSWORD", description: "PostgreSQL password" },
    { name: "POSTGRES_DATABASE", description: "PostgreSQL database name" },
  ]

  useEffect(() => {
    console.log("[v0] Setup page mounted, initializing client state")
    setIsClient(true)

    const checkSetupStatus = async () => {
      try {
        console.log("[v0] Checking setup status via API call")
        const response = await fetch("/api/setup/status")
        console.log("[v0] Setup status API response:", response.status, response.statusText)

        const result = await response.json()
        console.log("[v0] Setup status result:", result)

        if (result.isSetupComplete) {
          console.log("[v0] Setup is complete, redirecting to login page")
          router.push("/login")
          return
        } else {
          console.log("[v0] Setup is not complete, staying on setup page")
        }
      } catch (error) {
        console.error("[v0] Failed to check setup status:", error)
        console.error("[v0] Error details:", {
          message: error instanceof Error ? error.message : "Unknown error",
          stack: error instanceof Error ? error.stack : "No stack trace",
        })
      }
    }

    checkSetupStatus()
  }, [router])

  const addLog = (message: string) => {
    const logMessage = `${new Date().toLocaleTimeString()}: ${message}`
    console.log("[v0] Setup Log:", logMessage)
    setLogs((prev) => [...(prev || []), logMessage])
  }

  const updateStepStatus = (stepId: string, completed: boolean, error?: string) => {
    console.log("[v0] Updating step status:", { stepId, completed, error })
    setSteps((prev) => (prev || []).map((step) => (step.id === stepId ? { ...step, completed, error } : step)))
  }

  const generatePassword = () => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*"
    let password = ""
    for (let i = 0; i < 16; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    console.log("[v0] Generated secure password with length:", password.length)
    return password
  }

  const checkEnvironmentVariables = async () => {
    console.log("[v0] Starting environment variables check")
    addLog(" Checking required environment variables...")

    try {
      const response = await fetch("/api/setup/env-check")
      console.log("[v0] Environment check API response:", response.status, response.statusText)

      const result = await response.json()
      console.log("[v0] Environment check result:", result)

      if (result.success && result.canProceed) {
        console.log("[v0] Environment check passed successfully")
        addLog(" All required environment variables are present")
        updateStepStatus("env-check", true)
        return true
      } else {
        const missingVars = result.missingRequired?.join(", ") || "Unknown variables"
        console.error("[v0] Environment check failed - missing variables:", missingVars)
        addLog(` Missing required environment variables: ${missingVars}`)
        updateStepStatus("env-check", false, `Missing: ${missingVars}`)
        return false
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Unknown error"
      console.error("[v0] Environment check API call failed:", error)
      addLog(` Environment check failed: ${errorMsg}`)
      updateStepStatus("env-check", false, errorMsg)
      return false
    }
  }

  const runBootstrapScript = async (adminPassword: string) => {
    console.log("[v0] Starting bootstrap script execution")
    addLog(" Starting database bootstrap script...")
    setShowBootstrapLogs(true)

    try {
      console.log("[v0] Calling bootstrap API with admin password")
      const response = await fetch("/api/setup/bootstrap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminPassword }),
      })

      console.log("[v0] Bootstrap API response:", response.status, response.statusText)
      const result = await response.json()
      console.log("[v0] Bootstrap result:", result)

      if (result.success) {
        console.log("[v0] Bootstrap script completed successfully")
        addLog(" Bootstrap script completed successfully")

        if (result.adminCreated) {
          console.log("[v0] Admin user created successfully")
          addLog(" Admin user created with encrypted password")
        } else {
          console.warn("[v0] Admin user creation had issues")
          addLog(" Admin user creation had issues - check logs")
        }

        setBootstrapOutput(result.output || "")
        updateStepStatus("bootstrap", true)
        updateStepStatus("admin-setup", result.adminCreated || false)

        if (result.adminCreated) {
          console.log("[v0] Setup completed successfully - ready for manual login")
          addLog(" Setup flag set in database - system ready for use")
          addLog("🔑 Click 'Go to Login' button to proceed to login page")
        }

        return result.adminCreated || false
      } else {
        console.error("[v0] Bootstrap script failed:", result.message)
        console.error("[v0] Bootstrap error details:", result.error)
        addLog(` Bootstrap script failed: ${result.message}`)
        setBootstrapOutput(result.output || result.error || "Unknown error")
        updateStepStatus("bootstrap", false, result.message)
        return false
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Unknown error"
      console.error("[v0] Bootstrap execution failed:", error)
      console.error("[v0] Bootstrap error details:", {
        message: errorMsg,
        stack: error instanceof Error ? error.stack : "No stack trace",
      })
      addLog(` Bootstrap execution failed: ${errorMsg}`)
      updateStepStatus("bootstrap", false, errorMsg)
      return false
    }
  }

  const handleGoToLogin = async () => {
    console.log("[v0] Go to Login button clicked, verifying setup status")
    setIsLoading(true)

    try {
      const response = await fetch("/api/setup/status")
      const result = await response.json()

      console.log("[v0] Setup status verification result:", result)

      if (result.isSetupComplete) {
        console.log("[v0] Setup verified as complete, redirecting to login")
        addLog(" Setup status verified - redirecting to login page")
        router.push("/login")
      } else {
        console.warn("[v0] Setup status verification failed")
        addLog(" Setup verification failed - please complete setup first")
      }
    } catch (error) {
      console.error("[v0] Failed to verify setup status:", error)
      addLog(" Failed to verify setup status - please try again")
    } finally {
      setIsLoading(false)
    }
  }

  const runSetup = async () => {
    if (!isClient) {
      console.warn("[v0] Setup attempted before client initialization")
      return
    }

    console.log("[v0] Starting complete setup process")
    setIsLoading(true)
    setLogs([])

    // Generate secure password for admin account
    const password = generatePassword()
    setGeneratedPassword(password)
    addLog(` Generated secure admin password (${password.length} characters)`)

    // Step 1: Check environment variables
    console.log("[v0] Step 1: Environment variables check")
    const envCheck = await checkEnvironmentVariables()
    if (!envCheck) {
      console.error("[v0] Setup failed at environment check step")
      setIsLoading(false)
      return
    }

    // Step 2: Run bootstrap script with admin user creation
    console.log("[v0] Step 2: Bootstrap script execution")
    const bootstrapSuccess = await runBootstrapScript(password)
    if (!bootstrapSuccess) {
      console.error("[v0] Setup failed at bootstrap step")
      setIsLoading(false)
      return
    }

    console.log("[v0] Setup process completed successfully")
    addLog("🎉 Setup completed successfully!")
    addLog("🔒 Admin password is encrypted using PBKDF2 with salt")
    setIsLoading(false)
    setSetupComplete(true)
  }

  const copyPassword = async () => {
    try {
      if (typeof window !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(generatedPassword)
        console.log("[v0] Password copied to clipboard successfully")
        setPasswordCopied(true)
        setTimeout(() => setPasswordCopied(false), 2000)
      }
    } catch (error) {
      console.error("[v0] Failed to copy password:", error)
    }
  }

  const exportCredentials = () => {
    console.log("[v0] Exporting credentials to JSON file")
    const credentialsData = {
      platform: "DevOps Platform",
      setupDate: new Date().toISOString(),
      adminCredentials: {
        username: "admin@devops.com",
        password: generatedPassword,
        userType: "DEFAULT",
        role: "ADMIN",
      },
      securityFeatures: [
        "Password encrypted with PBKDF2 + salt",
        "16-character secure password generated",
        "Change password after first login recommended",
      ],
      setupDetails: {
        databaseInitialized: true,
        adminAccountCreated: true,
        setupCompleted: new Date().toISOString(),
      },
    }

    const dataStr = JSON.stringify(credentialsData, null, 2)
    const dataBlob = new Blob([dataStr], { type: "application/json" })

    const url = URL.createObjectURL(dataBlob)
    const link = document.createElement("a")
    link.href = url
    link.download = `devops-platform-credentials-${new Date().toISOString().split("T")[0]}.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    console.log("[v0] Credentials exported successfully")
  }

  const safeSteps = steps || []
  const completedSteps = safeSteps.filter((step) => step.completed).length
  const progress = safeSteps.length > 0 ? (completedSteps / safeSteps.length) * 100 : 0

  if (setupComplete) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
            <CardTitle className="text-2xl text-green-700">Setup Complete!</CardTitle>
            <CardDescription>Your DevOps platform is ready to use</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-gray-50 p-4 rounded-lg space-y-3">
              <div className="flex items-center gap-2 mb-2">
                <Shield className="h-4 w-4 text-green-600" />
                <span className="text-sm font-medium text-green-700">Secure Admin Credentials</span>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Username:</label>
                <p className="font-mono text-sm bg-white p-2 rounded border">admin@devops.com</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Password:</label>
                <div className="flex items-center gap-2">
                  <p className="font-mono text-sm bg-white p-2 rounded border flex-1">
                    {showPassword ? generatedPassword : "•".repeat(16)}
                  </p>
                  <Button variant="outline" size="sm" onClick={() => setShowPassword(!showPassword)}>
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                  <Button variant="outline" size="sm" onClick={copyPassword}>
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
                {passwordCopied && <p className="text-sm text-green-600 mt-1">Password copied to clipboard!</p>}
              </div>
              <div className="bg-blue-50 p-3 rounded text-sm text-blue-800">
                <p className="font-medium">🔒 Security Features:</p>
                <ul className="mt-1 space-y-1 text-xs">
                  <li>• Password encrypted with PBKDF2 + salt</li>
                  <li>• 16-character secure password generated</li>
                  <li>• Change password after first login</li>
                </ul>
              </div>
            </div>
            <div className="text-center space-y-2">
              <p className="text-sm text-gray-600">
                Please save these credentials securely and change the password after first login.
              </p>
              <div className="flex gap-2">
                <Button onClick={exportCredentials} variant="outline" className="flex-1 bg-transparent">
                  <Database className="h-4 w-4 mr-2" />
                  Export Credentials
                </Button>
                <Button onClick={handleGoToLogin} disabled={isLoading} className="flex-1">
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    "Go to Login"
                  )}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="w-full max-w-6xl space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-gray-900">DevOps Platform Setup</h1>
          <p className="text-gray-600">Welcome! Let's get your platform configured using the bootstrap script.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Bootstrap Setup
              </CardTitle>
              <CardDescription>
                Initialize your DevOps platform using the bootstrap script with environment variables
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-blue-50 p-4 rounded-lg space-y-2">
                <h4 className="font-medium text-blue-900">Required Environment Variables:</h4>
                <ul className="text-sm text-blue-800 space-y-1">
                  {requiredEnvVars.map((envVar) => (
                    <li key={envVar.name}>
                      • {envVar.name}: {envVar.description}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-green-50 p-4 rounded-lg space-y-2">
                <h4 className="font-medium text-green-900">Setup Process:</h4>
                <ul className="text-sm text-green-800 space-y-1">
                  <li>• Validates environment variables</li>
                  <li>• Runs bootstrap/bootstrap.sh script</li>
                  <li>• Creates database tables and functions</li>
                  <li>• Generates secure encrypted admin credentials</li>
                </ul>
              </div>

              <Button onClick={runSetup} disabled={isLoading || !isClient} className="w-full" size="lg">
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Running Setup...
                  </>
                ) : !isClient ? (
                  "Loading..."
                ) : (
                  "Start Setup"
                )}
              </Button>
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Database className="h-5 w-5" />
                  Setup Progress
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Progress value={progress} className="w-full" />
                <p className="text-sm text-gray-600">
                  {completedSteps} of {steps.length} steps completed
                </p>
                {(safeSteps || []).map((step) => (
                  <div key={step.id} className="flex items-center gap-3 mt-4">
                    {step.completed ? (
                      <CheckCircle className="h-5 w-5 text-green-500" />
                    ) : step.error ? (
                      <AlertCircle className="h-5 w-5 text-red-500" />
                    ) : (
                      <div className="h-5 w-5 rounded-full border-2 border-gray-300" />
                    )}
                    <div className="flex-1">
                      <p className="font-medium">{step.title}</p>
                      <p className="text-sm text-gray-600">{step.description}</p>
                      {step.error && <p className="text-sm text-red-600">{step.error}</p>}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Setup Logs</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="bg-gray-900 text-green-400 p-4 rounded-lg font-mono text-sm max-h-64 overflow-y-auto">
                  {(logs || []).length > 0 ? (
                    (logs || []).map((log, index) => <div key={index}>{log}</div>)
                  ) : (
                    <div className="text-gray-500 italic">No logs yet. Click "Start Setup" to begin...</div>
                  )}
                </div>
              </CardContent>
            </Card>

            {showBootstrapLogs && bootstrapOutput && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Terminal className="h-5 w-5" />
                    Bootstrap Script Output
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-xs max-h-96 overflow-y-auto whitespace-pre-wrap">
                    {bootstrapOutput}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
