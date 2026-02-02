import { RequestEditForm } from "@/components/requests/request-edit-form"

interface EditRequestPageProps {
  params: {
    id: string
  }
}

export default function EditRequestPage({ params }: EditRequestPageProps) {
  return (
    <div className="container mx-auto py-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Edit Request</h1>
          <p className="text-gray-600 mt-2">Update your DevOps request details below.</p>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-8">
          <RequestEditForm requestId={params.id} />
        </div>
      </div>
    </div>
  )
}
