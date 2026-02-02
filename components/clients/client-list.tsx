"use client"

import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Pagination } from "@/components/ui/pagination"
import { Edit, Trash2, Eye, Loader2 } from "lucide-react"
import Link from "next/link"
import { useState, useEffect } from "react"

interface Client {
  id: number
  client_id?: string    // UUID field from database
  uuid?: string         // Legacy UUID field for backwards compatibility  
  clientname?: string   // Legacy field name
  name?: string         // New field name
  description: string
  agentCount: number
  created_at: string
  updated_at: string
}

interface ClientListProps {
  searchQuery?: string
}

export function ClientList({ searchQuery = "" }: ClientListProps) {
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 0,
    hasNext: false,
    hasPrev: false,
  })
  const itemsPerPage = 8

  const fetchClients = async (page = 1, search = "") => {
    try {
      setLoading(true)
      setError(null)

      const params = new URLSearchParams({
        page: page.toString(),
        limit: itemsPerPage.toString(),
        ...(search && { search }),
      })

      const response = await fetch(`/api/clients?${params}`)

      if (!response.ok) {
        throw new Error("Failed to fetch clients")
      }

      const data = await response.json()
      setClients(data.clients)
      setPagination(data.pagination)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load clients")
      setClients([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchClients(1, searchQuery)
    setCurrentPage(1)
  }, [searchQuery])

  const handleDelete = async (clientUuid: string, clientName: string) => {
  if (!clientUuid || clientUuid.trim() === '') {
    alert("Cannot delete client: UUID is required")
    return
  }

  if (!confirm(`Are you sure you want to delete "${clientName}"?`)) {
    return
  }

    try {
      // FIXED: Use UUID for delete API call
      const response = await fetch(`/api/clients/${clientUuid}`, {
        method: "DELETE",
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Failed to delete client")
      }

      // Refresh the list
      fetchClients(currentPage, searchQuery)
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete client")
    }
  }

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
    fetchClients(page, searchQuery)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex items-center gap-2">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>Loading clients...</span>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600 mb-4">{error}</p>
        <Button onClick={() => fetchClients(currentPage, searchQuery)}>Try Again</Button>
      </div>
    )
  }

  if (clients.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500 mb-4">
          {searchQuery ? "No clients found matching your search." : "No clients found."}
        </p>
        <Link href="/clients/create">
          <Button>Create First Client</Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4">
        {clients.map((client) => {
          // FIXED: Use UUID for navigation instead of integer ID
          const clientUuid = client.client_id || client.uuid
          const clientName = client.clientname || client.name || "Unnamed Client"
          
          return (
            <Card key={client.id} className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-lg font-semibold text-gray-900">{clientName}</h3>
                    <Badge variant="secondary">{client.agentCount} agents</Badge>
                  </div>

                  <p className="text-gray-600 mb-3">{client.description || "No description provided"}</p>

                  <div className="flex items-center gap-4 text-sm text-gray-500">
                    <span>UUID: {clientUuid}</span>
                    <span>Created: {new Date(client.created_at).toLocaleDateString()}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {/* FIXED: Use UUID for navigation links */}
                  <Link href={`/clients/${clientUuid}`}>
                    <Button variant="outline" size="sm">
                      <Eye className="h-4 w-4 mr-1" />
                      View
                    </Button>
                  </Link>
                  <Link href={`/clients/${clientUuid}/edit`}>
                    <Button variant="outline" size="sm">
                      <Edit className="h-4 w-4 mr-1" />
                      Edit
                    </Button>
                  </Link>
                   <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDelete(clientUuid || '', clientName || 'Unknown Client')}
                    className="text-red-600 hover:text-red-700"
                    disabled={!clientUuid} // Disable button if no UUID
                  >
                    <Trash2 className="h-4 w-4 mr-1" />
                    Delete
                  </Button>
                </div>
              </div>
            </Card>
          )
        })}
      </div>

      {pagination.total > 10 && (
        <Pagination
          currentPage={currentPage}
          totalPages={pagination.totalPages}
          onPageChange={handlePageChange}
          itemsPerPage={itemsPerPage}
          totalItems={pagination.total}
        />
      )}
    </div>
  )
}