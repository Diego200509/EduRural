"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import {
  BookOpen,
  MoreHorizontal,
  Pencil,
  RefreshCw,
  UserCog,
  Users,
} from "lucide-react"
import { useCallback, useEffect, useMemo, useState } from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"

import { PageIntro } from "@/components/layout/page-intro"
import { OptionalImageUpload } from "@/components/media/optional-image-upload"
import { SelectAllVisibleRow } from "@/components/shared/select-all-visible-row"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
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
  DialogDescription,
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
import { WeeklyScheduleEditor } from "@/components/courses/weekly-schedule-editor"
import { WeeklySchedulePreview } from "@/components/courses/weekly-schedule-preview"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/native-select"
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
import { cloneWeeklySchedule, emptyWeeklySchedule } from "@/lib/course-schedule"
import {
  assignStudentsToCourse,
  assignTeachersToCourse,
  createCourse,
  fetchCourses,
  updateCourse,
} from "@/lib/courses/api"
import type { Course, TeacherRef, WeeklySchedule } from "@/lib/courses/types"
import {
  DEFAULT_SCHOOL_INSTITUTION,
  SCHOOL_INSTITUTIONS,
  institutionLabel,
} from "@/lib/institutions"
import { fetchTeachers } from "@/lib/teachers/api"
import type { Teacher } from "@/lib/teachers/types"
import { fetchStudents } from "@/lib/students/api"
import type { Student } from "@/lib/students/types"

const courseSchema = z.object({
  name: z.string().min(1, "Nombre del curso"),
  grade: z.string().min(1, "Grado"),
  section: z.string().min(1, "Paralelo"),
  institution: z
    .string()
    .refine(
      (v) => (SCHOOL_INSTITUTIONS as readonly string[]).includes(v),
      "Elige una institución"
    ),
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
  const [courseModalOpen, setCourseModalOpen] = useState(false)
  const [editingCourse, setEditingCourse] = useState<Course | null>(null)
  const [scheduleDraft, setScheduleDraft] = useState<WeeklySchedule>(() =>
    emptyWeeklySchedule()
  )
  const [assignCourse, setAssignCourse] = useState<Course | null>(null)
  const [selectedTeacherIds, setSelectedTeacherIds] = useState<string[]>([])
  const [createError, setCreateError] = useState<string | null>(null)
  const [assignError, setAssignError] = useState<string | null>(null)
  const [assignLoading, setAssignLoading] = useState(false)
  const [enrollCourse, setEnrollCourse] = useState<Course | null>(null)
  const [allStudents, setAllStudents] = useState<Student[]>([])
  const [enrollSearch, setEnrollSearch] = useState("")
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([])
  const [enrollError, setEnrollError] = useState<string | null>(null)
  const [enrollLoading, setEnrollLoading] = useState(false)
  const [studentsLoadLoading, setStudentsLoadLoading] = useState(false)
  const [courseCoverUrl, setCourseCoverUrl] = useState<string | undefined>()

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
      institution: DEFAULT_SCHOOL_INSTITUTION,
    },
  })

  function openNewCourseModal() {
    setEditingCourse(null)
    setScheduleDraft(emptyWeeklySchedule())
    setCourseCoverUrl(undefined)
    form.reset({
      name: "",
      grade: "",
      section: "",
      institution: DEFAULT_SCHOOL_INSTITUTION,
    })
    setCreateError(null)
    setCourseModalOpen(true)
  }

  function openEditCourseModal(c: Course) {
    setEditingCourse(c)
    setScheduleDraft(cloneWeeklySchedule(c.weeklySchedule))
    setCourseCoverUrl(c.coverImageUrl?.trim() || undefined)
    form.reset({
      name: c.name,
      grade: c.grade,
      section: c.section,
      institution: c.institution || DEFAULT_SCHOOL_INSTITUTION,
    })
    setCreateError(null)
    setCourseModalOpen(true)
  }

  async function onSaveCourse(values: CourseForm) {
    setCreateError(null)
    try {
      const payload = {
        name: values.name,
        grade: values.grade,
        section: values.section,
        institution: values.institution,
        weeklySchedule: scheduleDraft,
        ...(editingCourse
          ? { coverImageUrl: courseCoverUrl?.trim() ?? "" }
          : {
              coverImageUrl: courseCoverUrl?.trim() || undefined,
            }),
      }
      if (editingCourse) {
        const updated = await updateCourse(editingCourse._id, payload)
        setCourses((prev) =>
          prev.map((c) => (c._id === updated._id ? updated : c))
        )
      } else {
        const created = await createCourse(payload)
        setCourses((prev) => [created, ...prev])
      }
      form.reset()
      setScheduleDraft(emptyWeeklySchedule())
      setEditingCourse(null)
      setCourseModalOpen(false)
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

  async function openEnroll(c: Course) {
    setEnrollCourse(c)
    setEnrollSearch("")
    setEnrollError(null)
    const ids = (c.studentIds ?? []).map(String)
    setSelectedStudentIds(ids)
    setStudentsLoadLoading(true)
    try {
      const list = await fetchStudents()
      setAllStudents(list)
    } catch {
      setAllStudents([])
      setEnrollError("No se pudo cargar el listado de estudiantes")
    } finally {
      setStudentsLoadLoading(false)
    }
  }

  function toggleStudentEnrollment(id: string) {
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  const filteredStudentsForEnroll = useMemo(() => {
    const q = enrollSearch.trim().toLowerCase()
    if (!q) return allStudents
    return allStudents.filter(
      (s) =>
        s.documentId.toLowerCase().includes(q) ||
        s.firstName.toLowerCase().includes(q) ||
        s.lastName.toLowerCase().includes(q)
    )
  }, [allStudents, enrollSearch])

  const enrollVisibleIds = useMemo(
    () => filteredStudentsForEnroll.map((s) => String(s._id)),
    [filteredStudentsForEnroll]
  )

  function toggleEnrollSelectAllVisible() {
    const allOn =
      enrollVisibleIds.length > 0 &&
      enrollVisibleIds.every((id) => selectedStudentIds.includes(id))
    if (allOn) {
      setSelectedStudentIds((prev) =>
        prev.filter((id) => !enrollVisibleIds.includes(id))
      )
    } else {
      setSelectedStudentIds((prev) => [
        ...new Set([...prev, ...enrollVisibleIds]),
      ])
    }
  }

  async function saveEnroll() {
    if (!enrollCourse) return
    setEnrollLoading(true)
    setEnrollError(null)
    try {
      const updated = await assignStudentsToCourse(
        enrollCourse._id,
        selectedStudentIds
      )
      setCourses((prev) =>
        prev.map((c) => (c._id === updated._id ? updated : c))
      )
      setEnrollCourse(null)
    } catch (e) {
      setEnrollError(formatApiMessage(e))
    } finally {
      setEnrollLoading(false)
    }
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
          description="Crea cursos por grado y paralelo, asigna docentes y matricula estudiantes en cada curso. Un estudiante puede pertenecer a varios cursos."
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
          <Button className="gap-2 shadow-md" onClick={openNewCourseModal}>
            <BookOpen className="size-5" />
            Nuevo curso
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden shadow-md ring-1 ring-border/60">
        <CardHeader className="border-border/60 border-b bg-muted/20">
          <CardTitle>Cursos</CardTitle>
          <CardDescription>
            Docentes, matrícula de estudiantes y datos de cada grupo.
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
                    <TableHead className="text-center">Estudiantes</TableHead>
                    <TableHead className="w-12 text-right">
                      <span className="sr-only">Acciones</span>
                    </TableHead>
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
                        {institutionLabel(c.institution)}
                      </TableCell>
                      <TableCell className="text-muted-foreground max-w-[220px] text-sm">
                        {(c.teacherIds ?? []).length
                          ? (c.teacherIds as (TeacherRef | string)[])
                              .map((t) => teacherName(t))
                              .join(", ")
                          : "Sin asignar"}
                      </TableCell>
                      <TableCell className="text-center tabular-nums">
                        {(c.studentIds ?? []).length}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              className="h-8 w-8 shrink-0"
                              aria-label={`Acciones: ${c.name}`}
                            >
                              <MoreHorizontal className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-44">
                            <DropdownMenuItem
                              onClick={() => openEditCourseModal(c)}
                            >
                              <Pencil className="mr-2 size-4" />
                              Editar
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => void openEnroll(c)}
                            >
                              <Users className="mr-2 size-4" />
                              Matricular
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openAssign(c)}>
                              <UserCog className="mr-2 size-4" />
                              Docentes
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={courseModalOpen}
        onOpenChange={(open) => {
          setCourseModalOpen(open)
          if (!open) {
            setEditingCourse(null)
            setScheduleDraft(emptyWeeklySchedule())
            setCourseCoverUrl(undefined)
            form.reset({
              name: "",
              grade: "",
              section: "",
              institution: DEFAULT_SCHOOL_INSTITUTION,
            })
            setCreateError(null)
          }
        }}
      >
        <DialogContent className="flex max-h-[min(92dvh,880px)] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg md:max-w-2xl">
          <DialogHeader className="border-border/60 shrink-0 border-b px-6 py-4">
            <DialogTitle>
              {editingCourse ? "Editar curso" : "Nuevo curso"}
            </DialogTitle>
            <DialogDescription className="sr-only">
              {editingCourse
                ? "Modifica nombre, grado, paralelo, institución y horario entre semana del curso."
                : "Completa los datos del curso, elige la institución y define el horario de lunes a viernes."}
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSaveCourse)}
              className="flex min-h-0 flex-1 flex-col overflow-hidden"
            >
              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-4">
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
                name="institution"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Institución</FormLabel>
                    <FormControl>
                      <NativeSelect {...field}>
                        {SCHOOL_INSTITUTIONS.map((code) => (
                          <option key={code} value={code}>
                            {institutionLabel(code)}
                          </option>
                        ))}
                      </NativeSelect>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <OptionalImageUpload
                label="Imagen del curso (opcional)"
                value={courseCoverUrl}
                onChange={setCourseCoverUrl}
                previewName={form.watch("name") || "Curso"}
                shape="rounded"
                previewSize="md"
              />
              <div>
                <p className="mb-2 text-sm font-medium">Horario entre semana</p>
                <WeeklyScheduleEditor
                  value={scheduleDraft}
                  onChange={setScheduleDraft}
                />
              </div>
              <WeeklySchedulePreview schedule={scheduleDraft} />
              {createError ? (
                <p className="text-destructive text-sm" role="alert">
                  {createError}
                </p>
              ) : null}
              </div>
              <DialogFooter className="border-border/60 bg-muted/30 shrink-0 border-t px-6 py-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCourseModalOpen(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting
                    ? "Guardando…"
                    : editingCourse
                      ? "Guardar cambios"
                      : "Crear"}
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
            <DialogDescription className="sr-only">
              Selecciona qué profesores imparten este curso.
            </DialogDescription>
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

      <Dialog
        open={!!enrollCourse}
        onOpenChange={(o) => !o && setEnrollCourse(null)}
      >
        <DialogContent className="flex max-h-[min(92dvh,880px)] min-h-0 flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
          <DialogHeader className="border-border/60 shrink-0 border-b px-6 py-4">
            <DialogTitle>Matricular estudiantes</DialogTitle>
            <DialogDescription className="sr-only">
              Marca los estudiantes que pertenecen a este curso.
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-4">
            <p className="text-muted-foreground mb-4 text-sm">
              {enrollCourse ? (
                <>
                  <span className="text-foreground font-medium">
                    {enrollCourse.name}
                  </span>{" "}
                  — marca los estudiantes que pertenecen a este curso. Pueden
                  estar en varios cursos a la vez.
                </>
              ) : null}
            </p>
            <SearchInput
              placeholder="Buscar por cédula o nombre…"
              value={enrollSearch}
              onChange={(e) => setEnrollSearch(e.target.value)}
              disabled={studentsLoadLoading}
              className="mb-2"
            />
            <div className="mb-3">
              <SelectAllVisibleRow
                visibleIds={enrollVisibleIds}
                selectedIds={selectedStudentIds}
                onToggleAll={toggleEnrollSelectAllVisible}
                disabled={studentsLoadLoading}
                inputId="course-enroll-select-all"
              />
            </div>
            {studentsLoadLoading ? (
              <p className="text-muted-foreground py-6 text-center text-sm">
                Cargando estudiantes…
              </p>
            ) : filteredStudentsForEnroll.length === 0 ? (
              <p className="text-muted-foreground py-6 text-center text-sm">
                {allStudents.length === 0
                  ? "No hay estudiantes registrados."
                  : "Ningún estudiante coincide con la búsqueda."}
              </p>
            ) : (
              <ul
                className="max-h-[min(52vh,22rem)] min-h-[9rem] space-y-2 overflow-y-auto overscroll-contain rounded-lg border border-border/50 bg-background/80 py-1 pr-2 pl-1 shadow-inner"
                aria-label="Lista de estudiantes para matricular"
              >
                {filteredStudentsForEnroll.map((s) => {
                  const sid = String(s._id)
                  return (
                    <li
                      key={sid}
                      className="border-border/60 flex items-center gap-3 rounded-lg border px-3 py-2"
                    >
                      <input
                        id={`stu-${sid}`}
                        type="checkbox"
                        className="border-input size-4 shrink-0 rounded border"
                        checked={selectedStudentIds.includes(sid)}
                        onChange={() => toggleStudentEnrollment(sid)}
                      />
                      <label
                        htmlFor={`stu-${sid}`}
                        className="min-w-0 flex-1 cursor-pointer text-sm"
                      >
                        <span className="font-medium">
                          {s.firstName} {s.lastName}
                        </span>
                        <span className="text-muted-foreground block text-xs">
                          Cédula: {s.documentId}
                        </span>
                      </label>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
          <div className="border-border/60 bg-muted/30 shrink-0 space-y-2 border-t px-6 py-4">
            {enrollError ? (
              <p className="text-destructive text-sm" role="alert">
                {enrollError}
              </p>
            ) : null}
            <DialogFooter className="gap-2 border-0 p-0 sm:justify-end">
              <Button variant="outline" onClick={() => setEnrollCourse(null)}>
                Cerrar
              </Button>
              <Button onClick={() => void saveEnroll()} disabled={enrollLoading}>
                {enrollLoading ? "Guardando…" : "Guardar matrícula"}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
