import { api } from "@/lib/api/client"
import type { Course } from "@/lib/courses/types"

export async function fetchCourses(): Promise<Course[]> {
  const { data } = await api.get<Course[]>("/courses")
  return data
}

export async function createCourse(payload: {
  name: string
  grade: string
  section: string
  schoolName: string
}): Promise<Course> {
  const { data } = await api.post<Course>("/courses", payload)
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
