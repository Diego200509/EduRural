import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Asistencia | EduRural",
  description: "Registro y consulta de asistencia",
}

export default function AsistenciaLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children
}
