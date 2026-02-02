"use client"

import { ArrowLeft } from "lucide-react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { RequestForm } from "@/components/requests/request-form"

export default function CreateRequestPage() {
  const router = useRouter()

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.back()}
          className="flex items-center space-x-2 text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back</span>
        </Button>
      </div>

      <div className="bg-white shadow rounded-lg">
        <div className="px-6 py-4 border-b border-gray-200">
          <h1 className="text-2xl font-bold text-gray-900">Create DevOps Request</h1>
          <p className="mt-1 text-sm text-gray-600">
            Submit a new DevOps request for deployment, infrastructure, security, or general support.
          </p>
        </div>

        <div className="p-6">
          <RequestForm />
        </div>
      </div>
    </div>
  )
}
