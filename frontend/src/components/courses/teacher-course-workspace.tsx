"use client"

import { ArrowLeft, BookOpen, RefreshCw, School, Users } from "lucide-react"
import Link from "next/link"
import { useCallback, useEffect, useMemo, useState } from "react"

import { TeacherCourseAttendanceSection } from "@/components/courses/teacher-course-attendance-section"
import { WeeklySchedulePreview } from "@/components/courses/weekly-schedule-preview"
import { PageIntro } from "@/components/layout/page-intro"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { SearchInput } from "@/components/ui/search-input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatApiMessage } from "@/lib/api/errors"
import { cloneWeeklySchedule } from "@/lib/course-schedule"
import { fetchCourse } from "@/lib/courses/api"
import type { Course } from "@/lib/courses/types"
import { institutionLabel } from "@/lib/institutions"
import { fetchStudents } from "@/lib/students/api"
import type { Student } from "@/lib/students/types"

type Props = {
  courseId: string
}

function studentIdsSet(course: Course | null): Set<string> {
  const out = new Set<string>()
  for (const id of course?.studentIds ?? []) {
    out.add(String(id))
  }
  return out
}

export function TeacherCourseWorkspace({ courseId }: Props) {
  const [course, setCourse] = useState<Course | null>(null)
  const [students, setStudents] = useState<Student[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState("")

  const load = useCallback(async () => {
    setError(null)
    setLoading(true)
    try {
      const [c, list] = await Promise.all([
        fetchCourse(courseId),
        fetchStudents(),
      ])
      setCourse(c)
      setStudents(list)
    } catch (e) {
      setCourse(null)
      setStudents([])
      setError(formatApiMessage(e))
    } finally {
      setLoading(false)
    }
  }, [courseId])

  useEffect(() => {
    void load()
  }, [load])

  const idSet = useMemo(() => studentIdsSet(course), [course])

  const courseStudents = useMemo(() => {
    const inCourse = students.filter((s) => idSet.has(String(s._id)))
    return [...inCourse].sort((a, b) => {
      const ln = a.lastName.localeCompare(b.lastName, "es")
      if (ln !== 0) return ln
      return a.firstName.localeCompare(b.firstName, "es")
    })
  }, [students, idSet])

  const filteredStudents = useMemo(() => {
    if (!search.trim()) return courseStudents
    const q = search.toLowerCase().trim()
    return courseStudents.filter(
      (s) =>
        s.firstName.toLowerCase().includes(q) ||
        s.lastName.toLowerCase().includes(q) ||
        s.documentId.toLowerCase().includes(q)
    )
  }, [courseStudents, search])

  const schedule = useMemo(
    () => cloneWeeklySchedule(course?.weeklySchedule),
    [course?.weeklySchedule]
  )

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-3 py-8 sm:px-4 sm:py-10">
      <div className="flex flex-col gap-3">
        <Button variant="ghost" size="sm" className="w-fit gap-2 px-0" asChild>
          <Link href="/mis-cursos">
            <ArrowLeft className="size-4" />
            Volver a mis cursos
          </Link>
        </Button>
        {loading ? (
          <p className="text-muted-foreground text-sm">Cargando curso…</p>
        ) : error ? (
          <Card>
            <CardHeader>
              <CardTitle>No se pudo cargar el curso</CardTitle>
              <CardDescription>{error}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="secondary">
                <Link href="/mis-cursos">Ir a mis cursos</Link>
              </Button>
            </CardContent>
          </Card>
        ) : course ? (
          <>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <PageIntro
                title={course.name}
                description={`${institutionLabel(course.institution)} · Grupo ${course.grade} · ${course.section}. Aquí ves el horario, la lista del curso y registras asistencia.`}
              />
              <Button
                variant="outline"
                className="gap-2"
                onClick={() => void load()}
                disabled={loading}
              >
                <RefreshCw
                  className={loading ? "size-4 animate-spin" : "size-4"}
                />
                Actualizar
              </Button>
            </div>

            <Card className="border-border/80 shadow-sm ring-1 ring-border/50">
              <CardHeader className="flex flex-row items-start gap-3 space-y-0">
                <span className="bg-primary/12 text-primary flex size-11 shrink-0 items-center justify-center rounded-xl">
                  <BookOpen className="size-5" />
                </span>
                <div className="min-w-0">
                  <CardTitle className="text-base">Resumen</CardTitle>
                  <CardDescription className="mt-1 flex items-center gap-1.5">
                    <School className="size-3.5 shrink-0" />
                    {institutionLabel(course.institution)}
                  </CardDescription>
                </div>
              </CardHeader>
            </Card>

            <WeeklySchedulePreview
              schedule={schedule}
              title="Horario semanal (lunes a viernes)"
              emptyHint="Este curso aún no tiene franjas definidas. Pide al administrador que configure el horario en el curso."
            />

            <Card className="overflow-hidden shadow-md ring-1 ring-border/60">
              <CardHeader className="border-border/60 flex flex-col gap-4 border-b bg-gradient-to-r from-muted/30 to-transparent sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <span className="bg-muted text-muted-foreground flex size-10 shrink-0 items-center justify-center rounded-xl">
                    <Users className="size-5" />
                  </span>
                  <div>
                    <CardTitle>Estudiantes del curso</CardTitle>
                    <CardDescription>
                      {courseStudents.length} matriculado
                      {courseStudents.length === 1 ? "" : "s"}. Busca por nombre o
                      cédula.
                    </CardDescription>
                  </div>
                </div>
                <SearchInput
                  placeholder="Buscar…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full sm:max-w-xs"
                  aria-label="Buscar estudiantes del curso"
                />
              </CardHeader>
              <CardContent className="pt-6">
                {courseStudents.length === 0 ? (
                  <p className="text-muted-foreground text-sm">
                    No hay estudiantes asignados a este curso. El administrador
                    puede matricularlos desde la gestión de cursos.
                  </p>
                ) : (
                  <div className="rounded-xl ring-1 ring-border/60 overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/40 hover:bg-muted/40">
                          <TableHead>Cédula</TableHead>
                          <TableHead>Nombre</TableHead>
                          <TableHead className="hidden sm:table-cell">
                            Tel. tutor
                          </TableHead>
                          <TableHead className="hidden md:table-cell">
                            Comunidad
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredStudents.map((s) => (
                          <TableRow
                            key={s._id}
                            className="transition-colors hover:bg-muted/30"
                          >
                            <TableCell className="text-muted-foreground tabular-nums">
                              {s.documentId}
                            </TableCell>
                            <TableCell className="font-medium">
                              {s.firstName} {s.lastName}
                            </TableCell>
                            <TableCell className="text-muted-foreground hidden sm:table-cell">
                              {s.guardianPhone ?? "—"}
                            </TableCell>
                            <TableCell className="text-muted-foreground hidden max-w-[200px] truncate md:table-cell">
                              {s.community ?? "—"}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>

            <TeacherCourseAttendanceSection
              courseId={courseId}
              course={course}
              students={courseStudents}
            />
          </>
        ) : null}
      </div>
    </div>
  )
}
