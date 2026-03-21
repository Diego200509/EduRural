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
  photoUrl?: string
}): Promise<Teacher> {
  const { data } = await api.post<Teacher>("/teachers", payload)
  return data
}

export async function fetchTeacher(id: string): Promise<Teacher> {
  const { data } = await api.get<Teacher>(`/teachers/${id}`)
  return data
}

export async function updateTeacher(
  id: string,
  payload: {
    email: string
    firstName: string
    lastName: string
    password?: string
    photoUrl?: string
  }
): Promise<Teacher> {
  const { data } = await api.patch<Teacher>(`/teachers/${id}`, payload)
  return data
}

export async function deleteTeacher(id: string): Promise<void> {
  await api.delete(`/teachers/${id}`)
}
