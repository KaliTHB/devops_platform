"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Upload, X, CheckCircle, ArrowLeft, MessageSquare, Clock } from "lucide-react"

interface Comment {
  id: string
  author: string
  content: string
  created_at: string
}

interface RequestFormData {
  id: string
  subject: string
  description: string
  priority: "low" | "medium" | "high" | "urgent"
  category: "deployment" | "infrastructure" | "security" | "monitoring" | "general"
  requestor_email: string
  attachment_paths: string[]
  status: "open" | "in_progress" | "resolved" | "closed" | "cancelled"
}

interface RequestEditFormProps {
  requestId: string
}

export function RequestEditForm({ requestId }: RequestEditFormProps) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [comments, setComments] = useState<Comment[]>([])
  const [newComment, setNewComment] = useState("")
  const [isAddingComment, setIsAddingComment] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [formData, setFormData] = useState<RequestFormData>({
    id: "",
    subject: "",
    description: "",
    priority: "medium",
    category: "general",
    requestor_email: "",
    attachment_paths: [],
    status: "open",
  })

  const priorityColors = {
    low: "bg-green-100 text-green-800",
    medium: "bg-yellow-100 text-yellow-800",
    high: "bg-orange-100 text-orange-800",
    urgent: "bg-red-100 text-red-800",
  }

  const categoryColors = {
    deployment: "bg-blue-100 text-blue-800",
    infrastructure: "bg-purple-100 text-purple-800",
    security: "bg-red-100 text-red-800",
    monitoring: "bg-green-100 text-green-800",
    general: "bg-gray-100 text-gray-800",
  }

  const statusColors = {
    open: "bg-blue-100 text-blue-800",
    in_progress: "bg-yellow-100 text-yellow-800",
    resolved: "bg-green-100 text-green-800",
    closed: "bg-gray-100 text-gray-800",
    cancelled: "bg-red-100 text-red-800",
  }

  useEffect(() => {
    const loadRequestData = async () => {
      try {
        setIsLoading(true)
        setError(null)

        const requestResponse = await fetch(`/api/requests/${requestId}`)
        if (!requestResponse.ok) {
          throw new Error(`Failed to fetch request: ${requestResponse.statusText}`)
        }
        const requestData = await requestResponse.json()

        const commentsResponse = await fetch(`/api/requests/${requestId}/comments`)
        if (!commentsResponse.ok) {
          throw new Error(`Failed to fetch comments: ${commentsResponse.statusText}`)
        }
        const commentsData = await commentsResponse.json()

        setFormData({
          id: requestData.request.id,
          subject: requestData.request.title || requestData.request.subject,
          description: requestData.request.description || "",
          priority: requestData.request.priority || "medium",
          category: requestData.request.category || "general",
          requestor_email: requestData.request.requestor_email || requestData.request.requested_by_email || "",
          attachment_paths: requestData.request.attachment_paths || [],
          status: requestData.request.status || "open",
        })

        setComments(commentsData.comments || [])
      } catch (error) {
        console.error("Failed to load request data:", error)
        setError(error instanceof Error ? error.message : "Failed to load request data")
      } finally {
        setIsLoading(false)
      }
    }

    loadRequestData()
  }, [requestId])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError(null)

    try {
      const response = await fetch(`/api/requests/${requestId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: formData.subject,
          description: formData.description,
          priority: formData.priority,
          category: formData.category,
          status: formData.status,
          requestor_email: formData.requestor_email,
          attachment_paths: formData.attachment_paths,
        }),
      })

      if (!response.ok) {
        throw new Error(`Failed to update request: ${response.statusText}`)
      }

      setIsSubmitted(true)
    } catch (error) {
      console.error("Failed to update request:", error)
      setError(error instanceof Error ? error.message : "Failed to update request")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleAddComment = async () => {
    if (!newComment.trim()) return

    setIsAddingComment(true)
    setError(null)

    try {
      const response = await fetch(`/api/requests/${requestId}/comments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          content: newComment.trim(),
        }),
      })

      if (!response.ok) {
        throw new Error(`Failed to add comment: ${response.statusText}`)
      }

      const result = await response.json()

      setComments((prev) => [...prev, result.comment])
      setNewComment("")
    } catch (error) {
      console.error("Failed to add comment:", error)
      setError(error instanceof Error ? error.message : "Failed to add comment")
    } finally {
      setIsAddingComment(false)
    }
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    const filePaths = files.map((file) => `/uploads/${file.name}`)
    setFormData((prev) => ({
      ...prev,
      attachment_paths: [...prev.attachment_paths, ...filePaths],
    }))
  }

  const removeAttachment = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      attachment_paths: prev.attachment_paths.filter((_, i) => i !== index),
    }))
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString()
  }

  if (isLoading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p className="text-gray-600">Loading request details...</p>
      </div>
    )
  }

  if (error && !formData.id) {
    return (
      <div className="text-center py-12">
        <div className="text-red-600 mb-4">{error}</div>
        <Button onClick={() => window.location.reload()} variant="outline">
          Try Again
        </Button>
      </div>
    )
  }

  if (isSubmitted) {
    return (
      <div className="text-center py-12">
        <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Request Updated Successfully!</h2>
        <p className="text-gray-600 mb-6">
          Your DevOps request has been updated. You will receive an email confirmation shortly.
        </p>
        <div className="space-x-4">
          <Button onClick={() => router.push("/requests")}>View All Requests</Button>
          <Button variant="outline" onClick={() => setIsSubmitted(false)}>
            Continue Editing
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-6">
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="flex items-center space-x-2 text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Requests</span>
        </Button>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-600">{error}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <Label htmlFor="subject">Subject *</Label>
          <Input
            id="subject"
            type="text"
            required
            value={formData.subject}
            onChange={(e) => setFormData((prev) => ({ ...prev, subject: e.target.value }))}
            placeholder="Brief description of your request"
            className="mt-1"
          />
        </div>

        <div>
          <Label htmlFor="requestor_email">Your Email *</Label>
          <Input
            id="requestor_email"
            type="email"
            required
            value={formData.requestor_email}
            onChange={(e) => setFormData((prev) => ({ ...prev, requestor_email: e.target.value }))}
            placeholder="your.email@company.com"
            className="mt-1"
          />
        </div>

        <div>
          <Label htmlFor="status">Status</Label>
          <div className="mt-2 space-y-2">
            {(["open", "in_progress", "resolved", "closed", "cancelled"] as const).map((status) => (
              <label key={status} className="flex items-center space-x-3 cursor-pointer">
                <input
                  type="radio"
                  name="status"
                  value={status}
                  checked={formData.status === status}
                  onChange={(e) => setFormData((prev) => ({ ...prev, status: e.target.value as any }))}
                  className="h-4 w-4 text-blue-600"
                />
                <Badge className={statusColors[status]}>
                  {status.replace("_", " ").charAt(0).toUpperCase() + status.replace("_", " ").slice(1)}
                </Badge>
              </label>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <Label htmlFor="priority">Priority</Label>
            <div className="mt-2 space-y-2">
              {(["low", "medium", "high", "urgent"] as const).map((priority) => (
                <label key={priority} className="flex items-center space-x-3 cursor-pointer">
                  <input
                    type="radio"
                    name="priority"
                    value={priority}
                    checked={formData.priority === priority}
                    onChange={(e) => setFormData((prev) => ({ ...prev, priority: e.target.value as any }))}
                    className="h-4 w-4 text-blue-600"
                  />
                  <Badge className={priorityColors[priority]}>
                    {priority.charAt(0).toUpperCase() + priority.slice(1)}
                  </Badge>
                </label>
              ))}
            </div>
          </div>

          <div>
            <Label htmlFor="category">Category</Label>
            <div className="mt-2 space-y-2">
              {(["deployment", "infrastructure", "security", "monitoring", "general"] as const).map((category) => (
                <label key={category} className="flex items-center space-x-3 cursor-pointer">
                  <input
                    type="radio"
                    name="category"
                    value={category}
                    checked={formData.category === category}
                    onChange={(e) => setFormData((prev) => ({ ...prev, category: e.target.value as any }))}
                    className="h-4 w-4 text-blue-600"
                  />
                  <Badge className={categoryColors[category]}>
                    {category.charAt(0).toUpperCase() + category.slice(1)}
                  </Badge>
                </label>
              ))}
            </div>
          </div>
        </div>

        <div>
          <Label htmlFor="description">Description *</Label>
          <Textarea
            id="description"
            required
            value={formData.description}
            onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
            placeholder="Provide detailed information about your request..."
            rows={6}
            className="mt-1"
          />
        </div>

        <div>
          <Label htmlFor="attachments">Attachments</Label>
          <div className="mt-2">
            <div className="flex items-center justify-center w-full">
              <label
                htmlFor="file-upload"
                className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100"
              >
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <Upload className="w-8 h-8 mb-4 text-gray-500" />
                  <p className="mb-2 text-sm text-gray-500">
                    <span className="font-semibold">Click to upload</span> or drag and drop
                  </p>
                  <p className="text-xs text-gray-500">PNG, JPG, PDF, DOC up to 10MB</p>
                </div>
                <input
                  id="file-upload"
                  type="file"
                  multiple
                  onChange={handleFileUpload}
                  className="hidden"
                  accept=".png,.jpg,.jpeg,.pdf,.doc,.docx"
                />
              </label>
            </div>

            {formData.attachment_paths.length > 0 && (
              <div className="mt-4 space-y-2">
                <Label>Uploaded Files:</Label>
                {formData.attachment_paths.map((path, index) => (
                  <div key={index} className="flex items-center justify-between bg-gray-50 p-2 rounded">
                    <span className="text-sm text-gray-700">{path.split("/").pop()}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeAttachment(index)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="border-t pt-6">
          <div className="flex items-center space-x-2 mb-4">
            <MessageSquare className="h-5 w-5 text-gray-500" />
            <Label className="text-lg font-semibold">Comments & Updates</Label>
          </div>

          {comments.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <MessageSquare className="h-8 w-8 mx-auto mb-2 text-gray-400" />
              <p>No comments yet. Be the first to add one!</p>
            </div>
          ) : (
            comments.map((comment) => (
              <div key={comment.id} className="bg-gray-50 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium text-gray-900">{comment.author}</span>
                  <div className="flex items-center space-x-1 text-sm text-gray-500">
                    <Clock className="h-4 w-4" />
                    <span>{formatDate(comment.created_at)}</span>
                  </div>
                </div>
                <p className="text-gray-700">{comment.content}</p>
              </div>
            ))
          )}

          <div className="space-y-3">
            <Label htmlFor="new-comment">Add Comment</Label>
            <Textarea
              id="new-comment"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Add a comment or update about this request..."
              rows={3}
              className="resize-none"
            />
            <Button
              type="button"
              onClick={handleAddComment}
              disabled={!newComment.trim() || isAddingComment}
              variant="outline"
              className="w-full sm:w-auto bg-transparent"
            >
              {isAddingComment ? (
                <div className="flex items-center space-x-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600"></div>
                  <span>Adding Comment...</span>
                </div>
              ) : (
                "Add Comment"
              )}
            </Button>
          </div>
        </div>

        <div className="flex justify-end space-x-4">
          <Button type="button" variant="outline" onClick={() => router.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting} className="min-w-[120px]">
            {isSubmitting ? (
              <div className="flex items-center space-x-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                <span>Updating...</span>
              </div>
            ) : (
              "Update Request"
            )}
          </Button>
        </div>
      </form>
    </div>
  )
}
