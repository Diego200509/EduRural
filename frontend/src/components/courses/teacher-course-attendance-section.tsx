"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { ClipboardCheck, RefreshCw, Users } from "lucide-react"
import { useCallback, useEffect, useMemo, useState } from "react"
import { useForm, useWatch } from "react-hook-form"

import { FormSection } from "@/components/shared/form-section"
import { SelectAllVisibleRow } from "@/components/shared/select-all-visible-row"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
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
import { createAttendance, fetchAttendance } from "@/lib/attendance/api"
import { todayIsoLocal } from "@/lib/attendance/date-utils"
import {
  type AttendanceFormValues,
  attendanceFormSchema,
} from "@/lib/attendance/schema"
import type { AttendanceRecord } from "@/lib/attendance/types"
import { isStudentRef } from "@/lib/attendance/types"
import {
  attendanceResolveSlotStart,
  attendanceScheduleSubmitError,
  ATTENDANCE_WEEKDAY_MSG,
} from "@/components/attendance/attendance-schedule-submit"
import { formatAttendanceDay } from "@/components/attendance/attendance-utils"
import {
  scheduleHasAnySlot,
  slotsForDay,
  utcWeekdayFromIsoDate,
} from "@/lib/course-schedule"
import type { Course } from "@/lib/courses/types"
import type { Student } from "@/lib/students/types"

type Props = {
  courseId: string
  course: Course
  students: Student[]
}

export function TeacherCourseAttendanceSection({
  courseId,
  course,
  students,
}: Props) {
  const [records, setRecords] = useState<AttendanceRecord[]>([])
  const [listLoading, setListLoading] = useState(true)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [bulkSearch, setBulkSearch] = useState("")
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  const form = useForm<AttendanceFormValues>({
    resolver: zodResolver(attendanceFormSchema),
    defaultValues: {
      courseId,
      studentId: "",
      date: todayIsoLocal(),
      status: "present",
      slotStart: "",
    },
  })

  useEffect(() => {
    form.setValue("courseId", courseId)
  }, [courseId, form])

  const watchedDate = useWatch({ control: form.control, name: "date" })

  const scheduleForForm = useMemo(() => {
    const day = watchedDate ? utcWeekdayFromIsoDate(watchedDate) : null
    const sched = course.weeklySchedule
    const anyScheduled = scheduleHasAnySlot(sched)
    const slots = day ? slotsForDay(sched, day) : []
    return { anyScheduled, day, slots }
  }, [course, watchedDate])

  const filteredStudents = useMemo(() => {
    const q = bulkSearch.trim().toLowerCase()
    if (!q) return students
    return students.filter(
      (s) =>
        s.documentId.toLowerCase().includes(q) ||
        s.firstName.toLowerCase().includes(q) ||
        s.lastName.toLowerCase().includes(q)
    )
  }, [students, bulkSearch])

  const visibleIds = useMemo(
    () => filteredStudents.map((s) => String(s._id)),
    [filteredStudents]
  )

  const loadRecords = useCallback(async () => {
    setListLoading(true)
    try {
      const data = await fetchAttendance({ courseId })
      setRecords(data)
    } catch {
      setRecords([])
    } finally {
      setListLoading(false)
    }
  }, [courseId])

  useEffect(() => {
    void loadRecords()
  }, [loadRecords])

  function toggleStudent(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  function toggleSelectAllVisible() {
    const allOn =
      visibleIds.length > 0 &&
      visibleIds.every((id) => selectedIds.includes(id))
    if (allOn) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)))
    } else {
      setSelectedIds((prev) => [...new Set([...prev, ...visibleIds])])
    }
  }

  async function onSubmit(values: AttendanceFormValues) {
    setSubmitError(null)
    const schedErr = attendanceScheduleSubmitError(scheduleForForm, values)
    if (schedErr) {
      setSubmitError(schedErr)
      return
    }
    if (selectedIds.length === 0) {
      setSubmitError("Selecciona al menos un estudiante")
      return
    }
    const slotStart = attendanceResolveSlotStart(scheduleForForm, values)
    const idsSnapshot = [...selectedIds]
    try {
      const results = await Promise.allSettled(
        idsSnapshot.map((studentId) =>
          createAttendance({
            courseId,
            studentId,
            date: values.date,
            status: values.status,
            slotStart,
          })
        )
      )
      const failed = idsSnapshot.filter((_, i) => results[i]?.status === "rejected")
      const ok = idsSnapshot.length - failed.length
      await loadRecords()

      if (failed.length === idsSnapshot.length) {
        const first = results.find((r) => r.status === "rejected")
        setSubmitError(
          first?.status === "rejected"
            ? formatApiMessage(first.reason)
            : "No se pudo guardar la asistencia."
        )
        setSelectedIds(failed)
        return
      }

      setSelectedIds(failed)
      form.reset({
        courseId,
        studentId: "",
        date: values.date,
        status: values.status,
        slotStart: values.slotStart ?? "",
      })

      if (failed.length) {
        setSubmitError(
          `Se guardaron ${ok} de ${idsSnapshot.length}. Los marcados ya tenían registro o fallaron.`
        )
      } else {
        setBulkSearch("")
        setSubmitError(null)
      }
    } catch (e) {
      setSubmitError(formatApiMessage(e))
    }
  }

  const recentRecords = useMemo(() => records.slice(0, 25), [records])

  return (
    <div className="space-y-6">
      <Card className="shadow-md ring-1 ring-border/60">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <ClipboardCheck className="text-primary size-5" />
            Registrar asistencia
          </CardTitle>
          <CardDescription>
            Elige fecha y estado, marca estudiantes y guarda. Respeta el horario
            del curso cuando esté definido.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit((v) => void onSubmit(v))}
              className="space-y-4"
            >
              <input type="hidden" {...form.register("courseId")} />
              {watchedDate ? (
                <div className="border-border/50 bg-muted/20 space-y-1 rounded-lg border px-3 py-2 text-sm">
                  {!scheduleForForm.anyScheduled ? (
                    <p className="text-muted-foreground text-xs">
                      Sin horario definido en el curso: puedes usar cualquier
                      fecha hábil.
                    </p>
                  ) : scheduleForForm.day === null ? (
                    <p className="text-amber-800 text-xs">
                      Fin de semana: no hay clase programada ese día.
                    </p>
                  ) : scheduleForForm.slots.length === 0 ? (
                    <p className="text-amber-800 text-xs">
                      No hay clase los {ATTENDANCE_WEEKDAY_MSG[scheduleForForm.day]}.
                    </p>
                  ) : scheduleForForm.slots.length === 1 ? (
                    <p className="text-muted-foreground text-xs">
                      Franja: {scheduleForForm.slots[0].start} –{" "}
                      {scheduleForForm.slots[0].end}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {scheduleForForm.slots.length > 1 ? (
                <FormField
                  control={form.control}
                  name="slotStart"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Franja (hora de inicio)</FormLabel>
                      <FormControl>
                        <NativeSelect {...field} value={field.value ?? ""}>
                          <option value="">Seleccionar…</option>
                          {scheduleForForm.slots.map((s) => (
                            <option key={s.start} value={s.start}>
                              {s.start} – {s.end}
                            </option>
                          ))}
                        </NativeSelect>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ) : null}

              <FormSection
                title="Estudiantes"
                description="Marca a quienes apliquen con el mismo estado y fecha."
                icon={Users}
              >
                <SearchInput
                  placeholder="Buscar por cédula o nombre…"
                  value={bulkSearch}
                  onChange={(e) => setBulkSearch(e.target.value)}
                  className="mb-2"
                />
                <SelectAllVisibleRow
                  visibleIds={visibleIds}
                  selectedIds={selectedIds}
                  onToggleAll={toggleSelectAllVisible}
                  inputId="teacher-course-att-select-all"
                />
                {filteredStudents.length === 0 ? (
                  <p className="text-muted-foreground py-4 text-center text-sm">
                    No hay estudiantes que coincidan.
                  </p>
                ) : (
                  <ul className="max-h-60 space-y-2 overflow-y-auto rounded-lg border border-border/50 py-2 pr-2 pl-1">
                    {filteredStudents.map((s) => {
                      const sid = String(s._id)
                      return (
                        <li
                          key={sid}
                          className="border-border/60 flex items-center gap-3 rounded-lg border px-3 py-2"
                        >
                          <input
                            id={`tc-att-${sid}`}
                            type="checkbox"
                            className="border-input size-4 shrink-0 rounded border"
                            checked={selectedIds.includes(sid)}
                            onChange={() => toggleStudent(sid)}
                          />
                          <label
                            htmlFor={`tc-att-${sid}`}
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
              </FormSection>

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

              <Button
                type="submit"
                disabled={form.formState.isSubmitting || students.length === 0}
                className="gap-2"
              >
                {form.formState.isSubmitting
                  ? "Guardando…"
                  : selectedIds.length > 0
                    ? `Guardar (${selectedIds.length})`
                    : "Guardar"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>

      <Card className="shadow-md ring-1 ring-border/60">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
          <div>
            <CardTitle className="text-lg">Historial en este curso</CardTitle>
            <CardDescription>
              Últimos registros (más recientes primero).
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={() => void loadRecords()}
            disabled={listLoading}
          >
            <RefreshCw
              className={listLoading ? "size-4 animate-spin" : "size-4"}
            />
            Actualizar
          </Button>
        </CardHeader>
        <CardContent>
          {listLoading ? (
            <p className="text-muted-foreground text-sm">Cargando…</p>
          ) : recentRecords.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              Aún no hay asistencia registrada para este curso.
            </p>
          ) : (
            <div className="rounded-lg border border-border/60 overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead>Fecha</TableHead>
                    <TableHead>Estudiante</TableHead>
                    <TableHead>Estado</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentRecords.map((r) => {
                    const stu = isStudentRef(r.studentId)
                      ? r.studentId
                      : null
                    return (
                      <TableRow key={r._id}>
                        <TableCell className="text-muted-foreground whitespace-nowrap text-sm">
                          {formatAttendanceDay(r.date)}
                          {r.slotStart ? (
                            <span className="block text-xs">
                              Franja {r.slotStart}
                            </span>
                          ) : null}
                        </TableCell>
                        <TableCell className="font-medium">
                          {stu
                            ? `${stu.firstName} ${stu.lastName}`
                            : "—"}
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
    </div>
  )
}
