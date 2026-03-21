import axios from "axios"

import { clearAuthToken, getAuthToken } from "@/lib/auth/auth-storage"

const baseURL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001"

export const api = axios.create({
  baseURL,
  headers: { "Content-Type": "application/json" },
  timeout: 15_000,
})

api.interceptors.request.use((config) => {
  const token = getAuthToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err: unknown) => {
    const status = axios.isAxiosError(err) ? err.response?.status : undefined
    if (status === 401 && typeof window !== "undefined") {
      clearAuthToken()
      if (!window.location.pathname.startsWith("/login")) {
        window.location.assign("/login")
      }
    }
    return Promise.reject(err)
  }
)
