import { api } from "@/lib/api/client"
import type { Teacher } from "@/lib/teachers/types"

export async function fetchTeachers(): Promise<Teacher[]> {
  const { data } = await api.get<Teacher[]>("/teachers")
  return data
}

export async function createTeacher(payload: {
  email: string
  password: string
  firstName: string
  lastName: string
}): Promise<Teacher> {
  const { data } = await api.post<Teacher>("/teachers", payload)
  return data
}
