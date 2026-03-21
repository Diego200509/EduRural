import type { Student } from "@/lib/students/types"

export type AttendanceStatus = "present" | "absent" | "late"

export type AttendanceRecord = {
  _id: string
  studentId: Student | string
  date: string
  status: AttendanceStatus
  createdAt?: string
  updatedAt?: string
}

export function isStudentRef(
  v: Student | string
): v is Student {
  return typeof v === "object" && v !== null && "firstName" in v
}
