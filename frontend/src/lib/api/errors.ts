import { isAxiosError } from "axios"

export function formatApiMessage(err: unknown): string {
  if (isAxiosError(err)) {
    const data = err.response?.data as
      | { message?: string | string[] }
      | undefined
    if (Array.isArray(data?.message)) return data.message.join(" ")
    if (typeof data?.message === "string") return data.message
    return err.message || "Error al comunicarse con el servidor"
  }
  return "Ocurrió un error inesperado"
}
