import {
  attendanceDateToInputValue,
  todayIsoLocal,
} from "@/lib/attendance/date-utils"
import type {
  AttendanceRecord,
  AttendanceStatus,
} from "@/lib/attendance/types"
import type { Student } from "@/lib/students/types"

export type DashboardRecentRow = {
  id: string
  dateIso: string
  status: AttendanceStatus
  studentLabel: string
}

export type DashboardLastRecord = {
  dateIso: string
  studentLabel: string
  status: AttendanceStatus
}

export type DashboardData = {
  ok: boolean
  totalStudents: number
  attendancesToday: number
  absentToday: number
  lastRecord: DashboardLastRecord | null
  recent: DashboardRecentRow[]
}

function labelFromRecord(r: AttendanceRecord): string {
  const ref = r.studentId
  if (typeof ref === "object" && ref !== null && "firstName" in ref) {
    return `${ref.firstName} ${ref.lastName}`
  }
  return "Estudiante"
}

export const emptyDashboard: DashboardData = {
  ok: false,
  totalStudents: 0,
  attendancesToday: 0,
  absentToday: 0,
  lastRecord: null,
  recent: [],
}

export function buildDashboardData(
  students: Student[],
  records: AttendanceRecord[]
): DashboardData {
  const today = todayIsoLocal()
  const todayRecords = records.filter(
    (r) => attendanceDateToInputValue(r.date) === today
  )
  const first = records[0]
  const lastRecord: DashboardLastRecord | null = first
    ? {
        dateIso: typeof first.date === "string" ? first.date : "",
        studentLabel: labelFromRecord(first),
        status: first.status,
      }
    : null

  const recent: DashboardRecentRow[] = records.slice(0, 6).map((r) => ({
    id: r._id,
    dateIso: typeof r.date === "string" ? r.date : "",
    status: r.status,
    studentLabel: labelFromRecord(r),
  }))

  return {
    ok: true,
    totalStudents: students.length,
    attendancesToday: todayRecords.length,
    absentToday: todayRecords.filter((r) => r.status === "absent").length,
    lastRecord,
    recent,
  }
}

/** Sin autenticación (SSR); suele fallar si el API exige JWT. Preferir datos en cliente. */
export async function getDashboardData(): Promise<DashboardData> {
  const base = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001"
  try {
    const [studentsRes, attendanceRes] = await Promise.all([
      fetch(`${base}/students`, { next: { revalidate: 30 } }),
      fetch(`${base}/attendance`, { next: { revalidate: 30 } }),
    ])
    if (!studentsRes.ok || !attendanceRes.ok) {
      return emptyDashboard
    }
    const students = (await studentsRes.json()) as Student[]
    const records = (await attendanceRes.json()) as AttendanceRecord[]
    return buildDashboardData(students, records)
  } catch {
    return emptyDashboard
  }
}
