import { api } from "@/lib/api/client"
import type { CreateStudentFormValues } from "@/lib/students/schema"
import type { Student } from "@/lib/students/types"

function toPayload(values: CreateStudentFormValues) {
  return {
    courseId: values.courseId,
    firstName: values.firstName,
    lastName: values.lastName,
    documentId: values.documentId.trim(),
    grade: values.grade,
    section: values.section.trim(),
    schoolName: values.schoolName,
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

export async function createStudent(
  values: CreateStudentFormValues
): Promise<Student> {
  const { data } = await api.post<Student>("/students", toPayload(values))
  return data
}

export async function updateStudent(
  id: string,
  values: CreateStudentFormValues
): Promise<Student> {
  const { data } = await api.put<Student>(`/students/${id}`, toPayload(values))
  return data
}

export async function deleteStudent(id: string): Promise<void> {
  await api.delete(`/students/${id}`)
}
