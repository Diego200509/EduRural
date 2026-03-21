import { api } from "@/lib/api/client"
import type { AttendanceFormValues } from "@/lib/attendance/schema"
import type { AttendanceRecord } from "@/lib/attendance/types"

export async function fetchAttendance(params?: {
  studentId?: string
  date?: string
  courseId?: string
}): Promise<AttendanceRecord[]> {
  const { data } = await api.get<AttendanceRecord[]>("/attendance", {
    params: {
      studentId: params?.studentId || undefined,
      date: params?.date || undefined,
      courseId: params?.courseId || undefined,
    },
  })
  return data
}

export async function fetchAttendanceRecord(
  id: string
): Promise<AttendanceRecord> {
  const { data } = await api.get<AttendanceRecord>(`/attendance/${id}`)
  return data
}

export type CreateAttendancePayload = {
  courseId: string
  studentId: string
  date: string
  status: AttendanceFormValues["status"]
  slotStart?: string
}

export async function createAttendance(
  values: CreateAttendancePayload
): Promise<AttendanceRecord> {
  const { data } = await api.post<AttendanceRecord>("/attendance", values)
  return data
}

export type UpdateAttendancePayload = {
  courseId: string
  studentId: string
  date: string
  status: string
  slotStart?: string
}

export async function updateAttendance(
  id: string,
  values: UpdateAttendancePayload
): Promise<AttendanceRecord> {
  const { data } = await api.put<AttendanceRecord>(`/attendance/${id}`, values)
  return data
}

export async function deleteAttendance(id: string): Promise<void> {
  await api.delete(`/attendance/${id}`)
}
