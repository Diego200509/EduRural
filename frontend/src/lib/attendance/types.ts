import type { Course } from "@/lib/courses/types"
import type { Student } from "@/lib/students/types"

export type AttendanceStatus = "present" | "absent" | "late"

export type AttendanceRecord = {
  _id: string
  courseId?: Course | string
  studentId: Student | string
  date: string
  status: AttendanceStatus
  slotStart?: string
  createdAt?: string
  updatedAt?: string
}

export function isStudentRef(v: Student | string): v is Student {
  return typeof v === "object" && v !== null && "firstName" in v
}

export function isCourseRef(
  v: Course | string | undefined | null
): v is Course {
  return typeof v === "object" && v !== null && "name" in v
}

export function attendanceRecordCourseId(
  r: AttendanceRecord
): string | null {
  const raw = r.courseId
  if (raw == null) return null
  if (isCourseRef(raw)) return String(raw._id)
  return String(raw)
}

export function courseAttendanceLabel(c: Course | null | undefined): string {
  if (!c) return "—"
  return `${c.name} (${c.grade} · ${c.section})`
}
