import { AdminOnly } from "@/components/auth/admin-only"
import { TeachersAdminPanel } from "@/components/admin/teachers-admin-panel"

export default function AdminTeachersPage() {
  return (
    <AdminOnly>
      <TeachersAdminPanel />
    </AdminOnly>
  )
}
