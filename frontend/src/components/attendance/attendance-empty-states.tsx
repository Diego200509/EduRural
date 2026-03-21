"use client"

import Link from "next/link"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
} from "@/components/ui/card"
import type { Course } from "@/lib/courses/types"

type Props = {
  studentsLoading: boolean
  studentsCount: number
  coursesLoading: boolean
  courses: Course[]
}

export function AttendanceEmptyStates({
  studentsLoading,
  studentsCount,
  coursesLoading,
  courses,
}: Props) {
  const noStudents = !studentsLoading && studentsCount === 0
  const noEnrollments =
    !coursesLoading &&
    studentsCount > 0 &&
    !courses.some((c) => (c.studentIds?.length ?? 0) > 0)

  return (
    <>
      {noStudents ? (
        <Card className="border-dashed border-amber-500/30 bg-amber-500/5">
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center sm:flex-row sm:text-left">
            <p className="text-muted-foreground text-sm">
              Para tomar asistencia necesitas al menos un estudiante en el
              sistema.
            </p>
            <Button variant="secondary" asChild>
              <Link href="/estudiantes">Ir a estudiantes</Link>
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {noEnrollments ? (
        <Card className="border-dashed border-amber-500/30 bg-amber-500/5">
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center sm:flex-row sm:text-left">
            <p className="text-muted-foreground text-sm">
              Matricula estudiantes en al menos un curso para poder registrar
              asistencia por grupo.
            </p>
            <Button variant="secondary" asChild>
              <Link href="/admin/cursos">Ir a cursos</Link>
            </Button>
          </CardContent>
        </Card>
      ) : null}
    </>
  )
}
