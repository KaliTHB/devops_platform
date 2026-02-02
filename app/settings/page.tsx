import { SystemSettings } from "@/components/admin/system-settings"

export const dynamic = "force-dynamic"

export default async function SettingsPage() {
  // await requireAdmin()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">System Settings</h1>
        <p className="text-gray-600 mt-2">
          Configure system-wide settings, security policies, and monitor platform health
        </p>
      </div>

      <div className="max-w-6xl">
        <SystemSettings />
      </div>
    </div>
  )
}
