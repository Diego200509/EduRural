"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import {
  BookUser,
  IdCard,
  RefreshCw,
  School,
  User,
  UserPlus,
  Users,
} from "lucide-react"
import { useCallback, useEffect, useMemo, useState } from "react"
import { Controller, useForm } from "react-hook-form"

import { PageIntro } from "@/components/layout/page-intro"
import { EntityAvatar } from "@/components/media/entity-avatar"
import { OptionalImageUpload } from "@/components/media/optional-image-upload"
import { ActionMenu } from "@/components/shared/action-menu"
import { FormSection } from "@/components/shared/form-section"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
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
import { Input } from "@/components/ui/input"
import { Pagination } from "@/components/ui/pagination"
import { SearchInput } from "@/components/ui/search-input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useAuth } from "@/components/providers/auth-provider"
import { formatApiMessage } from "@/lib/api/errors"
import { fetchCourses } from "@/lib/courses/api"
import type { Course } from "@/lib/courses/types"
import { institutionLabel } from "@/lib/institutions"
import {
  createStudent,
  deleteStudent,
  fetchStudent,
  fetchStudentCourses,
  fetchStudents,
  updateStudent,
} from "@/lib/students/api"
import {
  type CreateStudentFormValues,
  createStudentSchema,
} from "@/lib/students/schema"
import {
  type Student,
  enrollmentCountByStudentId,
  enrollmentDisplayByStudentId,
} from "@/lib/students/types"

const STUDENT_FORM_ID = "student-register-form"
const PAGE_SIZE = 8

const defaultValues: CreateStudentFormValues = {
  firstName: "",
  lastName: "",
  documentId: "",
  guardianPhone: "",
  community: "",
  photoUrl: undefined,
}

export function StudentRegistration() {
  const { user } = useAuth()
  const canMutate = user?.role === "admin"
  const [courses, setCourses] = useState<Course[]>([])
  const [students, setStudents] = useState<Student[]>([])
  const [listLoading, setListLoading] = useState(true)
  const [listError, setListError] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [dialogMode, setDialogMode] = useState<"create" | "view" | "edit" | null>(
    null
  )
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  const loadStudents = useCallback(async () => {
    setListError(null)
    setListLoading(true)
    try {
      const data = await fetchStudents()
      setStudents(data)
      setPage(1)
    } catch (e) {
      setListError(formatApiMessage(e))
    } finally {
      setListLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadStudents()
  }, [loadStudents])

  useEffect(() => {
    if (!user || (user.role !== "admin" && user.role !== "teacher")) return
    let cancelled = false
    void (async () => {
      try {
        const list = await fetchCourses()
        if (!cancelled) setCourses(list)
      } catch {
        if (!cancelled) setCourses([])
      }
    })()
    return () => {
      cancelled = true
    }
  }, [user])

  const enrollmentByStudent = useMemo(
    () => enrollmentCountByStudentId(courses),
    [courses]
  )

  const enrollmentDisplayByStudent = useMemo(
    () => enrollmentDisplayByStudentId(courses),
    [courses]
  )

  const filteredStudents = useMemo(() => {
    if (!search.trim()) return students
    const q = search.toLowerCase().trim()
    return students.filter((s) => {
      const fromCourses = enrollmentDisplayByStudent.get(String(s._id))
      const enrollMatch = fromCourses?.searchText.includes(q) ?? false
      return (
        enrollMatch ||
        s.firstName.toLowerCase().includes(q) ||
        s.lastName.toLowerCase().includes(q) ||
        s.documentId.toLowerCase().includes(q) ||
        s.grade.toLowerCase().includes(q) ||
        s.section.toLowerCase().includes(q) ||
        s.schoolName.toLowerCase().includes(q)
      )
    })
  }, [students, search, enrollmentDisplayByStudent])

  const paginatedStudents = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE
    return filteredStudents.slice(start, start + PAGE_SIZE)
  }, [filteredStudents, page])

  const form = useForm({
    resolver: zodResolver(createStudentSchema),
    defaultValues,
  })

  async function onSubmit(values: CreateStudentFormValues) {
    setSubmitError(null)
    try {
      if (dialogMode === "edit" && selectedId) {
        const updated = await updateStudent(selectedId, values)
        setStudents((prev) =>
          prev.map((s) => (s._id === selectedId ? updated : s))
        )
      } else {
        const created = await createStudent(values)
        setStudents((prev) => [created, ...prev])
      }
      form.reset(defaultValues)
      setDialogMode(null)
      setSelectedId(null)
    } catch (e) {
      setSubmitError(formatApiMessage(e))
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleteLoading(true)
    try {
      await deleteStudent(deleteTarget._id)
      setStudents((prev) => prev.filter((s) => s._id !== deleteTarget._id))
      setDeleteTarget(null)
    } catch {
      setDeleteLoading(false)
    } finally {
      setDeleteLoading(false)
    }
  }

  function openCreate() {
    form.reset(defaultValues)
    setSubmitError(null)
    setDialogMode("create")
    setSelectedId(null)
  }

  function openView(id: string) {
    setSelectedId(id)
    setDialogMode("view")
  }

  async function openEdit(id: string) {
    setSubmitError(null)
    setSelectedId(id)
    try {
      const student = await fetchStudent(id)
      form.reset({
        firstName: student.firstName,
        lastName: student.lastName,
        documentId: student.documentId,
        guardianPhone: student.guardianPhone ?? "",
        community: student.community ?? "",
      })
      setDialogMode("edit")
    } catch {
      setDialogMode(null)
      setSelectedId(null)
    }
  }

  function handleDialogChange(open: boolean) {
    if (!open) {
      setDialogMode(null)
      setSelectedId(null)
      form.reset(defaultValues)
      setSubmitError(null)
    }
  }

  const selectedStudent = useMemo(
    () => (selectedId ? students.find((s) => s._id === selectedId) : null),
    [students, selectedId]
  )

  const isFormMode = dialogMode === "create" || dialogMode === "edit"

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-3 py-8 sm:gap-8 sm:px-4 sm:py-10">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <PageIntro
          title="Estudiantes"
          description={
            canMutate
              ? "Registra fichas sin curso: la matrícula se hace desde Cursos. Solo administradores crean, editan o eliminan estudiantes."
              : "Estudiantes matriculados en al menos uno de tus cursos (solo lectura)."
          }
        />
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button
            variant="outline"
            size="default"
            className="gap-2 transition-all hover:bg-muted/80"
            onClick={() => void loadStudents()}
            disabled={listLoading}
          >
            <RefreshCw
              className={listLoading ? "size-4 animate-spin" : "size-4"}
            />
            Actualizar
          </Button>
          {canMutate ? (
            <Button
              size="lg"
              className="gap-2 shadow-md transition-all hover:shadow-lg"
              onClick={openCreate}
            >
              <UserPlus className="size-5" />
              Nuevo estudiante
            </Button>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card className="border-primary/20 from-primary/5 to-card bg-gradient-to-br shadow-sm ring-1 ring-primary/10 transition-all hover:shadow-md hover:ring-primary/15">
          <CardHeader className="flex flex-row items-center gap-3 space-y-0 pb-2">
            <span className="bg-primary/15 text-primary flex size-11 items-center justify-center rounded-xl transition-colors group-hover:bg-primary/20">
              <Users className="size-5" />
            </span>
            <div>
              <CardDescription>Total registrados</CardDescription>
              <CardTitle className="text-2xl tabular-nums">
                {listLoading ? "—" : students.length}
              </CardTitle>
            </div>
          </CardHeader>
        </Card>
      </div>

      <Card className="overflow-hidden shadow-md ring-1 ring-border/60 transition-all hover:shadow-lg">
        <CardHeader className="border-border/60 flex flex-col gap-4 border-b bg-gradient-to-r from-muted/30 to-transparent sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="bg-muted text-muted-foreground flex size-10 shrink-0 items-center justify-center rounded-xl">
              <BookUser className="size-5" />
            </span>
            <div>
              <CardTitle>Listado</CardTitle>
              <CardDescription>
                Busca por nombre o cédula
                {canMutate ? "; desde cada fila puedes ver, editar o borrar." : "."}
              </CardDescription>
            </div>
          </div>
          <div className="flex w-full items-center gap-2 sm:w-auto sm:max-w-xs">
            <SearchInput
              placeholder="Buscar por nombre o cédula…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              aria-label="Buscar estudiantes"
            />
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          {listLoading ? (
            <div className="text-muted-foreground flex items-center gap-2 text-sm">
              <RefreshCw className="size-4 animate-spin" />
              Cargando estudiantes…
            </div>
          ) : listError ? (
            <p className="text-destructive text-sm" role="alert">
              {listError}
            </p>
          ) : students.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-border/80 bg-muted/20 px-6 py-14 text-center">
              <span className="bg-background text-muted-foreground flex size-14 items-center justify-center rounded-2xl shadow-sm ring-1 ring-border">
                <Users className="size-7" />
              </span>
              <div className="max-w-sm space-y-1">
                <p className="text-foreground font-medium">
                  Aún no hay estudiantes
                </p>
                <p className="text-muted-foreground text-sm">
                  Agrega el primero para poder usar asistencia y reportes.
                </p>
              </div>
              {canMutate ? (
                <Button size="lg" className="gap-2" onClick={openCreate}>
                  <UserPlus className="size-5" />
                  Registrar estudiante
                </Button>
              ) : null}
            </div>
          ) : (
            <>
              <div className="rounded-xl ring-1 ring-border/60 overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40 hover:bg-muted/40">
                      <TableHead className="w-12" />
                      <TableHead>Cédula</TableHead>
                      <TableHead>Nombre</TableHead>
                      <TableHead className="tabular-nums">Cursos</TableHead>
                      <TableHead>Grado · Paralelo</TableHead>
                      <TableHead>Institución</TableHead>
                      <TableHead className="w-12" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedStudents.map((s) => {
                      const sid = String(s._id)
                      const enrollN = enrollmentByStudent.get(sid) ?? 0
                      const fromCourses = enrollmentDisplayByStudent.get(sid)
                      const legacyGrade = [s.grade, s.section]
                        .map((x) => x?.trim())
                        .filter(Boolean)
                        .join(" · ")
                      const gradeCell =
                        fromCourses?.gradeSection ||
                        legacyGrade ||
                        (enrollN > 0 ? "—" : "Sin matrícula")
                      const schoolCell =
                        fromCourses?.schoolName?.trim() ||
                        s.schoolName?.trim() ||
                        (enrollN > 0 ? "—" : "Sin matrícula")
                      return (
                      <TableRow
                        key={s._id}
                        className="transition-colors hover:bg-muted/30"
                      >
                        <TableCell className="w-12 py-2 pr-0 pl-3">
                          <EntityAvatar
                            imageUrl={s.photoUrl}
                            name={`${s.firstName} ${s.lastName}`}
                            size="xs"
                          />
                        </TableCell>
                        <TableCell className="text-muted-foreground tabular-nums">
                          {s.documentId}
                        </TableCell>
                        <TableCell className="font-medium">
                          {s.firstName} {s.lastName}
                        </TableCell>
                        <TableCell className="text-muted-foreground tabular-nums">
                          {enrollN}
                        </TableCell>
                        <TableCell>{gradeCell}</TableCell>
                        <TableCell className="max-w-[200px] truncate sm:max-w-none">
                          {schoolCell}
                        </TableCell>
                        <TableCell>
                          <ActionMenu
                            actions={{
                              onView: () => openView(s._id),
                              ...(canMutate
                                ? {
                                    onEdit: () => openEdit(s._id),
                                    onDelete: () => setDeleteTarget(s),
                                  }
                                : {}),
                            }}
                            aria-label={`Acciones de ${s.firstName} ${s.lastName}`}
                          />
                        </TableCell>
                      </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
              <Pagination
                page={page}
                pageSize={PAGE_SIZE}
                totalItems={filteredStudents.length}
                onPageChange={setPage}
                className="mt-4"
              />
            </>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={dialogMode !== null}
        onOpenChange={handleDialogChange}
      >
        <DialogContent
          showCloseButton
          className="flex max-h-[min(90vh,720px)] max-w-[calc(100%-1.5rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg"
        >
          <DialogHeader className="border-border/60 space-y-2 border-b px-6 py-5">
            <div className="flex items-center gap-3">
              <span className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-xl">
                {dialogMode === "view" ? (
                  <User className="size-5" />
                ) : (
                  <UserPlus className="size-5" />
                )}
              </span>
              <div>
                <DialogTitle>
                  {dialogMode === "view"
                    ? "Detalle del estudiante"
                    : dialogMode === "edit"
                      ? "Editar estudiante"
                      : "Nuevo estudiante"}
                </DialogTitle>
                <DialogDescription className="sr-only">
                  {dialogMode === "view"
                    ? "Información de solo lectura"
                    : "Formulario de estudiante"}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {dialogMode === "view" && selectedStudent ? (
            <div className="max-h-[50vh] overflow-y-auto px-6 py-5 sm:max-h-[min(52vh,420px)]">
              <ViewStudentContent student={selectedStudent} />
            </div>
          ) : isFormMode ? (
            <Form {...form}>
              <form
                id={STUDENT_FORM_ID}
                onSubmit={form.handleSubmit(onSubmit)}
                className="flex min-h-0 flex-1 flex-col"
              >
                <div className="grid max-h-[50vh] gap-4 overflow-y-auto px-6 py-5 sm:max-h-[min(52vh,420px)]">
                  <StudentFormFields form={form} />
                  {submitError ? (
                    <p
                      className="text-destructive text-sm sm:col-span-2"
                      role="alert"
                    >
                      {submitError}
                    </p>
                  ) : null}
                </div>
                <DialogFooter className="mx-0 mb-0 mt-auto rounded-none border-border/60 border-t bg-muted/30 px-6 py-4 sm:justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleDialogChange(false)}
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    disabled={form.formState.isSubmitting}
                    className="min-w-[140px]"
                  >
                    {form.formState.isSubmitting ? "Guardando…" : "Guardar"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          ) : null}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar estudiante?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. Se eliminará permanentemente a{" "}
              {deleteTarget
                ? `${deleteTarget.firstName} ${deleteTarget.lastName}`
                : "este estudiante"}
              .
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteLoading}>Cancelar</AlertDialogCancel>
            <Button
              variant="destructive"
              onClick={() => void handleDelete()}
              disabled={deleteLoading}
            >
              {deleteLoading ? "Eliminando…" : "Eliminar"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function ViewStudentContent({ student }: { student: Student }) {
  const [enrolled, setEnrolled] = useState<Course[]>([])
  const [enrollLoading, setEnrollLoading] = useState(true)
  const [enrollError, setEnrollError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setEnrollLoading(true)
    setEnrollError(null)
    void fetchStudentCourses(student._id)
      .then((data) => {
        if (!cancelled) setEnrolled(data)
      })
      .catch(() => {
        if (!cancelled) setEnrollError("No se pudieron cargar las matrículas")
      })
      .finally(() => {
        if (!cancelled) setEnrollLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [student._id])

  return (
    <div className="space-y-6">
      <FormSection
        title="Matrículas en cursos"
        description="Un mismo estudiante puede estar en varios cursos; se gestionan desde Cursos."
        icon={School}
      >
        {enrollLoading ? (
          <p className="text-muted-foreground text-sm">Cargando…</p>
        ) : enrollError ? (
          <p className="text-destructive text-sm" role="alert">
            {enrollError}
          </p>
        ) : enrolled.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            No figura en ningún curso todavía. Usa{" "}
            <span className="text-foreground font-medium">Cursos → Matricular</span>{" "}
            para vincularlo.
          </p>
        ) : (
          <ul className="space-y-2 text-sm">
            {enrolled.map((c) => (
              <li
                key={c._id}
                className="border-border/60 rounded-lg border px-3 py-2"
              >
                <p className="font-medium">{c.name}</p>
                <p className="text-muted-foreground text-xs">
                  {c.grade} · {c.section} ·{" "}
                  {institutionLabel(c.institution)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </FormSection>
      <FormSection title="Datos personales" icon={User}>
        <div className="mb-4 flex items-center gap-3">
          <EntityAvatar
            imageUrl={student.photoUrl}
            name={`${student.firstName} ${student.lastName}`}
            size="lg"
          />
          <p className="text-muted-foreground text-xs">
            Foto opcional; se muestra en listados y asistencia.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-muted-foreground text-xs">Cédula</p>
            <p className="font-medium tabular-nums">{student.documentId}</p>
          </div>
          <div>
            <p className="text-muted-foreground text-xs">Nombre</p>
            <p className="font-medium">
              {student.firstName} {student.lastName}
            </p>
          </div>
        </div>
      </FormSection>
      <FormSection title="Contacto" icon={IdCard}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-muted-foreground text-xs">Teléfono representante</p>
            <p className="font-medium">
              {student.guardianPhone || "—"}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground text-xs">Dirección</p>
            <p className="font-medium">{student.community || "—"}</p>
          </div>
        </div>
      </FormSection>
    </div>
  )
}

function StudentFormFields({
  form,
}: {
  form: ReturnType<typeof useForm<CreateStudentFormValues>>
}) {
  return (
    <>
      <FormSection
        title="Datos personales"
        description="Cédula y nombre completo. La matrícula en cursos se hace después en Cursos."
        icon={User}
        className="sm:col-span-2"
      >
        <FormField
          control={form.control}
          name="documentId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Cédula</FormLabel>
              <FormControl>
                <Input placeholder="Ej. 1801234567" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="firstName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nombre</FormLabel>
                <FormControl>
                  <Input placeholder="Ej. María" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="lastName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Apellido</FormLabel>
                <FormControl>
                  <Input placeholder="Ej. Pérez" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <Controller
          control={form.control}
          name="photoUrl"
          render={({ field }) => (
            <OptionalImageUpload
              label="Foto del estudiante (opcional)"
              value={field.value}
              onChange={field.onChange}
              previewName={`${form.watch("firstName")} ${form.watch("lastName")}`.trim() || "Estudiante"}
              className="pt-2"
            />
          )}
        />
      </FormSection>
      <FormSection
        title="Contacto (opcional)"
        description="Teléfono de un familiar y dirección si la conoces"
        icon={IdCard}
        className="sm:col-span-2"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="guardianPhone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Teléfono del representante</FormLabel>
                <FormControl>
                  <Input placeholder="Ej. 3001234567" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="community"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Dirección</FormLabel>
                <FormControl>
                  <Input
                    placeholder="Ej. Vereda El Retiro"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </FormSection>
    </>
  )
}
