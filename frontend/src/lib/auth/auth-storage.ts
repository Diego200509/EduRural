const TOKEN_KEY = "edurural_token"
const COOKIE_NAME = "edurural_token"
const MAX_AGE_SEC = 60 * 60 * 24 * 7

export function setAuthToken(token: string): void {
  if (typeof window === "undefined") return
  localStorage.setItem(TOKEN_KEY, token)
  document.cookie = `${COOKIE_NAME}=${encodeURIComponent(token)}; path=/; max-age=${MAX_AGE_SEC}; SameSite=Lax`
}

export function clearAuthToken(): void {
  if (typeof window === "undefined") return
  localStorage.removeItem(TOKEN_KEY)
  document.cookie = `${COOKIE_NAME}=; path=/; max-age=0`
}

function tokenFromCookie(): string | null {
  if (typeof document === "undefined") return null
  const parts = `; ${document.cookie}`.split(`; ${COOKIE_NAME}=`)
  if (parts.length < 2) return null
  const rest = parts.pop() ?? ""
  return decodeURIComponent(rest.split(";").shift() ?? "") || null
}

/** Token para el cliente: localStorage primero, luego cookie (p. ej. otra pestaña). */
export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null
  const fromLs = localStorage.getItem(TOKEN_KEY)
  if (fromLs) return fromLs
  const fromCookie = tokenFromCookie()
  if (fromCookie) {
    localStorage.setItem(TOKEN_KEY, fromCookie)
  }
  return fromCookie
}
