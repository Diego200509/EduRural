"use client"

import { AttendancePanel } from "@/components/attendance/attendance-panel"
import { useAuth } from "@/components/providers/auth-provider"
import { Loader2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect } from "react"

export default function AsistenciaPage() {
  const { user, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (loading) return
    if (user?.role === "teacher") {
      router.replace("/mis-cursos")
    }
  }, [loading, user, router])

  if (loading || user?.role === "teacher") {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="text-muted-foreground size-8 animate-spin" />
      </div>
    )
  }

  return <AttendancePanel />
}
