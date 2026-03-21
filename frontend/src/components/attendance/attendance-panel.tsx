"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import {
  CalendarDays,
  ClipboardCheck,
  History,
  RefreshCw,
} from "lucide-react"
import Link from "next/link"
import { useCallback, useEffect, useMemo, useState } from "react"
import { useForm } from "react-hook-form"

import { PageIntro } from "@/components/layout/page-intro"
import { ActionMenu } from "@/components/shared/action-menu"
import { FormSection } from "@/components/shared/form-section"
import { StatusBadge } from "@/components/shared/status-badge"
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
import { NativeSelect } from "@/components/ui/native-select"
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
import { formatApiMessage } from "@/lib/api/errors"
import {
  createAttendance,
  deleteAttendance,
  fetchAttendance,
  fetchAttendanceRecord,
  updateAttendance,
} from "@/lib/attendance/api"
import {
  type AttendanceFormValues,
  attendanceFormSchema,
} from "@/lib/attendance/schema"
import {
  attendanceDateToInputValue,
  todayIsoLocal as getCalendarToday,
} from "@/lib/attendance/date-utils"
import {
  type AttendanceRecord,
  isStudentRef,
} from "@/lib/attendance/types"
import { fetchStudents } from "@/lib/students/api"
import type { Student } from "@/lib/students/types"

const ATTENDANCE_FORM_ID = "attendance-register-form"
const PAGE_SIZE = 10

function formatDay(iso: string) {
  const d = new Date(iso)
  return d.toLocaleDateString("es-CO", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  })
}

function studentLabel(s: Student) {
  return `${s.firstName} ${s.lastName} · ${s.grade} ${s.section}`
}

export function AttendancePanel() {
  const [students, setStudents] = useState<Student[]>([])
  const [records, setRecords] = useState<AttendanceRecord[]>([])
  const [studentsLoading, setStudentsLoading] = useState(true)
  const [listLoading, setListLoading] = useState(true)
  const [listError, setListError] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [filterDate, setFilterDate] = useState("")
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [dialogMode, setDialogMode] = useState<"create" | "view" | "edit" | null>(
    null
  )
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<AttendanceRecord | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  const defaultForm = useMemo(
    () => ({
      studentId: "",
      date: getCalendarToday(),
      status: "present" as const,
    }),
    []
  )

  const loadStudents = useCallback(async () => {
    setStudentsLoading(true)
    try {
      setStudents(await fetchStudents())
    } catch {
      setStudents([])
    } finally {
      setStudentsLoading(false)
    }
  }, [])

  const loadAttendance = useCallback(async () => {
    setListError(null)
    setListLoading(true)
    try {
      const data = await fetchAttendance(
        filterDate ? { date: filterDate } : undefined
      )
      setRecords(data)
      setPage(1)
    } catch (e) {
      setListError(formatApiMessage(e))
    } finally {
      setListLoading(false)
    }
  }, [filterDate])

  useEffect(() => {
    void loadStudents()
  }, [loadStudents])

  useEffect(() => {
    void loadAttendance()
  }, [loadAttendance])

  const filteredRecords = useMemo(() => {
    if (!search.trim()) return records
    const q = search.toLowerCase().trim()
    return records.filter((r) => {
      const stu = isStudentRef(r.studentId) ? r.studentId : null
      if (!stu) return false
      return (
        stu.firstName.toLowerCase().includes(q) ||
        stu.lastName.toLowerCase().includes(q) ||
        r.date.includes(q) ||
        r.status.toLowerCase().includes(q)
      )
    })
  }, [records, search])

  const paginatedRecords = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE
    return filteredRecords.slice(start, start + PAGE_SIZE)
  }, [filteredRecords, page])

  const form = useForm({
    resolver: zodResolver(attendanceFormSchema),
    defaultValues: defaultForm,
  })

  async function onSubmit(values: AttendanceFormValues) {
    setSubmitError(null)
    try {
      if (dialogMode === "edit" && selectedId) {
        await updateAttendance(selectedId, {
          studentId: values.studentId,
          date: values.date,
          status: values.status,
        })
      } else {
        await createAttendance(values)
      }
      await loadAttendance()
      form.reset({
        ...defaultForm,
        date: values.date,
        status: values.status,
      })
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
      await deleteAttendance(deleteTarget._id)
      setRecords((prev) => prev.filter((r) => r._id !== deleteTarget._id))
      setDeleteTarget(null)
    } finally {
      setDeleteLoading(false)
    }
  }

  function openCreate() {
    form.reset({ ...defaultForm, date: getCalendarToday() })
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
      const record = await fetchAttendanceRecord(id)
      const studentId = isStudentRef(record.studentId)
        ? record.studentId._id
        : String(record.studentId)
      form.reset({
        studentId,
        date: attendanceDateToInputValue(record.date),
        status: record.status,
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
      form.reset({ ...defaultForm, date: getCalendarToday() })
      setSubmitError(null)
    }
  }

  const selectedRecord = useMemo(
    () => (selectedId ? records.find((r) => r._id === selectedId) : null),
    [records, selectedId]
  )

  const canRecord = !studentsLoading && students.length > 0
  const isFormMode = dialogMode === "create" || dialogMode === "edit"

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-3 py-8 sm:gap-8 sm:px-4 sm:py-10">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <PageIntro
          title="Asistencia"
          description="Cada día eliges al estudiante y marcas si vino, faltó o llegó tarde. Solo puede haber una marca por persona y día."
        />
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button
            variant="outline"
            className="gap-2 transition-all hover:bg-muted/80"
            onClick={() => void loadAttendance()}
            disabled={listLoading}
          >
            <RefreshCw
              className={listLoading ? "size-4 animate-spin" : "size-4"}
            />
            Actualizar historial
          </Button>
          <Button
            size="lg"
            className="gap-2 shadow-md transition-all hover:shadow-lg"
            onClick={openCreate}
            disabled={!canRecord}
            title={
              !canRecord && !studentsLoading
                ? "Registra estudiantes primero"
                : undefined
            }
          >
            <ClipboardCheck className="size-5" />
            Registrar asistencia
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card className="border-primary/20 from-primary/5 to-card bg-gradient-to-br shadow-sm ring-1 ring-primary/10 transition-all hover:shadow-md hover:ring-primary/15">
          <CardHeader className="flex flex-row items-center gap-3 space-y-0 pb-2">
            <span className="bg-primary/15 text-primary flex size-11 items-center justify-center rounded-xl">
              <ClipboardCheck className="size-5" />
            </span>
            <div>
              <CardDescription>Registros (vista actual)</CardDescription>
              <CardTitle className="text-2xl tabular-nums">
                {listLoading ? "—" : records.length}
              </CardTitle>
            </div>
          </CardHeader>
        </Card>
        <Card className="border-border/80 bg-card/80 shadow-sm ring-1 ring-border/60 transition-all hover:shadow-md">
          <CardHeader className="flex flex-row items-center gap-3 space-y-0 pb-2">
            <span className="bg-muted text-muted-foreground flex size-11 items-center justify-center rounded-xl">
              <CalendarDays className="size-5" />
            </span>
            <div>
              <CardDescription>Fecha en el calendario</CardDescription>
              <CardTitle className="text-base font-medium">
                {filterDate || "Todas las fechas"}
              </CardTitle>
            </div>
          </CardHeader>
        </Card>
      </div>

      {!studentsLoading && students.length === 0 ? (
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

      <Card className="overflow-hidden shadow-md ring-1 ring-border/60 transition-all hover:shadow-lg">
        <CardHeader className="border-border/60 flex flex-col gap-4 border-b bg-gradient-to-r from-muted/30 to-transparent sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="bg-muted text-muted-foreground flex size-10 shrink-0 items-center justify-center rounded-xl">
              <History className="size-5" />
            </span>
            <div>
              <CardTitle>Historial</CardTitle>
              <CardDescription>
                Mira lo que ya guardaste: elige un día en el calendario o
                escribe un nombre.
              </CardDescription>
            </div>
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center sm:gap-2">
            <Input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="sm:w-[180px]"
              aria-label="Filtrar por fecha"
            />
            <SearchInput
              placeholder="Buscar estudiante o fecha…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              className="sm:w-[220px]"
              aria-label="Buscar en historial"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setFilterDate("")}
            >
              Ver todas
            </Button>
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          {listLoading ? (
            <div className="text-muted-foreground flex items-center gap-2 text-sm">
              <RefreshCw className="size-4 animate-spin" />
              Cargando…
            </div>
          ) : listError ? (
            <p className="text-destructive text-sm" role="alert">
              {listError}
            </p>
          ) : records.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-border/80 bg-muted/20 px-6 py-14 text-center">
              <span className="bg-background text-muted-foreground flex size-14 items-center justify-center rounded-2xl shadow-sm ring-1 ring-border">
                <CalendarDays className="size-7" />
              </span>
              <div className="max-w-sm space-y-1">
                <p className="text-foreground font-medium">
                  Sin registros {filterDate ? "para esa fecha" : ""}
                </p>
                <p className="text-muted-foreground text-sm">
                  Cuando guardes asistencia desde el botón de arriba, aparecerá
                  aquí.
                </p>
              </div>
              {canRecord ? (
                <Button
                  variant="secondary"
                  className="gap-2"
                  onClick={openCreate}
                >
                  <ClipboardCheck className="size-4" />
                  Registrar asistencia
                </Button>
              ) : null}
            </div>
          ) : (
            <>
              <div className="rounded-xl ring-1 ring-border/60 overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40 hover:bg-muted/40">
                      <TableHead>Fecha</TableHead>
                      <TableHead>Estudiante</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead className="w-12" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedRecords.map((r) => {
                      const stu = isStudentRef(r.studentId)
                        ? r.studentId
                        : null
                      return (
                        <TableRow
                          key={r._id}
                          className="transition-colors hover:bg-muted/30"
                        >
                          <TableCell className="text-muted-foreground">
                            {formatDay(r.date)}
                          </TableCell>
                          <TableCell className="font-medium">
                            {stu
                              ? `${stu.firstName} ${stu.lastName}`
                              : "Estudiante"}
                          </TableCell>
                          <TableCell>
                            <StatusBadge status={r.status} />
                          </TableCell>
                          <TableCell>
                            <ActionMenu
                              actions={{
                                onView: () => openView(r._id),
                                onEdit: () => openEdit(r._id),
                                onDelete: () => setDeleteTarget(r),
                              }}
                              aria-label={`Acciones del registro ${r._id}`}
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
                totalItems={filteredRecords.length}
                onPageChange={setPage}
                className="mt-4"
              />
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogMode !== null} onOpenChange={handleDialogChange}>
        <DialogContent
          showCloseButton
          className="max-w-[calc(100%-1.5rem)] gap-0 overflow-hidden p-0 sm:max-w-md"
        >
          <DialogHeader className="border-border/60 space-y-2 border-b px-6 py-5">
            <div className="flex items-center gap-3">
              <span className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-xl">
                <ClipboardCheck className="size-5" />
              </span>
              <div>
                <DialogTitle>
                  {dialogMode === "view"
                    ? "Detalle del registro"
                    : dialogMode === "edit"
                      ? "Editar asistencia"
                      : "Registrar asistencia"}
                </DialogTitle>
                <DialogDescription>
                  {dialogMode === "view"
                    ? "Solo consulta; para cambiar algo usa editar en el menú de la tabla."
                    : "Elige quién es, el día y si vino, faltó o llegó tarde."}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {dialogMode === "view" && selectedRecord ? (
            <div className="px-6 py-5">
              <ViewAttendanceContent record={selectedRecord} />
            </div>
          ) : isFormMode ? (
            <Form {...form}>
              <form
                id={ATTENDANCE_FORM_ID}
                onSubmit={form.handleSubmit(onSubmit)}
                className="flex flex-col"
              >
                <div className="grid gap-4 px-6 py-5">
                  <FormSection
                    title="Datos del día"
                    description="Quién, qué día y cómo asistió"
                    icon={ClipboardCheck}
                  >
                    <FormField
                      control={form.control}
                      name="studentId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Estudiante</FormLabel>
                          <FormControl>
                            <NativeSelect {...field}>
                              <option value="">Seleccionar…</option>
                              {students.map((s) => (
                                <option key={s._id} value={s._id}>
                                  {studentLabel(s)}
                                </option>
                              ))}
                            </NativeSelect>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="grid gap-4 sm:grid-cols-2">
                      <FormField
                        control={form.control}
                        name="date"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Fecha</FormLabel>
                            <FormControl>
                              <Input type="date" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="status"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Estado</FormLabel>
                            <FormControl>
                              <NativeSelect {...field}>
                                <option value="present">Presente</option>
                                <option value="absent">Ausente</option>
                                <option value="late">Tarde</option>
                              </NativeSelect>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </FormSection>
                  {submitError ? (
                    <p className="text-destructive text-sm" role="alert">
                      {submitError}
                    </p>
                  ) : null}
                </div>
                <DialogFooter className="mx-0 mb-0 rounded-none border-border/60 border-t bg-muted/30 px-6 py-4 sm:justify-end">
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

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar registro de asistencia?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer.
              {deleteTarget && isStudentRef(deleteTarget.studentId)
                ? ` Se eliminará el registro de ${deleteTarget.studentId.firstName} ${deleteTarget.studentId.lastName} del ${formatDay(deleteTarget.date)}.`
                : ""}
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

function ViewAttendanceContent({ record }: { record: AttendanceRecord }) {
  const stu = isStudentRef(record.studentId) ? record.studentId : null
  return (
    <FormSection
      title="Registro"
      description="Lo que quedó guardado para ese día"
      icon={ClipboardCheck}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <p className="text-muted-foreground text-xs">Fecha</p>
          <p className="font-medium">{formatDay(record.date)}</p>
        </div>
        <div>
          <p className="text-muted-foreground text-xs">Estudiante</p>
          <p className="font-medium">
            {stu ? `${stu.firstName} ${stu.lastName}` : "—"}
          </p>
        </div>
        <div>
          <p className="text-muted-foreground mb-1 text-xs">Estado</p>
          <StatusBadge status={record.status} />
        </div>
      </div>
    </FormSection>
  )
}
