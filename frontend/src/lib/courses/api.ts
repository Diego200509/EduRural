import { api } from "@/lib/api/client"
import type { Course, WeeklySchedule } from "@/lib/courses/types"

export async function fetchCourses(): Promise<Course[]> {
  const { data } = await api.get<Course[]>("/courses")
  return data
}

export async function fetchCourse(id: string): Promise<Course> {
  const { data } = await api.get<Course>(`/courses/${id}`)
  return data
}

export async function createCourse(payload: {
  name: string
  grade: string
  section: string
  institution: string
  weeklySchedule?: WeeklySchedule
  coverImageUrl?: string
}): Promise<Course> {
  const { data } = await api.post<Course>("/courses", payload)
  return data
}

export async function updateCourse(
  id: string,
  payload: Partial<{
    name: string
    grade: string
    section: string
    institution: string
    weeklySchedule: WeeklySchedule
    coverImageUrl: string
  }>
): Promise<Course> {
  const { data } = await api.patch<Course>(`/courses/${id}`, payload)
  return data
}

export async function assignTeachersToCourse(
  courseId: string,
  teacherIds: string[]
): Promise<Course> {
  const { data } = await api.patch<Course>(
    `/courses/${courseId}/teachers`,
    { teacherIds }
  )
  return data
}

export async function assignStudentsToCourse(
  courseId: string,
  studentIds: string[]
): Promise<Course> {
  const { data } = await api.patch<Course>(
    `/courses/${courseId}/students`,
    { studentIds }
  )
  return data
}
