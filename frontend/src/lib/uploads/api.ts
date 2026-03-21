import axios from "axios"

import { getAuthToken } from "@/lib/auth/auth-storage"

const baseURL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "http://localhost:3001"

/** Sube una imagen al servidor y devuelve la ruta pública guardada. */
export async function uploadPublicImage(file: File): Promise<string> {
  const token = getAuthToken()
  const form = new FormData()
  form.append("file", file)
  const { data } = await axios.post<{ url: string }>(
    `${baseURL}/uploads/image`,
    form,
    {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      timeout: 60_000,
    }
  )
  return data.url
}
