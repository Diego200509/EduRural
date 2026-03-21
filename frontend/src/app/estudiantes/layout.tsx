import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Estudiantes | EduRural",
  description: "Registro y listado de estudiantes",
}

export default function EstudiantesLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children
}
