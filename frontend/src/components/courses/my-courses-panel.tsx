"use client"

import { BookOpen, RefreshCw, School } from "lucide-react"
import Link from "next/link"
import { useCallback, useEffect, useState } from "react"

import { PageIntro } from "@/components/layout/page-intro"
import { useAuth } from "@/components/providers/auth-provider"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { formatApiMessage } from "@/lib/api/errors"
import { fetchCourses } from "@/lib/courses/api"
import type { Course, TeacherRef } from "@/lib/courses/types"
import { institutionLabel } from "@/lib/institutions"

function teacherName(t: TeacherRef | string): string {
  if (typeof t === "string") return t
  return `${t.firstName} ${t.lastName}`
}

export function MyCoursesPanel() {
  const { user } = useAuth()
  const [courses, setCourses] = useState<Course[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setError(null)
    setLoading(true)
    try {
      const data = await fetchCourses()
      setCourses(data)
    } catch (e) {
      setError(formatApiMessage(e))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  if (user?.role === "admin") {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-12">
        <Card>
          <CardHeader>
            <CardTitle>Gestión de cursos</CardTitle>
            <CardDescription>
              Como administrador, crea y asigna docentes desde{" "}
              <Link href="/admin/cursos" className="text-primary font-medium hover:underline">
                Cursos
              </Link>{" "}
              en el menú principal.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-3 py-8 sm:px-4 sm:py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <PageIntro
          title="Mis cursos"
          description="Grupos donde figuras como docente. Los estudiantes y la asistencia se filtran automáticamente a estos cursos."
        />
        <Button
          variant="outline"
          className="gap-2"
          onClick={() => void load()}
          disabled={loading}
        >
          <RefreshCw className={loading ? "size-4 animate-spin" : "size-4"} />
          Actualizar
        </Button>
      </div>

      {loading ? (
        <p className="text-muted-foreground text-sm">Cargando…</p>
      ) : error ? (
        <p className="text-destructive text-sm" role="alert">
          {error}
        </p>
      ) : courses.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-muted-foreground text-sm">
              Aún no tienes cursos asignados. Pide al administrador que te
              vincule en la sección de cursos.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {courses.map((c) => (
            <Card
              key={c._id}
              className="border-border/80 shadow-sm ring-1 ring-border/50 transition-shadow hover:shadow-md"
            >
              <CardHeader className="flex flex-row items-start gap-3 space-y-0">
                <span className="bg-primary/12 text-primary flex size-11 shrink-0 items-center justify-center rounded-xl">
                  <BookOpen className="size-5" />
                </span>
                <div className="min-w-0">
                  <CardTitle className="text-lg leading-tight">{c.name}</CardTitle>
                  <CardDescription className="mt-1 flex items-center gap-1.5">
                    <School className="size-3.5 shrink-0" />
                    {institutionLabel(c.institution)}
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="text-muted-foreground space-y-2 text-sm">
                <p>
                  <span className="text-foreground font-medium">Grupo:</span>{" "}
                  {c.grade} · {c.section}
                </p>
                {(c.teacherIds?.length ?? 0) > 0 ? (
                  <p>
                    <span className="text-foreground font-medium">
                      Co-docentes:
                    </span>{" "}
                    {(c.teacherIds as (TeacherRef | string)[])
                      .map((t) => teacherName(t))
                      .join(", ")}
                  </p>
                ) : null}
                <Button variant="secondary" size="sm" className="mt-2" asChild>
                  <Link href={`/mis-cursos/${c._id}`}>
                    Abrir curso (estudiantes y asistencia)
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
