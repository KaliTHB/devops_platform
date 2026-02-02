"use client"

import { useState } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { UserManagement } from "@/components/admin/user-management"
import { GroupManagement } from "@/components/admin/group-management"
import { RoleManagement } from "@/components/admin/role-management"
import { Users, Shield, UserCheck } from "lucide-react"

export function UserManagementTabs() {
  const [activeTab, setActiveTab] = useState("users")

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
      <TabsList className="grid w-full grid-cols-3">
        <TabsTrigger value="users" className="flex items-center gap-2">
          <Users className="h-4 w-4" />
          Users
        </TabsTrigger>
        <TabsTrigger value="groups" className="flex items-center gap-2">
          <UserCheck className="h-4 w-4" />
          Groups
        </TabsTrigger>
        <TabsTrigger value="roles" className="flex items-center gap-2">
          <Shield className="h-4 w-4" />
          Roles
        </TabsTrigger>
      </TabsList>

      <TabsContent value="users" className="mt-6">
        <UserManagement />
      </TabsContent>

      <TabsContent value="groups" className="mt-6">
        <GroupManagement />
      </TabsContent>

      <TabsContent value="roles" className="mt-6">
        <RoleManagement />
      </TabsContent>
    </Tabs>
  )
}
