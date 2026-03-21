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
import { publicAssetUrl } from "@/lib/media/public-asset-url"
import { cn } from "@/lib/utils"

function teacherName(t: TeacherRef | string): string {
  if (typeof t === "string") return t
  return `${t.firstName} ${t.lastName}`
}

function CourseCardCoverImage({
  coverImageUrl,
}: {
  coverImageUrl: string | undefined
}) {
  const src = publicAssetUrl(coverImageUrl?.trim() || undefined)
  return (
    <div className="relative h-full min-h-[11rem] w-full sm:min-h-[220px]">
      {src ? (
        <img
          src={src}
          alt=""
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        <div className="bg-primary/10 text-primary absolute inset-0 flex items-center justify-center">
          <BookOpen className="size-12 opacity-75 sm:size-14" aria-hidden />
        </div>
      )}
      {/* Móvil: fundido superior hacia el texto de arriba */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-20 bg-gradient-to-b from-card to-transparent sm:hidden"
        aria-hidden
      />
      {/* Escritorio: desvanecido desde la izquierda (hacia la zona de texto) */}
      <div
        className={cn(
          "pointer-events-none absolute inset-0 z-[1] hidden bg-gradient-to-r sm:block",
          "from-card from-0% via-card/50 via-[22%] to-transparent to-[68%]"
        )}
        aria-hidden
      />
    </div>
  )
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
              className="border-border/80 overflow-hidden shadow-sm ring-1 ring-border/50 transition-shadow hover:shadow-md"
            >
              <div className="flex min-h-[220px] flex-col sm:flex-row sm:items-stretch">
                <div className="bg-card relative z-[2] flex min-w-0 w-full flex-col p-6 sm:basis-[40%] sm:flex-shrink-0 sm:py-6 sm:pr-3 sm:pl-6">
                  <div className="space-y-0">
                    <CardTitle className="text-lg leading-tight">{c.name}</CardTitle>
                    <CardDescription className="mt-1 flex items-center gap-1.5">
                      <School className="size-3.5 shrink-0" />
                      {institutionLabel(c.institution)}
                    </CardDescription>
                  </div>
                  <div className="text-muted-foreground mt-4 space-y-2 text-sm">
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
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="mt-5 w-fit max-w-full shrink-0 sm:mt-auto"
                    asChild
                  >
                    <Link href={`/mis-cursos/${c._id}`}>Abrir curso</Link>
                  </Button>
                </div>
                <div className="relative -mt-px min-h-[11rem] w-full min-w-0 flex-1 self-stretch sm:-ml-12 sm:mt-0 sm:min-h-[220px] md:-ml-16">
                  <CourseCardCoverImage coverImageUrl={c.coverImageUrl} />
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
