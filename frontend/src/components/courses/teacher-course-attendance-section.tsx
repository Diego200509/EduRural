"use client"

import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  History,
  ListFilter,
  MoreVertical,
  RefreshCw,
  UserCheck,
  Users,
} from "lucide-react"
import { useCallback, useEffect, useMemo, useState } from "react"

import {
  attendanceResolveSlotStart,
  attendanceScheduleSubmitError,
  ATTENDANCE_WEEKDAY_MSG,
  type ScheduleForFormState,
} from "@/components/attendance/attendance-schedule-submit"
import {
  attendanceRecordStudentId,
  formatAttendanceDay,
} from "@/components/attendance/attendance-utils"
import { EntityAvatar } from "@/components/media/entity-avatar"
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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
import {
  createAttendance,
  fetchAttendance,
  updateAttendance,
} from "@/lib/attendance/api"
import {
  attendanceDateToInputValue,
  todayIsoLocal,
} from "@/lib/attendance/date-utils"
import type { AttendanceFormValues } from "@/lib/attendance/schema"
import type { AttendanceRecord, AttendanceStatus } from "@/lib/attendance/types"
import { attendanceRecordCourseId } from "@/lib/attendance/types"
import {
  scheduleHasAnySlot,
  slotsForDay,
  utcWeekdayFromIsoDate,
} from "@/lib/course-schedule"
import type { Course } from "@/lib/courses/types"
import { institutionLabel } from "@/lib/institutions"
import type { Student } from "@/lib/students/types"
import { cn } from "@/lib/utils"

function gradeSectionLine(grade?: string, section?: string): string {
  const parts = [grade, section].map((x) => x?.trim()).filter(Boolean)
  return parts.length ? parts.join(" · ") : ""
}

type Props = {
  courseId: string
  course: Course
  students: Student[]
}

type WorkingState = Record<string, AttendanceStatus | "">

type ListFilterTab = "all" | "pending" | "marked"

function rowTintForStatus(w: AttendanceStatus | ""): string {
  if (w === "present") {
    return "bg-emerald-500/[0.06] hover:bg-emerald-500/[0.09] dark:bg-emerald-500/10 dark:hover:bg-emerald-500/[0.14]"
  }
  if (w === "late") {
    return "bg-amber-500/[0.07] hover:bg-amber-500/[0.1] dark:bg-amber-500/10 dark:hover:bg-amber-500/[0.14]"
  }
  if (w === "absent") {
    return "bg-destructive/[0.06] hover:bg-destructive/[0.09] dark:bg-destructive/10 dark:hover:bg-destructive/[0.14]"
  }
  return ""
}

function buildCommittedMap(
  records: AttendanceRecord[],
  courseId: string,
  selectedDate: string
): Map<string, { _id: string; status: AttendanceStatus; slotStart?: string }> {
  const m = new Map<
    string,
    { _id: string; status: AttendanceStatus; slotStart?: string }
  >()
  for (const r of records) {
    if (attendanceRecordCourseId(r) !== courseId) continue
    if (attendanceDateToInputValue(r.date) !== selectedDate) continue
    const sid = attendanceRecordStudentId(r)
    m.set(sid, { _id: r._id, status: r.status, slotStart: r.slotStart })
  }
  return m
}

function recordsForCourse(
  records: AttendanceRecord[],
  courseId: string
): AttendanceRecord[] {
  return records.filter((r) => attendanceRecordCourseId(r) === courseId)
}

function lastRecordBeforeDate(
  list: AttendanceRecord[],
  studentId: string,
  selectedDate: string
): AttendanceRecord | null {
  const rows = list
    .filter((r) => attendanceRecordStudentId(r) === studentId)
    .filter((r) => attendanceDateToInputValue(r.date) < selectedDate)
    .sort((a, b) =>
      attendanceDateToInputValue(b.date).localeCompare(
        attendanceDateToInputValue(a.date)
      )
    )
  return rows[0] ?? null
}

function historyForStudentSorted(
  list: AttendanceRecord[],
  studentId: string,
  limit = 12
): AttendanceRecord[] {
  return list
    .filter((r) => attendanceRecordStudentId(r) === studentId)
    .sort((a, b) =>
      attendanceDateToInputValue(b.date).localeCompare(
        attendanceDateToInputValue(a.date)
      )
    )
    .slice(0, limit)
}

const STATUS_OPTIONS: { value: AttendanceStatus; label: string }[] = [
  { value: "present", label: "Pres." },
  { value: "late", label: "Tarde" },
  { value: "absent", label: "Aus." },
]

function StatusToggleGroup({
  value,
  onChange,
  disabled,
  size = "default",
}: {
  value: AttendanceStatus | ""
  onChange: (v: AttendanceStatus) => void
  disabled?: boolean
  size?: "default" | "sm"
}) {
  const sm = size === "sm"
  return (
    <div
      role="group"
      aria-label="Estado de asistencia"
      className={cn(
        "bg-muted/50 inline-flex rounded-lg border border-border/60 p-0.5 shadow-inner",
        sm && "p-px"
      )}
    >
      {STATUS_OPTIONS.map(({ value: v, label }) => {
        const active = value === v
        return (
          <Button
            key={v}
            type="button"
            variant="ghost"
            size={sm ? "sm" : "default"}
            disabled={disabled}
            className={cn(
              "h-8 min-w-[3.25rem] shrink-0 rounded-md px-2 text-xs font-medium transition-all",
              sm && "h-7 min-w-[2.85rem] px-1.5 text-[11px]",
              !active && "text-muted-foreground hover:bg-background/80 hover:text-foreground",
              active &&
                v === "present" &&
                "bg-emerald-600 text-white shadow-md ring-2 ring-emerald-500/40 hover:bg-emerald-600",
              active &&
                v === "late" &&
                "bg-amber-600 text-white shadow-md ring-2 ring-amber-500/40 hover:bg-amber-600",
              active &&
                v === "absent" &&
                "bg-destructive text-destructive-foreground shadow-md ring-2 ring-destructive/35 hover:bg-destructive"
            )}
            aria-pressed={active}
            onClick={() => onChange(v)}
          >
            {label}
          </Button>
        )
      })}
    </div>
  )
}

export function TeacherCourseAttendanceSection({
  courseId,
  course,
  students,
}: Props) {
  const [selectedDate, setSelectedDate] = useState(() => todayIsoLocal())
  const [slotStart, setSlotStart] = useState("")
  const [records, setRecords] = useState<AttendanceRecord[]>([])
  const [listLoading, setListLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitOk, setSubmitOk] = useState<string | null>(null)
  const [search, setSearch] = useState("")
  const [listFilter, setListFilter] = useState<ListFilterTab>("all")
  const [working, setWorking] = useState<WorkingState>({})
  const [infoStudent, setInfoStudent] = useState<Student | null>(null)

  const courseRecords = useMemo(
    () => recordsForCourse(records, courseId),
    [records, courseId]
  )

  const scheduleForForm: ScheduleForFormState = useMemo(() => {
    const day = selectedDate ? utcWeekdayFromIsoDate(selectedDate) : null
    const sched = course.weeklySchedule
    const anyScheduled = scheduleHasAnySlot(sched)
    const slots = day ? slotsForDay(sched, day) : []
    return { anyScheduled, day, slots }
  }, [course, selectedDate])

  const searchFiltered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return students
    return students.filter(
      (s) =>
        s.documentId.toLowerCase().includes(q) ||
        s.firstName.toLowerCase().includes(q) ||
        s.lastName.toLowerCase().includes(q)
    )
  }, [students, search])

  const filterCounts = useMemo(() => {
    let pending = 0
    let marked = 0
    for (const s of searchFiltered) {
      const w = working[String(s._id)] ?? ""
      if (w === "") pending++
      else marked++
    }
    return {
      all: searchFiltered.length,
      pending,
      marked,
    }
  }, [searchFiltered, working])

  const displayedStudents = useMemo(() => {
    if (listFilter === "pending") {
      return searchFiltered.filter((s) => (working[String(s._id)] ?? "") === "")
    }
    if (listFilter === "marked") {
      return searchFiltered.filter((s) => (working[String(s._id)] ?? "") !== "")
    }
    return searchFiltered
  }, [searchFiltered, listFilter, working])

  const committedMap = useMemo(
    () => buildCommittedMap(records, courseId, selectedDate),
    [records, courseId, selectedDate]
  )

  useEffect(() => {
    const next: WorkingState = {}
    for (const s of students) {
      const sid = String(s._id)
      next[sid] = committedMap.get(sid)?.status ?? ""
    }
    setWorking(next)
  }, [students, committedMap])

  useEffect(() => {
    const withSlot = [...committedMap.values()].find((x) => x.slotStart)
    if (scheduleForForm.slots.length > 1) {
      setSlotStart(withSlot?.slotStart ?? "")
    } else {
      setSlotStart("")
    }
  }, [selectedDate, scheduleForForm.slots.length, committedMap])

  const loadRecords = useCallback(async () => {
    setListLoading(true)
    setSubmitError(null)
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

  const stats = useMemo(() => {
    let marcados = 0
    let cambios = 0
    for (const s of students) {
      const sid = String(s._id)
      const w = working[sid] ?? ""
      if (w !== "") marcados++
      const saved = committedMap.get(sid)?.status ?? ""
      if (w !== saved) cambios++
    }
    return {
      total: students.length,
      marcados,
      pendientes: students.length - marcados,
      cambios,
    }
  }, [students, working, committedMap])

  function setStudentStatus(sid: string, status: AttendanceStatus) {
    setWorking((prev) => ({ ...prev, [sid]: status }))
    setSubmitOk(null)
  }

  function markAllVisiblePresent() {
    setSubmitOk(null)
    setWorking((prev) => {
      const next = { ...prev }
      for (const s of displayedStudents) {
        next[String(s._id)] = "present"
      }
      return next
    })
  }

  function clearLocalEdits() {
    const next: WorkingState = {}
    for (const s of students) {
      const sid = String(s._id)
      next[sid] = committedMap.get(sid)?.status ?? ""
    }
    setWorking(next)
    setSubmitOk(null)
    setSubmitError(null)
  }

  async function handleSaveAll() {
    setSubmitError(null)
    setSubmitOk(null)

    const formValues: AttendanceFormValues = {
      courseId,
      studentId: "",
      date: selectedDate,
      status: "present",
      slotStart: scheduleForForm.slots.length > 1 ? slotStart : "",
    }
    const schedErr = attendanceScheduleSubmitError(scheduleForForm, formValues)
    if (schedErr) {
      setSubmitError(schedErr)
      return
    }

    const resolvedSlot = attendanceResolveSlotStart(scheduleForForm, formValues)

    const ops: {
      sid: string
      type: "create" | "update"
      recordId?: string
      status: AttendanceStatus
    }[] = []

    for (const s of students) {
      const sid = String(s._id)
      const w = working[sid] ?? ""
      if (w === "") continue
      const saved = committedMap.get(sid)?.status ?? ""
      if (w === saved) continue
      const existing = committedMap.get(sid)
      if (existing) {
        ops.push({
          sid,
          type: "update",
          recordId: existing._id,
          status: w,
        })
      } else {
        ops.push({ sid, type: "create", status: w })
      }
    }

    if (ops.length === 0) {
      setSubmitOk("No hay cambios que guardar.")
      return
    }

    setSaving(true)
    try {
      const results = await Promise.allSettled(
        ops.map((op) =>
          op.type === "update" && op.recordId
            ? updateAttendance(op.recordId, {
                courseId,
                studentId: op.sid,
                date: selectedDate,
                status: op.status,
                slotStart: resolvedSlot,
              })
            : createAttendance({
                courseId,
                studentId: op.sid,
                date: selectedDate,
                status: op.status,
                slotStart: resolvedSlot,
              })
        )
      )

      const failed = ops.filter((_, i) => results[i]?.status === "rejected")
      await loadRecords()

      if (failed.length === ops.length) {
        const first = results.find((r) => r.status === "rejected")
        setSubmitError(
          first?.status === "rejected"
            ? formatApiMessage(first.reason)
            : "No se pudo guardar."
        )
        return
      }

      if (failed.length) {
        setSubmitError(
          `Se aplicaron ${ops.length - failed.length} de ${ops.length} cambios. Revisa conflictos o permisos.`
        )
      } else {
        setSubmitOk(
          `Listo: ${ops.length} registro${ops.length === 1 ? "" : "s"} actualizado${ops.length === 1 ? "" : "s"}.`
        )
      }
    } catch (e) {
      setSubmitError(formatApiMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card className="border-border/70 overflow-visible shadow-md ring-1 ring-border/50">
      <CardHeader className="space-y-3 border-b border-border/60 bg-gradient-to-br from-muted/15 to-transparent pb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="bg-primary/12 text-primary flex size-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-primary/15">
              <ClipboardCheck className="size-5" />
            </span>
            <div>
              <CardTitle className="text-lg font-semibold tracking-tight sm:text-xl">
                Asistencia del curso
              </CardTitle>
              <CardDescription className="mt-1 max-w-xl text-pretty text-xs sm:text-sm">
                Marca por fecha, filtra la lista y guarda los cambios cuando
                estés listo.
              </CardDescription>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="shrink-0 gap-2"
            onClick={() => void loadRecords()}
            disabled={listLoading || saving}
          >
            <RefreshCw
              className={listLoading ? "size-4 animate-spin" : "size-4"}
            />
            Sincronizar
          </Button>
        </div>
      </CardHeader>

      <div className="border-border/60 bg-card/90 supports-[backdrop-filter]:bg-card/80 sticky top-14 z-30 border-b px-4 py-3 shadow-sm backdrop-blur-md sm:px-6">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3">
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              <div className="bg-background/90 flex items-center gap-1.5 rounded-md border border-border/60 px-2 py-1 text-xs shadow-sm">
                <UserCheck className="text-primary size-3.5 shrink-0" />
                <span className="text-muted-foreground hidden sm:inline">
                  Marcados
                </span>
                <span className="font-semibold tabular-nums">
                  {stats.marcados}/{stats.total}
                </span>
              </div>
              <div className="bg-background/90 flex items-center gap-1.5 rounded-md border border-border/60 px-2 py-1 text-xs shadow-sm">
                <Clock className="size-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                <span className="text-muted-foreground hidden sm:inline">
                  Pend.
                </span>
                <span className="font-semibold tabular-nums">
                  {stats.pendientes}
                </span>
              </div>
              <div
                className={cn(
                  "flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs shadow-sm transition-colors",
                  stats.cambios > 0
                    ? "border-primary/35 bg-primary/10 text-foreground"
                    : "bg-background/90 border-border/60"
                )}
              >
                <CheckCircle2
                  className={cn(
                    "size-3.5 shrink-0",
                    stats.cambios > 0
                      ? "text-primary"
                      : "text-emerald-600 dark:text-emerald-400"
                  )}
                />
                <span className="text-muted-foreground">Sin guardar</span>
                <span className="font-semibold tabular-nums">{stats.cambios}</span>
              </div>
            </div>

            <Button
              type="button"
              size="default"
              className={cn(
                "hidden gap-2 shadow-md transition-all lg:inline-flex",
                stats.cambios > 0 && "ring-primary/30 shadow-primary/20 ring-2"
              )}
              disabled={
                saving ||
                students.length === 0 ||
                stats.cambios === 0 ||
                listLoading
              }
              onClick={() => void handleSaveAll()}
            >
              {saving ? (
                <>
                  <RefreshCw className="size-4 animate-spin" />
                  Guardando…
                </>
              ) : (
                <>
                  <CheckCircle2 className="size-4" />
                  Guardar
                  {stats.cambios > 0 ? ` (${stats.cambios})` : ""}
                </>
              )}
            </Button>
          </div>

          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.2fr)] lg:items-end">
            <div className="space-y-1">
              <Label
                htmlFor="att-date"
                className="text-muted-foreground text-[11px] uppercase tracking-wide"
              >
                Fecha de clase
              </Label>
              <Input
                id="att-date"
                type="date"
                className="h-9"
                value={selectedDate}
                onChange={(e) => {
                  setSelectedDate(e.target.value)
                  setSubmitOk(null)
                  setSubmitError(null)
                }}
              />
            </div>
            {scheduleForForm.slots.length > 1 ? (
              <div className="space-y-1">
                <Label
                  htmlFor="att-slot"
                  className="text-muted-foreground text-[11px] uppercase tracking-wide"
                >
                  Franja
                </Label>
                <NativeSelect
                  id="att-slot"
                  className="h-9"
                  value={slotStart}
                  onChange={(e) => {
                    setSlotStart(e.target.value)
                    setSubmitOk(null)
                    setSubmitError(null)
                  }}
                >
                  <option value="">Seleccionar hora…</option>
                  {scheduleForForm.slots.map((sl) => (
                    <option key={sl.start} value={sl.start}>
                      {sl.start} – {sl.end}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            ) : (
              <div className="hidden lg:block" />
            )}
            <div className="space-y-1 sm:col-span-2 lg:col-span-1">
              <Label
                htmlFor="att-search"
                className="text-muted-foreground text-[11px] uppercase tracking-wide"
              >
                Buscar
              </Label>
              <SearchInput
                id="att-search"
                placeholder="Nombre o cédula…"
                className="h-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="border-border/50 bg-muted/30 rounded-md border px-2.5 py-1.5 text-[11px] leading-snug">
            {!scheduleForForm.anyScheduled ? (
              <p className="text-muted-foreground">
                Sin horario en el curso: cualquier fecha hábil.
              </p>
            ) : scheduleForForm.day === null ? (
              <p className="text-amber-800 dark:text-amber-200">
                Fin de semana: no hay clase programada ese día.
              </p>
            ) : scheduleForForm.slots.length === 0 ? (
              <p className="text-amber-800 dark:text-amber-200">
                No hay clase los {ATTENDANCE_WEEKDAY_MSG[scheduleForForm.day]}.
              </p>
            ) : scheduleForForm.slots.length === 1 ? (
              <p className="text-muted-foreground">
                Franja: {scheduleForForm.slots[0].start} –{" "}
                {scheduleForForm.slots[0].end}
              </p>
            ) : (
              <p className="text-muted-foreground">
                Varios bloques: elige la franja antes de guardar.
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-muted-foreground flex items-center gap-1 pr-1 text-[11px] font-medium uppercase tracking-wide">
                <ListFilter className="size-3" />
                Vista
              </span>
              {(
                [
                  {
                    id: "all" as const,
                    label: "Todos",
                    count: filterCounts.all,
                    icon: Users,
                  },
                  {
                    id: "pending" as const,
                    label: "Pendientes",
                    count: filterCounts.pending,
                    icon: Clock,
                  },
                  {
                    id: "marked" as const,
                    label: "Marcados",
                    count: filterCounts.marked,
                    icon: UserCheck,
                  },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon
                return (
                  <Button
                    key={tab.id}
                    type="button"
                    size="sm"
                    variant={listFilter === tab.id ? "secondary" : "ghost"}
                    className={cn(
                      "h-8 gap-1 rounded-full px-2.5 text-xs",
                      listFilter === tab.id &&
                        "bg-secondary ring-primary/35 ring-2 shadow-sm"
                    )}
                    onClick={() => setListFilter(tab.id)}
                  >
                    <Icon className="size-3.5 opacity-80" />
                    {tab.label}
                    <span className="text-muted-foreground tabular-nums">
                      ({tab.count})
                    </span>
                  </Button>
                )
              })}
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="h-8 gap-1.5 text-xs"
                disabled={displayedStudents.length === 0 || saving}
                onClick={markAllVisiblePresent}
              >
                <CheckCircle2 className="size-3.5" />
                Presente ({displayedStudents.length})
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-muted-foreground h-8 text-xs"
                disabled={saving || stats.cambios === 0}
                onClick={clearLocalEdits}
              >
                Deshacer
              </Button>
            </div>
          </div>
        </div>
      </div>

      <CardContent
        className={cn(
          "relative pt-4 pb-8",
          stats.cambios > 0 && "pb-24 lg:pb-8"
        )}
      >
        {listLoading && students.length === 0 ? (
          <p className="text-muted-foreground flex items-center gap-2 text-sm">
            <RefreshCw className="size-4 animate-spin" />
            Cargando asistencia…
          </p>
        ) : students.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            No hay estudiantes en este curso.
          </p>
        ) : (
          <div className="space-y-4">
            <div className="-mx-1 rounded-lg border border-border/60">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50 hover:bg-muted/50">
                    <TableHead className="text-muted-foreground h-8 w-[100px] min-w-[88px] px-2 py-1 pl-3 text-left text-xs font-semibold tabular-nums">
                      Cédula
                    </TableHead>
                    <TableHead className="text-muted-foreground h-8 min-w-[120px] px-2 py-1 text-left text-xs font-semibold">
                      Estudiante
                    </TableHead>
                    <TableHead className="text-muted-foreground hidden h-8 min-w-[118px] px-2 py-1 text-left text-xs font-semibold md:table-cell">
                      Último registro
                    </TableHead>
                    <TableHead className="text-muted-foreground h-8 min-w-[188px] px-2 py-1 text-center text-xs font-semibold">
                      <span className="sr-only sm:not-sr-only">Este día</span>
                      <span className="sm:ml-0.5">({selectedDate})</span>
                    </TableHead>
                    <TableHead className="text-muted-foreground h-8 w-[88px] px-1 py-1 pr-2 text-right text-xs font-semibold">
                      <span className="sr-only">Acciones</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {displayedStudents.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        className="text-muted-foreground py-8 text-center text-xs"
                      >
                        {searchFiltered.length === 0
                          ? "Ningún estudiante coincide con la búsqueda."
                          : "Nadie en esta vista. Cambia el filtro o marca asistencia."}
                      </TableCell>
                    </TableRow>
                  ) : (
                    displayedStudents.map((s) => {
                      const sid = String(s._id)
                      const w = working[sid] ?? ""
                      const last = lastRecordBeforeDate(
                        courseRecords,
                        sid,
                        selectedDate
                      )
                      const savedToday = committedMap.get(sid)?.status
                      const rowDirty = w !== (savedToday ?? "")
                      const histRows = historyForStudentSorted(
                        courseRecords,
                        sid,
                        10
                      )

                      return (
                        <TableRow
                          key={sid}
                          className={cn(
                            "border-border/50 transition-colors",
                            rowTintForStatus(w),
                            rowDirty && "border-l-primary border-l-2"
                          )}
                        >
                          <TableCell className="text-muted-foreground px-2 py-1.5 pl-3 text-xs tabular-nums">
                            {s.documentId}
                          </TableCell>
                          <TableCell className="px-2 py-1.5 text-sm font-medium leading-tight">
                            <div className="flex min-w-0 items-center gap-2">
                              <EntityAvatar
                                imageUrl={s.photoUrl}
                                name={`${s.firstName} ${s.lastName}`}
                                size="xs"
                              />
                              <span className="min-w-0 truncate">
                                {s.firstName} {s.lastName}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="hidden px-2 py-1.5 md:table-cell">
                            {last ? (
                              <div className="flex flex-col gap-0.5">
                                <span className="text-muted-foreground text-[10px] leading-tight">
                                  {formatAttendanceDay(last.date)}
                                </span>
                                <StatusBadge status={last.status} />
                              </div>
                            ) : (
                              <span className="text-muted-foreground text-[10px]">
                                —
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="px-1 py-1">
                            <div className="flex flex-col items-center gap-1 sm:flex-row sm:justify-center sm:gap-1.5">
                              <StatusToggleGroup
                                value={w}
                                onChange={(v) => setStudentStatus(sid, v)}
                                disabled={saving}
                                size="sm"
                              />
                              {savedToday && !rowDirty ? (
                                <span className="text-muted-foreground hidden text-[9px] uppercase tracking-wide sm:inline">
                                  Ok
                                </span>
                              ) : null}
                            </div>
                          </TableCell>
                          <TableCell className="px-1 py-1 pr-2">
                            <div className="flex items-center justify-end gap-0">
                              <Popover>
                                <PopoverTrigger asChild>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-sm"
                                    className="text-muted-foreground hover:text-foreground size-8"
                                    aria-label={`Historial rápido: ${s.firstName} ${s.lastName}`}
                                  >
                                    <History className="size-3.5" />
                                  </Button>
                                </PopoverTrigger>
                                <PopoverContent
                                  align="end"
                                  side="left"
                                  className="w-[min(100vw-2rem,20rem)] p-0"
                                >
                                  <div className="border-border/60 bg-muted/30 border-b px-3 py-2">
                                    <p className="text-sm font-medium leading-tight">
                                      {s.firstName} {s.lastName}
                                    </p>
                                    <p className="text-muted-foreground text-[11px]">
                                      Últimas marcas en este curso
                                    </p>
                                  </div>
                                  <ul className="max-h-56 space-y-1 overflow-y-auto p-2">
                                    {histRows.length === 0 ? (
                                      <li className="text-muted-foreground px-1 py-2 text-center text-xs">
                                        Sin registros aún.
                                      </li>
                                    ) : (
                                      histRows.map((r) => (
                                        <li
                                          key={r._id}
                                          className="border-border/50 flex items-center justify-between gap-2 rounded-md border bg-background/60 px-2 py-1.5"
                                        >
                                          <span className="text-muted-foreground text-[10px]">
                                            {formatAttendanceDay(r.date)}
                                            {r.slotStart ? (
                                              <span className="ml-1 opacity-80">
                                                · {r.slotStart}
                                              </span>
                                            ) : null}
                                          </span>
                                          <StatusBadge status={r.status} />
                                        </li>
                                      ))
                                    )}
                                  </ul>
                                </PopoverContent>
                              </Popover>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-sm"
                                    className="text-muted-foreground hover:text-foreground size-8"
                                    aria-label={`Más opciones: ${s.firstName} ${s.lastName}`}
                                  >
                                    <MoreVertical className="size-3.5" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-52">
                                  <DropdownMenuItem
                                    onSelect={() => setInfoStudent(s)}
                                  >
                                    <Eye className="size-4" />
                                    Ver información del estudiante
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })
                  )}
                </TableBody>
              </Table>
            </div>

            {submitError ? (
              <p className="text-destructive text-sm" role="alert">
                {submitError}
              </p>
            ) : null}
            {submitOk ? (
              <p className="text-emerald-700 text-sm dark:text-emerald-400" role="status">
                {submitOk}
              </p>
            ) : null}

            <p className="text-muted-foreground max-w-2xl text-[11px] leading-relaxed">
              Los registros guardados para esta fecha se actualizan al volver a
              guardar. Usa &quot;Sincronizar&quot; si editas desde otro
              dispositivo.
            </p>
          </div>
        )}
      </CardContent>

      {stats.cambios > 0 ? (
        <div className="border-border/60 bg-background/95 supports-[backdrop-filter]:bg-background/85 fixed inset-x-0 bottom-0 z-40 border-t p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-4px_24px_rgba(0,0,0,0.08)] backdrop-blur-md lg:hidden">
          <Button
            type="button"
            size="lg"
            className="ring-primary/25 w-full gap-2 shadow-lg ring-2"
            disabled={saving || students.length === 0 || listLoading}
            onClick={() => void handleSaveAll()}
          >
            {saving ? (
              <>
                <RefreshCw className="size-4 animate-spin" />
                Guardando…
              </>
            ) : (
              <>
                <CheckCircle2 className="size-4" />
                Guardar {stats.cambios} cambio
                {stats.cambios === 1 ? "" : "s"}
              </>
            )}
          </Button>
        </div>
      ) : null}

      <Dialog
        open={infoStudent !== null}
        onOpenChange={(open) => !open && setInfoStudent(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {infoStudent
                ? `${infoStudent.firstName} ${infoStudent.lastName}`
                : "Estudiante"}
            </DialogTitle>
            <DialogDescription>
              Datos de la ficha del estudiante y, si faltan, los del curso en el
              que está matriculado.
            </DialogDescription>
          </DialogHeader>
          {infoStudent ? (
            <dl className="border-border/60 space-y-3 rounded-lg border bg-muted/15 p-4 text-sm">
              <div>
                <dt className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                  Cédula
                </dt>
                <dd className="mt-0.5 font-medium tabular-nums">
                  {infoStudent.documentId}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                  Grado · Paralelo
                </dt>
                <dd className="mt-0.5">
                  {gradeSectionLine(infoStudent.grade, infoStudent.section) ||
                    gradeSectionLine(course.grade, course.section) ||
                    "—"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                  Institución / escuela
                </dt>
                <dd className="mt-0.5">
                  {infoStudent.schoolName?.trim() ||
                    (course.institution
                      ? institutionLabel(course.institution)
                      : "") ||
                    "—"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                  Teléfono tutor
                </dt>
                <dd className="mt-0.5 tabular-nums">
                  {infoStudent.guardianPhone?.trim() || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                  Comunidad
                </dt>
                <dd className="mt-0.5">{infoStudent.community?.trim() || "—"}</dd>
              </div>
            </dl>
          ) : null}
        </DialogContent>
      </Dialog>
    </Card>
  )
}
