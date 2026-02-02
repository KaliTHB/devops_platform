"use client"

import { ClientForm } from "@/components/clients/client-form"

export default function CreateClientPage() {
  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Create New Client</h1>
        <p className="text-gray-600 mt-2">Add a new client organization to the system</p>
      </div>

      <ClientForm />
    </div>
  )
}
