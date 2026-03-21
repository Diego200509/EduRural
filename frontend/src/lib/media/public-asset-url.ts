const API_BASE =
  typeof process !== "undefined" && process.env.NEXT_PUBLIC_API_URL
    ? process.env.NEXT_PUBLIC_API_URL.replace(/\/$/, "")
    : "http://localhost:3001"

/**
 * Convierte una ruta del backend (`/uploads/…`) en URL absoluta para `<img src>`.
 */
export function publicAssetUrl(
  path: string | null | undefined
): string | undefined {
  if (path == null) return undefined
  const p = path.trim()
  if (!p) return undefined
  if (p.startsWith("http://") || p.startsWith("https://")) return p
  if (!p.startsWith("/")) return `${API_BASE}/${p}`
  return `${API_BASE}${p}`
}
