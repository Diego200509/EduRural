"use client"

import { Loader2 } from "lucide-react"
import { useEffect, useState } from "react"

import { HomeLanding } from "@/components/home/home-landing"
import { useAuth } from "@/components/providers/auth-provider"
import { api } from "@/lib/api/client"
import type { AttendanceRecord } from "@/lib/attendance/types"
import {
  buildDashboardData,
  emptyDashboard,
  type DashboardData,
} from "@/lib/home/dashboard-data"
import type { Student } from "@/lib/students/types"

export function HomePageClient() {
  const { user, loading: authLoading } = useAuth()
  const [data, setData] = useState<DashboardData>(emptyDashboard)
  const [dataLoading, setDataLoading] = useState(true)

  useEffect(() => {
    if (!authLoading && !user && typeof window !== "undefined") {
      window.location.assign("/login")
    }
  }, [authLoading, user])

  useEffect(() => {
    if (authLoading || !user) {
      if (!authLoading && !user) setDataLoading(false)
      return
    }

    let cancelled = false
    setDataLoading(true)
    void (async () => {
      try {
        const [studentsRes, attendanceRes] = await Promise.all([
          api.get<Student[]>("/students"),
          api.get<AttendanceRecord[]>("/attendance"),
        ])
        if (!cancelled) {
          setData(
            buildDashboardData(studentsRes.data, attendanceRes.data)
          )
        }
      } catch {
        if (!cancelled) setData(emptyDashboard)
      } finally {
        if (!cancelled) setDataLoading(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [user, authLoading])

  if (authLoading || (user && dataLoading)) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2
          className="text-muted-foreground size-10 animate-spin"
          aria-label="Cargando"
        />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2
          className="text-muted-foreground size-10 animate-spin"
          aria-label="Cargando"
        />
      </div>
    )
  }

  return <HomeLanding data={data} viewerRole={user.role} />
}
