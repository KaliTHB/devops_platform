"use client"

import type React from "react"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ArrowLeft, Save, User, RefreshCw, Copy, Eye, EyeOff, Mail, Download, FileText } from "lucide-react"
import { useAuth } from "@/components/providers/auth-provider"
import { Checkbox } from "@/components/ui/checkbox"
import { Alert, AlertDescription } from "@/components/ui/alert"

export default function CreateUserPage() {
  const router = useRouter()
  const { user } = useAuth()
  const [isLoading, setIsLoading] = useState(false)
  const [clients, setClients] = useState<any[]>([])
  const [selectedClients, setSelectedClients] = useState<string[]>([])
  const [isAllClientsSelected, setIsAllClientsSelected] = useState(false)
  const [showPassword, setShowPassword] = useState(true)
  const [generatedPassword, setGeneratedPassword] = useState("")
  const [passwordCopied, setPasswordCopied] = useState(false)
  const [emailSending, setEmailSending] = useState(false)
  const [emailSent, setEmailSent] = useState(false)
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "USER",
    is_active: true,
  })

  const generatePassword = () => {
    const length = 16
    const charset = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*"
    let password = ""
    for (let i = 0; i < length; i++) {
      password += charset.charAt(Math.floor(Math.random() * charset.length))
    }
    setGeneratedPassword(password)
    setFormData({ ...formData, password, confirmPassword: password })
    setPasswordCopied(false)
  }

  const copyPassword = async () => {
    try {
      await navigator.clipboard.writeText(generatedPassword)
      setPasswordCopied(true)
      setTimeout(() => setPasswordCopied(false), 2000)
    } catch (err) {
      console.error("Failed to copy password:", err)
    }
  }

  const fetchClients = async () => {
    try {
      const response = await fetch("/api/clients")
      if (response.ok) {
        const data = await response.json()
        setClients(data.clients || [])
      }
    } catch (error) {
      console.error("Failed to fetch clients:", error)
    }
  }

  const sendCredentialsEmail = async () => {
    if (!formData.email || !formData.name || !generatedPassword) {
      alert("Please fill in all required fields first")
      return
    }

    setEmailSending(true)
    try {
      const clientsList = isAllClientsSelected
        ? "All Clients"
        : selectedClients.map((id) => clients.find((c) => c.uuid === id)?.name || id).join(", ") || "No client access"

      const emailContent = {
        to: formData.email,
        subject: "Your New Account Credentials - DevOps Platform",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background-color: #3B82F6; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
              <h1 style="margin: 0;">Welcome to DevOps Platform</h1>
            </div>
            
            <div style="background-color: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px;">
              <h2 style="color: #333; margin-top: 0;">Hello ${formData.name},</h2>
              
              <p style="color: #666; line-height: 1.6;">
                Your account has been created successfully. Here are your login credentials:
              </p>
              
              <div style="background-color: white; padding: 20px; border-radius: 6px; border-left: 4px solid #3B82F6; margin: 20px 0;">
                <table style="width: 100%; border-collapse: collapse;">
                  <tr>
                    <td style="padding: 8px 0; font-weight: bold; color: #333;">Email:</td>
                    <td style="padding: 8px 0; color: #666;">${formData.email}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; font-weight: bold; color: #333;">Password:</td>
                    <td style="padding: 8px 0; font-family: monospace; background-color: #f3f4f6; padding: 4px 8px; border-radius: 4px;">${generatedPassword}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; font-weight: bold; color: #333;">Role:</td>
                    <td style="padding: 8px 0; color: #666;">${formData.role}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; font-weight: bold; color: #333;">Client Access:</td>
                    <td style="padding: 8px 0; color: #666;">${clientsList}</td>
                  </tr>
                </table>
              </div>
              
              <div style="background-color: #FEF3C7; border: 1px solid #F59E0B; padding: 15px; border-radius: 6px; margin: 20px 0;">
                <p style="margin: 0; color: #92400E; font-weight: bold;">🔒 Security Notice:</p>
                <p style="margin: 5px 0 0 0; color: #92400E;">
                  Please change your password immediately after your first login for security purposes.
                </p>
              </div>
              
              <p style="color: #666; line-height: 1.6;">
                You can access the platform at: <a href="${window.location.origin}" style="color: #3B82F6;">${window.location.origin}</a>
              </p>
              
              <p style="color: #666; line-height: 1.6;">
                If you have any questions or need assistance, please contact your system administrator.
              </p>
            </div>
            
            <div style="text-align: center; padding: 20px; color: #666; font-size: 12px;">
              <p>This is an automated message from the DevOps Platform.</p>
            </div>
          </div>
        `,
        text: `
Welcome to DevOps Platform

Hello ${formData.name},

Your account has been created successfully. Here are your login credentials:

Email: ${formData.email}
Password: ${generatedPassword}
Role: ${formData.role}
Client Access: ${clientsList}

SECURITY NOTICE: Please change your password immediately after your first login for security purposes.

You can access the platform at: ${window.location.origin}

If you have any questions or need assistance, please contact your system administrator.

This is an automated message from the DevOps Platform.
        `,
      }

      const response = await fetch("/api/email/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(emailContent),
      })

      if (response.ok) {
        setEmailSent(true)
        setTimeout(() => setEmailSent(false), 5000)
      } else {
        const error = await response.json()
        throw new Error(error.message || "Failed to send email")
      }
    } catch (error) {
      console.error("Failed to send email:", error)
      alert(`Failed to send email: ${error instanceof Error ? error.message : "Unknown error"}`)
    } finally {
      setEmailSending(false)
    }
  }

  const exportCredentials = (format: "csv" | "json" | "txt") => {
    const credentials = {
      name: formData.name,
      email: formData.email,
      password: generatedPassword,
      role: formData.role,
      clients: isAllClientsSelected
        ? "All Clients"
        : selectedClients.map((id) => clients.find((c) => c.uuid === id)?.name || id).join(", ") || "No client access",
      createdAt: new Date().toISOString(),
    }

    let content = ""
    let filename = ""
    let mimeType = ""

    switch (format) {
      case "csv":
        content = `Name,Email,Password,Role,Clients,Created At\n"${credentials.name}","${credentials.email}","${credentials.password}","${credentials.role}","${credentials.clients}","${credentials.createdAt}"`
        filename = `user-credentials-${formData.email.replace("@", "-")}.csv`
        mimeType = "text/csv"
        break
      case "json":
        content = JSON.stringify(credentials, null, 2)
        filename = `user-credentials-${formData.email.replace("@", "-")}.json`
        mimeType = "application/json"
        break
      case "txt":
        content = `User Credentials\n================\n\nName: ${credentials.name}\nEmail: ${credentials.email}\nPassword: ${credentials.password}\nRole: ${credentials.role}\nClients: ${credentials.clients}\nCreated: ${credentials.createdAt}\n\nIMPORTANT: Please change your password after first login.`
        filename = `user-credentials-${formData.email.replace("@", "-")}.txt`
        mimeType = "text/plain"
        break
    }

    const blob = new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  useEffect(() => {
    fetchClients()
    generatePassword()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (formData.password !== formData.confirmPassword) {
      alert("Passwords do not match")
      return
    }

    setIsLoading(true)

    try {
      const clientsValue = isAllClientsSelected ? "ALL" : selectedClients.length > 0 ? selectedClients.join(",") : ""

      const response = await fetch("/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...formData,
          user_type: "system",
          clients: clientsValue,
        }),
      })

      if (response.ok) {
        alert("System user created successfully!")
        router.push("/user-management")
      } else {
        throw new Error("Failed to create user")
      }
    } catch (error) {
      console.error("Error creating user:", error)
      alert("Failed to create user")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Create System User</h1>
          <p className="text-gray-600 mt-2">Add a new system user with client access</p>
        </div>
      </div>

      {generatedPassword && (
        <Alert className="border-blue-200 bg-blue-50">
          <AlertDescription>
            <div className="flex items-center justify-between">
              <div>
                <strong>Generated Password:</strong>
                <span className="ml-2 font-mono text-sm bg-white px-2 py-1 rounded border">
                  {showPassword ? generatedPassword : "••••••••••••••••"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowPassword(!showPassword)}>
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={copyPassword}
                  className={passwordCopied ? "bg-green-50 border-green-200" : ""}
                >
                  <Copy className="h-4 w-4 mr-1" />
                  {passwordCopied ? "Copied!" : "Copy"}
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={generatePassword}>
                  <RefreshCw className="h-4 w-4 mr-1" />
                  Generate New
                </Button>
              </div>
            </div>
            <p className="text-sm text-blue-600 mt-2">
              Share this password with the new user. They should change it after first login.
            </p>

            <div className="flex items-center gap-2 mt-4 pt-4 border-t border-blue-200">
              <span className="text-sm font-medium text-blue-700">Share Credentials:</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={sendCredentialsEmail}
                disabled={emailSending || !formData.email}
                className={emailSent ? "bg-green-50 border-green-200 text-green-700" : ""}
              >
                <Mail className="h-4 w-4 mr-1" />
                {emailSending ? "Sending..." : emailSent ? "Email Sent!" : "Email Credentials"}
              </Button>

              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => exportCredentials("txt")}
                  disabled={!formData.name || !formData.email}
                >
                  <FileText className="h-4 w-4 mr-1" />
                  Export TXT
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => exportCredentials("csv")}
                  disabled={!formData.name || !formData.email}
                >
                  <Download className="h-4 w-4 mr-1" />
                  Export CSV
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => exportCredentials("json")}
                  disabled={!formData.name || !formData.email}
                >
                  <Download className="h-4 w-4 mr-1" />
                  Export JSON
                </Button>
              </div>
            </div>
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            System User Information
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Enter full name"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email Address *</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="Enter email address"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="role">Role *</Label>
                <Select value={formData.role} onValueChange={(value) => setFormData({ ...formData, role: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="USER">User</SelectItem>
                    <SelectItem value="ADMIN">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Generated Password *</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={formData.password}
                    readOnly
                    className="bg-gray-50 pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-2 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm Password *</Label>
                <Input
                  id="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  value={formData.confirmPassword}
                  readOnly
                  className="bg-gray-50"
                />
              </div>
            </div>

            <div className="space-y-4">
              <Label>Client Access (Default: No clients selected)</Label>
              <div className="space-y-3">
                <label className="flex items-center gap-2">
                  <Checkbox
                    checked={isAllClientsSelected}
                    onCheckedChange={(checked) => {
                      setIsAllClientsSelected(!!checked)
                      if (checked) {
                        setSelectedClients([])
                      }
                    }}
                  />
                  <span className="font-medium">All Clients</span>
                </label>
                {!isAllClientsSelected && (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2 pl-6">
                    {clients.length === 0 ? (
                      <p className="text-sm text-gray-500 col-span-full">No clients available</p>
                    ) : (
                      clients.map((client) => (
                        <label key={client.uuid} className="flex items-center gap-2">
                          <Checkbox
                            checked={selectedClients.includes(client.uuid)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setSelectedClients([...selectedClients, client.uuid])
                              } else {
                                setSelectedClients(selectedClients.filter((uuid) => uuid !== client.uuid))
                              }
                            }}
                          />
                          <span className="text-sm">{client.name}</span>
                        </label>
                      ))
                    )}
                  </div>
                )}
                {!isAllClientsSelected && selectedClients.length === 0 && (
                  <p className="text-xs text-gray-500 pl-6">
                    No clients selected - user will have no client access by default
                  </p>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-4">
              <Button type="button" variant="outline" onClick={() => router.back()}>
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                <Save className="h-4 w-4 mr-2" />
                {isLoading ? "Creating..." : "Create System User"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
