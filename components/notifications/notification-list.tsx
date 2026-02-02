"use client"

import { useState } from "react"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Pagination } from "@/components/ui/pagination"
import { Bell, Mail, MessageSquare, Webhook, MoreVertical, Edit, Trash2, TestTube } from "lucide-react"
import { DataErrorBoundary } from "@/components/error-boundary/data-error-boundary"

interface NotificationListProps {
  searchQuery: string
  selectedType: string
}

export function NotificationList({ searchQuery, selectedType }: NotificationListProps) {
  const [notifications, setNotifications] = useState([
    {
      id: "1",
      name: "Slack DevOps Channel",
      type: "slack",
      description: "Main DevOps team Slack channel",
      isActive: true,
      successMessage: " Job completed successfully!",
      errorMessage: " Job failed to complete!",
      createdAt: "2024-01-15T10:30:00Z",
    },
    {
      id: "2",
      name: "Discord Alerts",
      type: "discord",
      description: "Discord server for system alerts",
      isActive: true,
      successMessage: " Job completed successfully!",
      errorMessage: "🚨 Job failed to complete!",
      createdAt: "2024-01-14T15:45:00Z",
    },
    {
      id: "3",
      name: "Admin Email",
      type: "email",
      description: "System administrator email notifications",
      isActive: true,
      successMessage: "Job completed successfully",
      errorMessage: "Job failed to complete",
      createdAt: "2024-01-13T09:20:00Z",
    },
    {
      id: "4",
      name: "Outlook Notifications",
      type: "outlook",
      description: "Microsoft Outlook integration",
      isActive: false,
      successMessage: "Job completed successfully",
      errorMessage: "Job failed to complete",
      createdAt: "2024-01-12T14:10:00Z",
    },
    {
      id: "5",
      name: "Gmail Alerts",
      type: "gmail",
      description: "Gmail integration for notifications",
      isActive: true,
      successMessage: "Job completed successfully",
      errorMessage: "Job failed to complete",
      createdAt: "2024-01-11T11:30:00Z",
    },
  ])

  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 8

  const safeNotifications = notifications || []
  const filteredNotifications = safeNotifications.filter((notification) => {
    const matchesSearch =
      notification.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      notification.description.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesType = selectedType === "all" || notification.type === selectedType
    return matchesSearch && matchesType
  })

  const totalPages = Math.ceil((filteredNotifications || []).length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const paginatedNotifications = (filteredNotifications || []).slice(startIndex, endIndex)

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "slack":
      case "discord":
        return MessageSquare
      case "email":
      case "outlook":
      case "gmail":
        return Mail
      case "webhook":
        return Webhook
      default:
        return Bell
    }
  }

  const getTypeColor = (type: string) => {
    switch (type) {
      case "slack":
        return "bg-purple-100 text-purple-800"
      case "discord":
        return "bg-indigo-100 text-indigo-800"
      case "email":
        return "bg-blue-100 text-blue-800"
      case "outlook":
        return "bg-orange-100 text-orange-800"
      case "gmail":
        return "bg-red-100 text-red-800"
      case "webhook":
        return "bg-green-100 text-green-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const handleDelete = (id: string) => {
    setNotifications((prev) => (prev || []).filter((n) => n.id !== id))
  }

  const handleTest = (notification: any) => {
    // In real app, this would send a test notification
    console.log("Testing notification:", notification.name)
  }

  const handleRetry = () => {
    if (typeof window !== "undefined") {
      window.location.reload()
    }
  }

  return (
    <DataErrorBoundary dataType="notifications" onRetry={handleRetry}>
      <div className="space-y-4">
        {(filteredNotifications || []).length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-8">
                <Bell className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No notifications found</h3>
                <p className="text-gray-500 mb-4">
                  {searchQuery || selectedType !== "all"
                    ? "Try adjusting your search or filters"
                    : "Get started by creating your first notification configuration"}
                </p>
                <Link href="/notifications/create">
                  <Button>Add Notification</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="grid gap-4">
              {(paginatedNotifications || []).map((notification) => {
                const TypeIcon = getTypeIcon(notification.type)

                return (
                  <Card key={notification.id}>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-gray-100 rounded-lg">
                            <TypeIcon className="h-5 w-5 text-gray-600" />
                          </div>
                          <div>
                            <CardTitle className="text-lg">{notification.name}</CardTitle>
                            <p className="text-sm text-gray-600 mt-1">{notification.description}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge className={getTypeColor(notification.type)}>
                            {notification.type.charAt(0).toUpperCase() + notification.type.slice(1)}
                          </Badge>
                          <Badge variant={notification.isActive ? "default" : "secondary"}>
                            {notification.isActive ? "Active" : "Inactive"}
                          </Badge>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => handleTest(notification)}>
                                <TestTube className="h-4 w-4 mr-2" />
                                Test Notification
                              </DropdownMenuItem>
                              <Link href={`/notifications/${notification.id}/edit`}>
                                <DropdownMenuItem>
                                  <Edit className="h-4 w-4 mr-2" />
                                  Edit
                                </DropdownMenuItem>
                              </Link>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                                    <Trash2 className="h-4 w-4 mr-2" />
                                    Delete
                                  </DropdownMenuItem>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Delete Notification</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      Are you sure you want to delete "{notification.name}"? This action cannot be
                                      undone.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => handleDelete(notification.id)}>
                                      Delete
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="font-medium text-green-700">Success Message:</span>
                          <p className="text-gray-600 mt-1">{notification.successMessage}</p>
                        </div>
                        <div>
                          <span className="font-medium text-red-700">Error Message:</span>
                          <p className="text-gray-600 mt-1">{notification.errorMessage}</p>
                        </div>
                      </div>
                      <div className="mt-3 pt-3 border-t text-xs text-gray-500">
                        Created {new Date(notification.createdAt).toLocaleDateString()}
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>

            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={handlePageChange}
              itemsPerPage={itemsPerPage}
              totalItems={(filteredNotifications || []).length}
            />
          </>
        )}
      </div>
    </DataErrorBoundary>
  )
}
