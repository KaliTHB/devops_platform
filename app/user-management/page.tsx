import { requireAdmin } from "@/lib/auth-actions"
import { UserManagementTabs } from "@/components/admin/user-management-tabs"

export const dynamic = "force-dynamic"

export default async function UsersPage() {
  await requireAdmin()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">User Management</h1>
        <p className="text-gray-600 mt-2">Manage user accounts, groups, and roles</p>
      </div>

      <UserManagementTabs />
    </div>
  )
}
