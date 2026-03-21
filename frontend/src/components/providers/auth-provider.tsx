"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"

import { fetchMe, loginRequest, patchMyPhoto } from "@/lib/auth/api"
import { clearAuthToken, getAuthToken, setAuthToken } from "@/lib/auth/auth-storage"
import type { AuthUser } from "@/lib/auth/types"

type AuthContextValue = {
  user: AuthUser | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  /** `photoUrl` ruta `/uploads/…` o "" para quitar */
  updateMyPhoto: (photoUrl: string) => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)

  const logout = useCallback(() => {
    clearAuthToken()
    setUser(null)
  }, [])

  useEffect(() => {
    const token = getAuthToken()
    if (!token) {
      setLoading(false)
      return
    }
    let cancelled = false
    void (async () => {
      try {
        const me = await fetchMe()
        if (!cancelled) setUser(me)
      } catch {
        if (!cancelled) {
          clearAuthToken()
          setUser(null)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const res = await loginRequest(email, password)
    setAuthToken(res.accessToken)
    setUser(res.user)
  }, [])

  const updateMyPhoto = useCallback(async (photoUrl: string) => {
    const me = await patchMyPhoto(photoUrl)
    setUser(me)
  }, [])

  const value = useMemo(
    () => ({ user, loading, login, logout, updateMyPhoto }),
    [user, loading, login, logout, updateMyPhoto]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error("useAuth debe usarse dentro de AuthProvider")
  }
  return ctx
}
