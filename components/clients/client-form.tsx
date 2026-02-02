"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card } from "@/components/ui/card"
import { useRouter } from "next/navigation"
import { Copy } from "lucide-react"

interface ClientFormProps {
  client?: {
    id: number
    client_id?: string    // UUID field from database
    uuid?: string         // Legacy support
    clientname?: string   // Legacy field name
    name?: string         // New field name
    description: string
  }
  isEdit?: boolean
}

const generateUUID = (): string => {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c == "x" ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

export function ClientForm({ client, isEdit = false }: ClientFormProps) {
  const router = useRouter()
  const [formData, setFormData] = useState({
    uuid: client?.client_id || client?.uuid || generateUUID(),
    clientname: client?.clientname || client?.name || "",
    description: client?.description || "",
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError(null)

    try {
      const url = isEdit ? `/api/clients/${client?.client_id || client?.uuid}` : "/api/clients"
      const method = isEdit ? "PUT" : "POST"

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: formData.clientname,
          description: formData.description,
          ...(isEdit ? {} : { uuid: formData.uuid }),
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || "Failed to save client")
      }

      const savedClient = await response.json()

      // FIXED: Navigate using UUID instead of integer ID
      const clientUuid = savedClient.client_id || savedClient.uuid || savedClient.id
      router.push(`/clients/${clientUuid}`)
      
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save client")
    } finally {
      setIsSubmitting(false)
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {!isEdit && (
        <Card className="p-4 bg-blue-50 border-blue-200">
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-sm font-medium text-blue-900">Client UUID</Label>
              <p className="text-sm text-blue-700 font-mono mt-1">{formData.uuid}</p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => copyToClipboard(formData.uuid)}
              className="text-blue-700 border-blue-300 hover:bg-blue-100"
            >
              <Copy className="h-4 w-4" />
            </Button>
          </div>
        </Card>
      )}

      {error && (
        <Card className="p-4 bg-red-50 border-red-200">
          <p className="text-red-700 text-sm">{error}</p>
        </Card>
      )}

      <Card className="p-6">
        <div className="space-y-4">
          <div>
            <Label htmlFor="clientname">Client Name *</Label>
            <Input
              id="clientname"
              value={formData.clientname}
              onChange={(e) => setFormData({ ...formData, clientname: e.target.value })}
              placeholder="Enter client name"
              required
            />
          </div>

          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Enter client description"
              rows={4}
            />
          </div>
        </div>
      </Card>

      <div className="flex gap-3">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving..." : isEdit ? "Update Client" : "Create Client"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.push("/clients")}>
          Cancel
        </Button>
      </div>
    </form>
  )
}