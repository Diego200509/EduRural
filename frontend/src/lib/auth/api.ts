import { api } from "@/lib/api/client"
import type { AuthUser, LoginResponse } from "@/lib/auth/types"

export async function loginRequest(
  email: string,
  password: string
): Promise<LoginResponse> {
  const { data } = await api.post<LoginResponse>("/auth/login", {
    email,
    password,
  })
  return data
}

export async function fetchMe(): Promise<AuthUser> {
  const { data } = await api.get<AuthUser>("/auth/me")
  return data
}

export async function patchMyPhoto(photoUrl: string): Promise<AuthUser> {
  const { data } = await api.patch<AuthUser>("/auth/me", { photoUrl })
  return data
}
