import type { AttendanceRecord } from "@/lib/attendance/types"
import { isStudentRef } from "@/lib/attendance/types"
import type { Student } from "@/lib/students/types"

export function formatAttendanceDay(iso: string) {
  const d = new Date(iso)
  return d.toLocaleDateString("es-CO", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  })
}

export function attendanceStudentLabel(s: Student) {
  const g = [s.grade, s.section].filter((x) => x?.trim()).join(" ")
  return g
    ? `${s.firstName} ${s.lastName} · ${g}`
    : `${s.firstName} ${s.lastName} · ${s.documentId}`
}

export function attendanceRecordStudentId(r: AttendanceRecord): string {
  if (isStudentRef(r.studentId)) return String(r.studentId._id)
  return String(r.studentId)
}
