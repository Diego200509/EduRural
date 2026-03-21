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
import { Badge } from "@/components/ui/badge"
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatApiMessage } from "@/lib/api/errors"
import { createAttendance, fetchAttendance } from "@/lib/attendance/api"
import {
  type AttendanceFormValues,
  attendanceFormSchema,
} from "@/lib/attendance/schema"
import {
  type AttendanceRecord,
  type AttendanceStatus,
  isStudentRef,
} from "@/lib/attendance/types"
import { fetchStudents } from "@/lib/students/api"
import type { Student } from "@/lib/students/types"

const ATTENDANCE_FORM_ID = "attendance-register-form"

function todayIsoLocal() {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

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

const statusLabels: Record<AttendanceStatus, string> = {
  present: "Presente",
  absent: "Ausente",
  late: "Tarde",
}

function StatusBadge({ status }: { status: AttendanceStatus }) {
  const label = statusLabels[status]
  if (status === "present") {
    return (
      <Badge className="border-emerald-500/30 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200">
        {label}
      </Badge>
    )
  }
  if (status === "late") {
    return (
      <Badge className="border-amber-500/35 bg-amber-500/15 text-amber-900 dark:text-amber-100">
        {label}
      </Badge>
    )
  }
  return <Badge variant="destructive">{label}</Badge>
}

export function AttendancePanel() {
  const [students, setStudents] = useState<Student[]>([])
  const [records, setRecords] = useState<AttendanceRecord[]>([])
  const [studentsLoading, setStudentsLoading] = useState(true)
  const [listLoading, setListLoading] = useState(true)
  const [listError, setListError] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [filterDate, setFilterDate] = useState("")
  const [dialogOpen, setDialogOpen] = useState(false)

  const defaultForm = useMemo(
    () => ({
      studentId: "",
      date: todayIsoLocal(),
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

  const form = useForm({
    resolver: zodResolver(attendanceFormSchema),
    defaultValues: defaultForm,
  })

  async function onSubmit(values: AttendanceFormValues) {
    setSubmitError(null)
    try {
      await createAttendance(values)
      await loadAttendance()
      form.reset({ ...defaultForm, date: values.date, status: values.status })
      setDialogOpen(false)
    } catch (e) {
      setSubmitError(formatApiMessage(e))
    }
  }

  function handleDialogChange(open: boolean) {
    setDialogOpen(open)
    if (!open) {
      form.reset({ ...defaultForm, date: todayIsoLocal() })
      setSubmitError(null)
    }
  }

  function studentLabel(s: Student) {
    return `${s.firstName} ${s.lastName} · ${s.grade} ${s.section}`
  }

  const canRecord = !studentsLoading && students.length > 0

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <PageIntro
          title="Asistencia"
          description="Un registro por estudiante y día: presente, ausente o tarde. El historial queda abajo."
        />
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button
            variant="outline"
            className="gap-2"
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
            className="gap-2 shadow-md"
            onClick={() => setDialogOpen(true)}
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
        <Card className="border-primary/15 from-primary/5 bg-gradient-to-br to-card ring-primary/10 shadow-sm ring-1">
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
        <Card className="border-border/80 bg-card/80 shadow-sm ring-1 ring-black/5 dark:ring-white/10">
          <CardHeader className="flex flex-row items-center gap-3 space-y-0 pb-2">
            <span className="bg-muted text-muted-foreground flex size-11 items-center justify-center rounded-xl">
              <CalendarDays className="size-5" />
            </span>
            <div>
              <CardDescription>Filtro de fecha</CardDescription>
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

      <Card className="border-border/80 overflow-hidden shadow-md ring-1 ring-black/5 dark:ring-white/10">
        <CardHeader className="from-muted/30 border-border/60 flex flex-col gap-4 border-b bg-gradient-to-r to-transparent sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="bg-muted text-muted-foreground flex size-10 shrink-0 items-center justify-center rounded-xl">
              <History className="size-5" />
            </span>
            <div>
              <CardTitle>Historial</CardTitle>
              <CardDescription>
                Consulta lo guardado. Usa el calendario para un día concreto o
                «Ver todas».
              </CardDescription>
            </div>
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <Input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="sm:w-[180px]"
              aria-label="Filtrar por fecha"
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
                  Sin registros
                  {filterDate ? " para esa fecha" : ""}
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
                  onClick={() => setDialogOpen(true)}
                >
                  <ClipboardCheck className="size-4" />
                  Registrar asistencia
                </Button>
              ) : null}
            </div>
          ) : (
            <div className="rounded-xl ring-1 ring-border/60">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40 hover:bg-muted/40">
                    <TableHead>Fecha</TableHead>
                    <TableHead>Estudiante</TableHead>
                    <TableHead>Estado</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {records.map((r) => {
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
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={handleDialogChange}>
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
                <DialogTitle>Registrar asistencia</DialogTitle>
                <DialogDescription>
                  Selecciona estudiante, fecha y estado. Solo un registro por
                  día y persona.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {studentsLoading ? (
            <div className="text-muted-foreground flex items-center gap-2 px-6 py-8 text-sm">
              <RefreshCw className="size-4 animate-spin" />
              Cargando estudiantes…
            </div>
          ) : students.length === 0 ? (
            <div className="space-y-4 px-6 py-8 text-center">
              <p className="text-muted-foreground text-sm">
                No hay estudiantes. Regístralos antes de continuar.
              </p>
              <Button asChild variant="secondary">
                <Link href="/estudiantes">Ir a estudiantes</Link>
              </Button>
            </div>
          ) : (
            <Form {...form}>
              <form
                id={ATTENDANCE_FORM_ID}
                onSubmit={form.handleSubmit(onSubmit)}
                className="flex flex-col"
              >
                <div className="grid gap-4 px-6 py-5">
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
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
