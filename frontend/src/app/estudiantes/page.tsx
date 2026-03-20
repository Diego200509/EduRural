import Link from "next/link"

import { Button } from "@/components/ui/button"
import { StudentRegistration } from "@/components/students/student-registration"

export default function EstudiantesPage() {
  return (
    <>
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <nav className="flex items-center gap-2 text-sm">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/">Inicio</Link>
            </Button>
            <span className="text-muted-foreground">/</span>
            <span className="font-medium">Estudiantes</span>
          </nav>
        </div>
      </header>
      <StudentRegistration />
    </>
  )
}
