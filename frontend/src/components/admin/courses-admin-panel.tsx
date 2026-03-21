"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { BookOpen, RefreshCw, UserCog } from "lucide-react"
import { useCallback, useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"

import { PageIntro } from "@/components/layout/page-intro"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatApiMessage } from "@/lib/api/errors"
import {
  assignTeachersToCourse,
  createCourse,
  fetchCourses,
} from "@/lib/courses/api"
import type { Course, TeacherRef } from "@/lib/courses/types"
import { fetchTeachers } from "@/lib/teachers/api"
import type { Teacher } from "@/lib/teachers/types"

const courseSchema = z.object({
  name: z.string().min(1, "Nombre del curso"),
  grade: z.string().min(1, "Grado"),
  section: z.string().min(1, "Paralelo"),
  schoolName: z.string().min(1, "Institución"),
})

type CourseForm = z.infer<typeof courseSchema>

function teacherName(t: TeacherRef | string): string {
  if (typeof t === "string") return t
  return `${t.firstName} ${t.lastName}`
}

export function CoursesAdminPanel() {
  const [courses, setCourses] = useState<Course[]>([])
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [assignCourse, setAssignCourse] = useState<Course | null>(null)
  const [selectedTeacherIds, setSelectedTeacherIds] = useState<string[]>([])
  const [createError, setCreateError] = useState<string | null>(null)
  const [assignError, setAssignError] = useState<string | null>(null)
  const [assignLoading, setAssignLoading] = useState(false)

  const load = useCallback(async () => {
    setError(null)
    setLoading(true)
    try {
      const [c, t] = await Promise.all([fetchCourses(), fetchTeachers()])
      setCourses(c)
      setTeachers(t)
    } catch (e) {
      setError(formatApiMessage(e))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const form = useForm<CourseForm>({
    resolver: zodResolver(courseSchema),
    defaultValues: {
      name: "",
      grade: "",
      section: "",
      schoolName: "",
    },
  })

  async function onCreate(values: CourseForm) {
    setCreateError(null)
    try {
      const created = await createCourse(values)
      setCourses((prev) => [created, ...prev])
      form.reset()
      setCreateOpen(false)
    } catch (e) {
      setCreateError(formatApiMessage(e))
    }
  }

  function openAssign(c: Course) {
    setAssignCourse(c)
    const ids = (c.teacherIds ?? [])
      .map((x) => (typeof x === "string" ? x : x._id))
      .filter(Boolean)
    setSelectedTeacherIds(ids)
    setAssignError(null)
  }

  function toggleTeacher(id: string) {
    setSelectedTeacherIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  async function saveAssign() {
    if (!assignCourse) return
    setAssignLoading(true)
    setAssignError(null)
    try {
      const updated = await assignTeachersToCourse(
        assignCourse._id,
        selectedTeacherIds
      )
      setCourses((prev) =>
        prev.map((c) => (c._id === updated._id ? updated : c))
      )
      setAssignCourse(null)
    } catch (e) {
      setAssignError(formatApiMessage(e))
    } finally {
      setAssignLoading(false)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-3 py-8 sm:px-4 sm:py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <PageIntro
          title="Cursos"
          description="Crea cursos por grado y paralelo, y asigna uno o varios docentes a cada uno. Los estudiantes se vinculan a un curso al registrarlos."
        />
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => void load()}
            disabled={loading}
          >
            <RefreshCw className={loading ? "size-4 animate-spin" : "size-4"} />
            Actualizar
          </Button>
          <Button className="gap-2 shadow-md" onClick={() => setCreateOpen(true)}>
            <BookOpen className="size-5" />
            Nuevo curso
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden shadow-md ring-1 ring-border/60">
        <CardHeader className="border-border/60 border-b bg-muted/20">
          <CardTitle>Cursos</CardTitle>
          <CardDescription>
            Asignación de docentes y datos de cada grupo.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          {loading ? (
            <p className="text-muted-foreground text-sm">Cargando…</p>
          ) : error ? (
            <p className="text-destructive text-sm" role="alert">
              {error}
            </p>
          ) : courses.length === 0 ? (
            <p className="text-muted-foreground text-sm">No hay cursos aún.</p>
          ) : (
            <div className="rounded-xl ring-1 ring-border/60 overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40 hover:bg-muted/40">
                    <TableHead>Curso</TableHead>
                    <TableHead>Grado · Paralelo</TableHead>
                    <TableHead>Institución</TableHead>
                    <TableHead>Docentes</TableHead>
                    <TableHead className="w-[120px]" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {courses.map((c) => (
                    <TableRow key={c._id}>
                      <TableCell className="font-medium">{c.name}</TableCell>
                      <TableCell>
                        {c.grade} · {c.section}
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate">
                        {c.schoolName}
                      </TableCell>
                      <TableCell className="text-muted-foreground max-w-[220px] text-sm">
                        {(c.teacherIds ?? []).length
                          ? (c.teacherIds as (TeacherRef | string)[])
                              .map((t) => teacherName(t))
                              .join(", ")
                          : "Sin asignar"}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-1"
                          onClick={() => openAssign(c)}
                        >
                          <UserCog className="size-4" />
                          Docentes
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Nuevo curso</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onCreate)}
              className="flex flex-col gap-4"
            >
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nombre</FormLabel>
                    <FormControl>
                      <Input placeholder="Ej. 9° A mañana" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="grade"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Grado</FormLabel>
                      <FormControl>
                        <Input placeholder="9°" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="section"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Paralelo</FormLabel>
                      <FormControl>
                        <Input placeholder="A" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="schoolName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Institución</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {createError ? (
                <p className="text-destructive text-sm" role="alert">
                  {createError}
                </p>
              ) : null}
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCreateOpen(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting ? "Guardando…" : "Crear"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!assignCourse}
        onOpenChange={(o) => !o && setAssignCourse(null)}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Docentes del curso</DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground text-sm">
            {assignCourse ? (
              <>
                <span className="text-foreground font-medium">
                  {assignCourse.name}
                </span>{" "}
                — marca qué profesores imparten este curso.
              </>
            ) : null}
          </p>
          <ul className="max-h-[50vh] space-y-2 overflow-y-auto pr-1">
            {teachers.map((t) => (
              <li
                key={t._id}
                className="border-border/60 flex items-center gap-3 rounded-lg border px-3 py-2"
              >
                <input
                  id={`t-${t._id}`}
                  type="checkbox"
                  className="border-input size-4 shrink-0 rounded border"
                  checked={selectedTeacherIds.includes(t._id)}
                  onChange={() => toggleTeacher(t._id)}
                />
                <label
                  htmlFor={`t-${t._id}`}
                  className="flex-1 cursor-pointer text-sm"
                >
                  <span className="font-medium">
                    {t.firstName} {t.lastName}
                  </span>
                  <span className="text-muted-foreground block text-xs">
                    {typeof t.userId === "object" && t.userId?.email
                      ? t.userId.email
                      : ""}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          {assignError ? (
            <p className="text-destructive text-sm" role="alert">
              {assignError}
            </p>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignCourse(null)}>
              Cerrar
            </Button>
            <Button onClick={() => void saveAssign()} disabled={assignLoading}>
              {assignLoading ? "Guardando…" : "Guardar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
