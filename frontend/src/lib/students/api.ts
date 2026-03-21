import { api } from "@/lib/api/client"
import type { Course } from "@/lib/courses/types"
import type { CreateStudentFormValues } from "@/lib/students/schema"
import type { Student } from "@/lib/students/types"

function toPayload(values: CreateStudentFormValues) {
  return {
    firstName: values.firstName,
    lastName: values.lastName,
    documentId: values.documentId.trim(),
    guardianPhone: values.guardianPhone?.trim() || undefined,
    community: values.community?.trim() || undefined,
  }
}

export async function fetchStudents(): Promise<Student[]> {
  const { data } = await api.get<Student[]>("/students")
  return data
}

export async function fetchStudent(id: string): Promise<Student> {
  const { data } = await api.get<Student>(`/students/${id}`)
  return data
}

export async function fetchStudentCourses(studentId: string): Promise<Course[]> {
  const { data } = await api.get<Course[]>(`/students/${studentId}/courses`)
  return data
}

export async function createStudent(
  values: CreateStudentFormValues
): Promise<Student> {
  const { data } = await api.post<Student>("/students", {
    ...toPayload(values),
    photoUrl: values.photoUrl?.trim() || undefined,
  })
  return data
}

export async function updateStudent(
  id: string,
  values: CreateStudentFormValues
): Promise<Student> {
  const { data } = await api.put<Student>(`/students/${id}`, {
    ...toPayload(values),
    photoUrl: values.photoUrl?.trim() ?? "",
  })
  return data
}

export async function deleteStudent(id: string): Promise<void> {
  await api.delete(`/students/${id}`)
}
