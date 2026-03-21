import { AdminOnly } from "@/components/auth/admin-only"
import { CoursesAdminPanel } from "@/components/admin/courses-admin-panel"

export default function AdminCoursesPage() {
  return (
    <AdminOnly>
      <CoursesAdminPanel />
    </AdminOnly>
  )
}
