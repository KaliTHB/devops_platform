"use client"

import { ClientDetails } from "@/components/clients/client-details"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Edit } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"

interface ClientViewPageProps {
  params: {
    id: string
  }
}

export default function ClientViewPage({ params }: ClientViewPageProps) {
  const router = useRouter()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="sm" onClick={() => router.back()} className="flex items-center gap-2">
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Client Details</h1>
            <p className="text-gray-600 mt-1">View client information and associated agents</p>
          </div>
        </div>

        <Link href={`/clients/${params.id}/edit`}>
          <Button>
            <Edit className="h-4 w-4 mr-2" />
            Edit Client
          </Button>
        </Link>
      </div>

      <ClientDetails clientId={params.id} />
    </div>
  )
}
