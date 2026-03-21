"use client"

import {
  AlertTriangle,
  BarChart3,
  CalendarDays,
  ClipboardList,
  History,
  Layers,
  RefreshCw,
} from "lucide-react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useCallback, useEffect, useMemo, useState, type ComponentType } from "react"

import { PageIntro } from "@/components/layout/page-intro"
import { EntityAvatar } from "@/components/media/entity-avatar"
import { useAuth } from "@/components/providers/auth-provider"
import {
  RiskLevelBadge,
  riskCardShellClass,
} from "@/components/shared/risk-level-badge"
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
import { NativeSelect } from "@/components/ui/native-select"
import { formatApiMessage } from "@/lib/api/errors"
import { fetchAtRiskStudents } from "@/lib/alerts/api"
import type { AtRiskStudent, RiskLevel } from "@/lib/alerts/types"
import { fetchAttendance } from "@/lib/attendance/api"
import { formatAttendanceDay } from "@/components/attendance/attendance-utils"
import type { AttendanceRecord } from "@/lib/attendance/types"
import {
  attendanceRecordCourseId,
  courseAttendanceLabel,
  isCourseRef,
} from "@/lib/attendance/types"
import { alertasStudentDomId } from "@/lib/notifications/dom-ids"
import { cn } from "@/lib/utils"

export function AlertsPanel() {
  const { user } = useAuth()
  const searchParams = useSearchParams()
  const highlightStudentId = searchParams.get("studentId")
  const [minRisk, setMinRisk] = useState<RiskLevel | "">("")
  const [items, setItems] = useState<AtRiskStudent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setError(null)
    setLoading(true)
    try {
      const data = await fetchAtRiskStudents(minRisk || undefined)
      setItems(data)
    } catch (e) {
      setError(formatApiMessage(e))
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [minRisk])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    if (!highlightStudentId || loading) return
    const el = document.getElementById(
      alertasStudentDomId(highlightStudentId)
    )
    if (!el) return

    let rafId = 0
    rafId = requestAnimationFrame(() => {
      el.scrollIntoView({ behavior: "smooth", block: "center" })
      el.classList.add(
        "ring-4",
        "ring-primary/45",
        "relative",
        "z-10",
        "rounded-xl",
        "shadow-lg",
        "transition-shadow",
        "duration-500"
      )
    })
    const clearHighlight = window.setTimeout(() => {
      el.classList.remove(
        "ring-4",
        "ring-primary/45",
        "relative",
        "z-10",
        "rounded-xl",
        "shadow-lg",
        "transition-shadow",
        "duration-500"
      )
    }, 4200)
    return () => {
      cancelAnimationFrame(rafId)
      window.clearTimeout(clearHighlight)
    }
  }, [highlightStudentId, loading, items])

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-3 py-8 sm:gap-8 sm:px-4 sm:py-10">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <PageIntro
          title="Alertas"
          description="Estudiantes con señales de riesgo según asistencia reciente (ventana de un mes). El color del borde y la etiqueta indican la gravedad. Revisa el motivo y actúa desde los accesos rápidos."
        />
        <div className="flex flex-wrap items-center gap-2">
          <NativeSelect
            value={minRisk}
            onChange={(e) =>
              setMinRisk((e.target.value as RiskLevel) || "")
            }
            className="h-10 w-[min(100%,220px)]"
            aria-label="Filtrar por nivel mínimo de riesgo"
          >
            <option value="">Todos los niveles (bajo, medio, alto)</option>
            <option value="medium">Medio y alto</option>
            <option value="high">Solo alto</option>
          </NativeSelect>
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
      </div>

      <Card className="border-primary/15 from-primary/5 bg-gradient-to-br to-card ring-primary/10 shadow-sm ring-1">
        <CardHeader className="flex flex-row items-start gap-3 space-y-0 pb-2">
          <span className="bg-primary/15 text-primary flex size-11 shrink-0 items-center justify-center rounded-xl">
            <BarChart3 className="size-5" />
          </span>
          <div>
            <CardDescription>Estudiantes con alerta activa</CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {loading ? "—" : items.length}
            </CardTitle>
          </div>
        </CardHeader>
      </Card>

      {loading ? (
        <p className="text-muted-foreground flex items-center gap-2 text-sm">
          <RefreshCw className="size-4 animate-spin" />
          Analizando asistencia…
        </p>
      ) : error ? (
        <p className="text-destructive text-sm" role="alert">
          {error}
        </p>
      ) : items.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-4 py-14 text-center">
            <span className="bg-muted text-muted-foreground flex size-14 items-center justify-center rounded-2xl">
              <AlertTriangle className="size-7" />
            </span>
            <div className="max-w-md space-y-1">
              <p className="font-medium">No hay alertas para lo que elegiste</p>
              <p className="text-muted-foreground text-sm">
                Puede que el filtro esté muy estricto, o que todavía no haya
                bastantes días de asistencia guardados para detectar problemas.
              </p>
            </div>
            <Button variant="secondary" asChild>
              <Link
                href={user?.role === "teacher" ? "/mis-cursos" : "/asistencia"}
              >
                {user?.role === "teacher"
                  ? "Ir a mis cursos"
                  : "Ir a asistencia"}
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <ul className="grid gap-5 md:grid-cols-2">
          {items.map((row) => (
            <li
              key={row.student._id}
              id={alertasStudentDomId(row.student._id)}
              className="scroll-mt-28"
            >
              <AtRiskStudentCard row={row} userRole={user?.role} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function AtRiskStudentCard({
  row,
  userRole,
}: {
  row: AtRiskStudent
  userRole: "admin" | "teacher" | undefined
}) {
  const { student, riskLevel, reasons, metrics } = row
  const attendance = attendanceVisual(metrics.attendanceRatePercent)
  const historyLink = attendanceHistoryHref(student.courseIds, userRole)
  const [attendanceModalOpen, setAttendanceModalOpen] = useState(false)
  const studentLabel = `${student.firstName} ${student.lastName}`

  return (
    <Card
      className={cn(
        "h-full overflow-hidden rounded-xl border border-border/80 shadow-md ring-1 ring-black/5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg dark:ring-white/10",
        riskCardShellClass(riskLevel)
      )}
    >
      <CardHeader className="space-y-0 pb-3 pt-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 gap-3">
            <span
              className={cn(
                "flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl shadow-inner ring-2 ring-background",
                avatarRingClass(riskLevel)
              )}
            >
              <EntityAvatar
                imageUrl={student.photoUrl}
                name={studentLabel}
                size="md"
                className="size-12 rounded-2xl ring-0"
              />
            </span>
            <div className="min-w-0 space-y-1">
              <CardTitle className="text-lg leading-tight font-semibold tracking-tight">
                {student.firstName} {student.lastName}
              </CardTitle>
              <p className="text-muted-foreground font-mono text-xs tabular-nums">
                Cédula {student.documentId}
              </p>
              <p className="text-muted-foreground line-clamp-2 text-xs leading-snug">
                {[student.grade, student.section].filter(Boolean).join(" · ") ||
                  "—"}
                {student.schoolName ? ` · ${student.schoolName}` : ""}
              </p>
            </div>
          </div>
          <RiskLevelBadge
            level={riskLevel}
            prominent
            className="self-start sm:mt-0"
          />
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pb-5 pt-0">
        <div className="border-amber-500/25 bg-amber-500/[0.07] dark:border-amber-500/35 dark:bg-amber-500/10 rounded-xl border p-3.5">
          <div className="mb-2.5 flex items-center gap-2">
            <span className="bg-amber-500/25 text-amber-900 dark:bg-amber-500/20 dark:text-amber-100 flex size-8 items-center justify-center rounded-lg">
              <ClipboardList className="size-4" />
            </span>
            <p className="text-amber-950 dark:text-amber-50 text-[11px] font-bold tracking-wide uppercase">
              Motivo de la alerta
            </p>
          </div>
          <ul className="space-y-2">
            {reasons.map((r) => (
              <li
                key={r}
                className="text-foreground/95 flex gap-2 text-sm leading-snug"
              >
                <span
                  className="text-amber-600 dark:text-amber-400 mt-1.5 size-1.5 shrink-0 rounded-full bg-current"
                  aria-hidden
                />
                <span>{r}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div
            className={cn(
              "col-span-2 rounded-xl border-2 p-3 shadow-sm sm:col-span-4",
              attendance.border,
              attendance.bg
            )}
          >
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-muted-foreground text-[10px] font-semibold tracking-wide uppercase">
                  Asistencia en el periodo
                </p>
                <p
                  className={cn(
                    "text-3xl font-bold tabular-nums tracking-tight",
                    attendance.text
                  )}
                >
                  {metrics.attendanceRatePercent != null
                    ? `${metrics.attendanceRatePercent}%`
                    : "—"}
                </p>
                <p className="text-muted-foreground mt-0.5 text-xs">
                  {attendance.caption}
                </p>
              </div>
              <div className="text-muted-foreground flex items-center gap-1 text-[11px]">
                <span className="tabular-nums">
                  {metrics.present + metrics.late} pres./tarde ·{" "}
                  {metrics.absent} aus.
                </span>
              </div>
            </div>
            <div className="bg-background/60 mt-3 h-2.5 overflow-hidden rounded-full">
              <div
                className={cn(
                  "h-full rounded-full transition-all",
                  attendance.bar
                )}
                style={{
                  width: `${metrics.attendanceRatePercent != null ? Math.min(100, Math.max(0, metrics.attendanceRatePercent)) : 0}%`,
                }}
              />
            </div>
          </div>

          <MetricBlock
            icon={CalendarDays}
            label="Periodo"
            value={`${metrics.windowDays} días`}
          />
          <MetricBlock
            icon={Layers}
            label="Días con marca"
            value={String(metrics.recordCount)}
          />
          <MetricBlock
            icon={BarChart3}
            label="Faltas seguidas"
            value={String(metrics.consecutiveAbsences)}
            highlight={metrics.consecutiveAbsences > 0}
          />
        </div>

        <div className="border-border/60 flex flex-wrap gap-2 border-t pt-4">
          {userRole === "teacher" ? (
            <>
              <Button
                type="button"
                size="sm"
                className="gap-2 shadow-sm"
                onClick={() => setAttendanceModalOpen(true)}
              >
                <History className="size-4" />
                Ver asistencia en curso
              </Button>
              <StudentCourseAttendanceModal
                open={attendanceModalOpen}
                onOpenChange={setAttendanceModalOpen}
                studentId={student._id}
                courseIds={student.courseIds}
                studentLabel={studentLabel}
              />
            </>
          ) : (
            <Button size="sm" className="gap-2 shadow-sm" asChild>
              <Link href={historyLink}>
                <History className="size-4" />
                Ir a asistencia
              </Link>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function StudentCourseAttendanceModal({
  open,
  onOpenChange,
  studentId,
  courseIds,
  studentLabel,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  studentId: string
  courseIds: string[]
  studentLabel: string
}) {
  const [records, setRecords] = useState<AttendanceRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const courseIdsKey = useMemo(() => [...courseIds].sort().join("|"), [courseIds])

  useEffect(() => {
    if (!open) return
    let cancelled = false
    setLoading(true)
    setError(null)
    void fetchAttendance({ studentId })
      .then((data) => {
        if (cancelled) return
        const allowed = new Set(courseIds)
        const filtered =
          allowed.size === 0
            ? data
            : data.filter((r) => {
                const cid = attendanceRecordCourseId(r)
                return cid != null && allowed.has(cid)
              })
        setRecords(filtered)
      })
      .catch((e) => {
        if (!cancelled) setError(formatApiMessage(e))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [open, studentId, courseIdsKey])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton
        className="flex max-h-[min(85vh,560px)] w-[calc(100%-1.5rem)] max-w-lg flex-col gap-0 overflow-hidden p-0 sm:max-w-lg"
      >
        <DialogHeader className="border-border/60 shrink-0 space-y-1 border-b px-4 py-3 pr-12">
          <DialogTitle className="text-base">Asistencia en curso</DialogTitle>
          <DialogDescription>
            {studentLabel}
            {courseIds.length > 0
              ? " · Registros en los cursos en los que está matriculado"
              : " · Todos los registros disponibles"}
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3 [scrollbar-gutter:stable]">
          {loading ? (
            <p className="text-muted-foreground flex items-center gap-2 text-sm">
              <RefreshCw className="size-4 animate-spin" />
              Cargando asistencias…
            </p>
          ) : error ? (
            <p className="text-destructive text-sm" role="alert">
              {error}
            </p>
          ) : records.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              No hay registros de asistencia para mostrar en este contexto.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {records.map((r) => {
                const course = isCourseRef(r.courseId) ? r.courseId : null
                const slot = r.slotStart?.trim()
                return (
                  <li
                    key={r._id}
                    className="border-border/70 bg-card/40 rounded-lg border px-3 py-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-foreground text-sm font-medium">
                        {formatAttendanceDay(r.date)}
                      </p>
                      <StatusBadge status={r.status} />
                    </div>
                    <p className="text-muted-foreground mt-1 text-xs">
                      {courseAttendanceLabel(course)}
                    </p>
                    {slot ? (
                      <p className="text-muted-foreground mt-0.5 font-mono text-[11px]">
                        Franja: {slot}
                      </p>
                    ) : null}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function avatarRingClass(level: RiskLevel): string {
  switch (level) {
    case "high":
      return "bg-red-500/15 text-red-800 ring-red-500/25 dark:bg-red-500/20 dark:text-red-100"
    case "medium":
      return "bg-amber-500/15 text-amber-900 ring-amber-500/25 dark:bg-amber-500/20 dark:text-amber-50"
    default:
      return "bg-sky-500/12 text-sky-900 ring-sky-500/25 dark:bg-sky-500/18 dark:text-sky-50"
  }
}

function attendanceVisual(rate: number | null): {
  bar: string
  text: string
  border: string
  bg: string
  caption: string
} {
  if (rate == null) {
    return {
      bar: "bg-muted-foreground/35",
      text: "text-muted-foreground",
      border: "border-border/80",
      bg: "bg-muted/20",
      caption: "Sin suficientes marcas en la ventana",
    }
  }
  if (rate < 50) {
    return {
      bar: "bg-red-500 dark:bg-red-500",
      text: "text-red-700 dark:text-red-300",
      border: "border-red-500/35",
      bg: "bg-red-500/[0.08] dark:bg-red-500/15",
      caption: "Por debajo del 50 % — priorizar seguimiento",
    }
  }
  if (rate < 75) {
    return {
      bar: "bg-amber-500 dark:bg-amber-400",
      text: "text-amber-800 dark:text-amber-200",
      border: "border-amber-500/40",
      bg: "bg-amber-500/[0.08] dark:bg-amber-500/12",
      caption: "Entre 50 % y 75 % — conviene observar",
    }
  }
  return {
    bar: "bg-emerald-500 dark:bg-emerald-400",
    text: "text-emerald-800 dark:text-emerald-200",
    border: "border-emerald-500/35",
    bg: "bg-emerald-500/[0.07] dark:bg-emerald-500/12",
    caption: "Asistencia relativamente estable",
  }
}

function MetricBlock({
  icon: Icon,
  label,
  value,
  highlight,
}: {
  icon: ComponentType<{ className?: string }>
  label: string
  value: string
  highlight?: boolean
}) {
  return (
    <div
      className={cn(
        "bg-muted/25 flex flex-col gap-1 rounded-lg border border-border/60 p-2.5",
        highlight &&
          "border-amber-500/40 bg-amber-500/[0.06] dark:bg-amber-500/10"
      )}
    >
      <div className="text-muted-foreground flex items-center gap-1.5">
        <Icon className="size-3.5 shrink-0 opacity-70" />
        <span className="text-[10px] font-semibold tracking-wide uppercase">
          {label}
        </span>
      </div>
      <p className="text-foreground text-base font-bold tabular-nums">
        {value}
      </p>
    </div>
  )
}

function attendanceHistoryHref(
  courseIds: string[],
  role: "admin" | "teacher" | undefined
): string {
  if (role === "teacher") {
    const first = courseIds[0]
    return first ? `/mis-cursos/${first}` : "/mis-cursos"
  }
  return "/asistencia"
}
