import { api } from "@/lib/api/client"
import type { CreateStudentFormValues } from "@/lib/students/schema"
import type { Student } from "@/lib/students/types"

function toPayload(values: CreateStudentFormValues) {
  return {
    firstName: values.firstName,
    lastName: values.lastName,
    documentId: values.documentId?.trim() || undefined,
    grade: values.grade,
    section: values.section?.trim() || undefined,
    schoolName: values.schoolName,
    guardianPhone: values.guardianPhone?.trim() || undefined,
    community: values.community?.trim() || undefined,
  }
}

export async function fetchStudents(): Promise<Student[]> {
  const { data } = await api.get<Student[]>("/students")
  return data
}

export async function createStudent(
  values: CreateStudentFormValues
): Promise<Student> {
  const { data } = await api.post<Student>("/students", toPayload(values))
  return data
}
