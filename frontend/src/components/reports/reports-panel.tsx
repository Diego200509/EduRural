"use client"

import {
  Bell,
  ClipboardCheck,
  LayoutDashboard,
  PieChart as PieChartIcon,
  RefreshCw,
  TrendingUp,
  Users,
} from "lucide-react"
import Link from "next/link"
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ComponentType,
  type ReactNode,
} from "react"
import {
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

import { fetchAtRiskStudents } from "@/lib/alerts/api"
import { formatApiMessage } from "@/lib/api/errors"
import { todayIsoLocal } from "@/lib/attendance/date-utils"
import { fetchReportsSummary } from "@/lib/reports/api"
import type {
  AttendanceStatusValue,
  ReportsSummary,
  ReportTrendPoint,
} from "@/lib/reports/types"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

const CHART_PRESENT = "#059669"
const CHART_LATE = "#d97706"
const CHART_ABSENT = "#e11d48"

function formatDateLabel(iso: string) {
  const d = new Date(iso + "T12:00:00")
  return d.toLocaleDateString("es-CO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  })
}

function formatShortDay(iso: string) {
  const d = new Date(iso + "T12:00:00")
  return d.toLocaleDateString("es-CO", { day: "numeric", month: "short" })
}

function formatPeriodLabel(fromIso: string, toIso: string) {
  if (fromIso === toIso) return formatDateLabel(fromIso)
  const a = new Date(fromIso + "T12:00:00")
  const b = new Date(toIso + "T12:00:00")
  const short = (d: Date) =>
    d.toLocaleDateString("es-CO", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
  return `${short(a)} — ${short(b)}`
}

function buildConclusions(
  data: ReportsSummary,
  alertsCount: number | null,
  singleDay: boolean
): string[] {
  const t = data.today
  const lines: string[] = []
  const scope = singleDay ? "esta fecha" : "el período seleccionado"

  if (t.totalRecords === 0) {
    lines.push(
      `No hay registros de asistencia guardados para ${scope}.`
    )
    if (data.totalStudents > 0) {
      lines.push(
        `Tienes ${data.totalStudents} estudiante(s) inscrito(s): al marcar asistencia verás gráficos y la tabla de detalle.`
      )
    }
    return finalizeAlerts(lines, alertsCount)
  }

  if (t.attendanceRatePercent != null) {
    const ctx = singleDay
      ? "Entre quienes ya tienen marca ese día"
      : "Entre todas las marcas del rango"
    if (t.attendanceRatePercent >= 85) {
      lines.push(`${ctx}, la asistencia es alta (presentes + tardes).`)
    } else if (t.attendanceRatePercent >= 60) {
      lines.push(
        `${ctx}, la asistencia es moderada; conviene revisar ausencias y tardanzas.`
      )
    } else {
      lines.push(
        `${ctx}, la asistencia es baja; prioriza seguimiento y contacto.`
      )
    }
  }

  if (t.absent > 0) {
    lines.push(
      `${t.absent} registro(s) como no asistió en ${singleDay ? "el día" : "el período"}.`
    )
  }
  if (t.late > 0) {
    lines.push(
      `${t.late} registro(s) como tarde en ${singleDay ? "el día" : "el período"}.`
    )
  }

  if (singleDay) {
    const pending = data.totalStudents - t.totalRecords
    if (pending > 0) {
      lines.push(
        `Respecto al total inscrito, aún falta registrar ${pending} estudiante(s) para esta fecha.`
      )
    } else if (data.totalStudents > 0 && t.totalRecords > 0) {
      lines.push(
        "Todos los estudiantes inscritos en tu alcance tienen registro para este día."
      )
    }
  } else {
    lines.push(
      `En el rango hay ${t.totalRecords} marca(s) acumuladas (puede haber más de una por estudiante entre días o cursos).`
    )
  }

  return finalizeAlerts(lines, alertsCount)
}

function finalizeAlerts(lines: string[], alertsCount: number | null): string[] {
  if (alertsCount != null) {
    if (alertsCount > 0) {
      lines.push(
        `Hay ${alertsCount} estudiante(s) en la lista de alertas de seguimiento.`
      )
    } else {
      lines.push(
        "No hay estudiantes en alerta con los criterios actuales del sistema."
      )
    }
  } else {
    lines.push(
      "No se pudo cargar el conteo de alertas; revisa la pantalla de alertas si lo necesitas."
    )
  }
  return lines
}

function statusBadgeProps(status: AttendanceStatusValue) {
  switch (status) {
    case "present":
      return {
        label: "A tiempo",
        className:
          "border-emerald-600/30 bg-emerald-600/12 text-emerald-900 dark:text-emerald-100",
      }
    case "late":
      return {
        label: "Tarde",
        className:
          "border-amber-600/35 bg-amber-500/15 text-amber-950 dark:text-amber-100",
      }
    case "absent":
      return {
        label: "No asistió",
        className:
          "border-rose-600/30 bg-rose-600/12 text-rose-900 dark:text-rose-100",
      }
    default:
      return {
        label: status,
        className: "border-border bg-muted text-muted-foreground",
      }
  }
}

export function ReportsPanel() {
  const [draftFrom, setDraftFrom] = useState(todayIsoLocal)
  const [draftTo, setDraftTo] = useState(todayIsoLocal)
  const [data, setData] = useState<ReportsSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [alertsCount, setAlertsCount] = useState<number | null>(null)

  const loadRange = useCallback(async (from: string, to: string) => {
    if (!from || !to || from > to) return
    setError(null)
    setLoading(true)
    try {
      const [summaryResult, alertsResult] = await Promise.allSettled([
        fetchReportsSummary(from, to),
        fetchAtRiskStudents(),
      ])

      if (summaryResult.status === "rejected") {
        setError(formatApiMessage(summaryResult.reason))
        setData(null)
      } else {
        setData(summaryResult.value)
      }

      if (alertsResult.status === "fulfilled") {
        setAlertsCount(alertsResult.value.length)
      } else {
        setAlertsCount(null)
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const from = todayIsoLocal()
    const to = todayIsoLocal()
    void loadRange(from, to)
  }, [loadRange])

  const rangeValid = Boolean(draftFrom && draftTo && draftFrom <= draftTo)

  const handleActualizar = () => {
    if (!rangeValid) return
    void loadRange(draftFrom, draftTo)
  }

  const t = data?.today
  const singleDay = Boolean(
    data && data.dateFrom === data.dateTo
  )
  const conclusions = useMemo(
    () =>
      data ? buildConclusions(data, alertsCount, singleDay) : [],
    [data, alertsCount, singleDay]
  )

  const pieSlices = useMemo(() => {
    if (!t || t.totalRecords === 0) return []
    return [
      { name: "A tiempo", value: t.present, fill: CHART_PRESENT },
      { name: "Tarde", value: t.late, fill: CHART_LATE },
      { name: "No asistió", value: t.absent, fill: CHART_ABSENT },
    ].filter((s) => s.value > 0)
  }, [t])

  const trendChartData = useMemo(() => {
    if (!data?.trend?.length) return []
    return data.trend.map((p: ReportTrendPoint) => ({
      ...p,
      shortLabel: formatShortDay(p.date),
      /** null = día sin marcas (la línea no conecta esos puntos) */
      rate: p.attendanceRatePercent,
    }))
  }, [data?.trend])

  return (
    <div className="bg-muted/30 min-h-full">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-3 py-6 sm:gap-8 sm:px-4 sm:py-8">
        <header className="border-border/80 bg-card/80 flex flex-col gap-4 rounded-xl border px-4 py-4 shadow-sm sm:px-5 lg:flex-row lg:items-start lg:justify-between lg:gap-8">
          <div className="min-w-0 w-full space-y-2 lg:min-w-[min(100%,16rem)] lg:flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <LayoutDashboard className="text-primary size-5 shrink-0 sm:size-6" />
              <h1 className="text-foreground text-xl font-semibold tracking-tight sm:text-2xl">
                Reportes
              </h1>
              {data ? (
                <span className="text-muted-foreground text-xs font-medium capitalize sm:text-sm">
                  · {formatPeriodLabel(data.dateFrom, data.dateTo)}
                </span>
              ) : null}
            </div>
            <p className="text-muted-foreground text-xs leading-relaxed sm:text-sm">
              Elige un rango (fecha inicio y fecha fin) y pulsa Actualizar. Los
              KPIs y gráficos resumen todas las marcas en ese período; el
              porcentaje usa solo quienes tienen registro en el rango.
            </p>
          </div>
          <div className="border-border/70 bg-muted/40 flex w-full shrink-0 flex-col gap-3 rounded-lg border p-3 sm:max-w-xl lg:w-[min(100%,22rem)] xl:w-[min(100%,26rem)]">
            <p className="text-foreground text-xs font-semibold tracking-wide uppercase">
              Rango de fechas
            </p>
            <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex min-w-0 flex-col gap-1.5">
                <label
                  htmlFor="report-from"
                  className="text-foreground text-xs font-medium"
                >
                  Fecha inicio
                </label>
                <Input
                  id="report-from"
                  type="date"
                  value={draftFrom}
                  onChange={(e) => setDraftFrom(e.target.value)}
                  className="bg-background border-border box-border h-10 w-full min-w-0 max-w-full font-medium shadow-xs"
                />
              </div>
              <div className="flex min-w-0 flex-col gap-1.5">
                <label
                  htmlFor="report-to"
                  className="text-foreground text-xs font-medium"
                >
                  Fecha fin
                </label>
                <Input
                  id="report-to"
                  type="date"
                  value={draftTo}
                  onChange={(e) => setDraftTo(e.target.value)}
                  className="bg-background border-border box-border h-10 w-full min-w-0 max-w-full font-medium shadow-xs"
                />
              </div>
            </div>
            <div className="flex w-full flex-col gap-2">
              <Button
                type="button"
                className="h-10 w-full gap-2 shadow-sm sm:w-auto sm:self-start"
                onClick={handleActualizar}
                disabled={!rangeValid || loading}
              >
                <RefreshCw
                  className={loading ? "size-4 animate-spin" : "size-4"}
                />
                Actualizar
              </Button>
              {!rangeValid ? (
                <p className="text-destructive text-xs leading-snug">
                  {draftFrom && draftTo && draftFrom > draftTo
                    ? "La fecha inicio no puede ser posterior a la fecha fin."
                    : "Completa fecha inicio y fecha fin para filtrar."}
                </p>
              ) : (
                <p className="text-muted-foreground text-xs leading-snug">
                  Pulsa Actualizar para cargar el reporte con este rango.
                </p>
              )}
            </div>
          </div>
        </header>

        {loading && !data ? (
          <p className="text-muted-foreground flex items-center gap-2 text-sm">
            <RefreshCw className="size-4 animate-spin" />
            Cargando reporte…
          </p>
        ) : error ? (
          <p className="text-destructive text-sm" role="alert">
            {error}
          </p>
        ) : data && t ? (
          <>
            <section aria-label="Indicadores del período">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <KpiCard
                  label="Estudiantes inscritos"
                  value={data.totalStudents}
                  hint="Alcance según tu rol (todos o tus cursos)"
                  icon={Users}
                  accent="slate"
                />
                <KpiCard
                  label="Marcaciones en el rango"
                  value={t.totalRecords}
                  hint="Total de registros en el período (puede repetir estudiante)"
                  icon={ClipboardCheck}
                  accent="blue"
                />
                <KpiCard
                  label="Asistencia en el rango"
                  value={
                    t.attendanceRatePercent != null
                      ? `${t.attendanceRatePercent}%`
                      : "—"
                  }
                  hint="Presentes + tardes / total de marcas en el rango"
                  icon={PieChartIcon}
                  accent="emerald"
                  valueIsText
                />
                <KpiCard
                  label="Alertas activas"
                  value={alertsCount ?? "—"}
                  hint={
                    alertsCount != null
                      ? "Estudiantes en lista de riesgo"
                      : "No se pudo cargar; abre Alertas"
                  }
                  icon={Bell}
                  accent="amber"
                  valueIsText={alertsCount == null}
                  footerLink={
                    <Link
                      href="/alertas"
                      className="text-primary text-xs font-medium hover:underline"
                    >
                      Ir a alertas →
                    </Link>
                  }
                />
              </div>
            </section>

            <section aria-label="Lectura rápida">
              <Card className="border-foreground/10 overflow-hidden shadow-sm">
                <CardHeader className="bg-primary/8 border-border/60 border-b py-3">
                  <CardTitle className="text-base font-semibold">
                    Lectura rápida
                  </CardTitle>
                  <CardDescription className="text-xs sm:text-sm">
                    Conclusiones automáticas a partir de los datos cargados
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-4">
                  <ul className="text-foreground/90 grid gap-2 text-sm sm:grid-cols-2">
                    {conclusions.map((line, i) => (
                      <li
                        key={i}
                        className="border-border/60 bg-muted/40 flex gap-2 rounded-lg border px-3 py-2"
                      >
                        <span className="text-primary mt-0.5 font-bold">·</span>
                        <span className="leading-snug">{line}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </section>

            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="border-foreground/10 shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">
                    Distribución en el rango
                  </CardTitle>
                  <CardDescription>
                    Proporción entre a tiempo, tarde y no asistió (todas las
                    marcas del período)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {pieSlices.length === 0 ? (
                    <div className="text-muted-foreground flex min-h-[220px] flex-col items-center justify-center gap-2 text-center text-sm">
                      <PieChartIcon className="size-10 opacity-40" />
                      Sin datos para graficar en este rango. Marca asistencia en
                      esas fechas.
                    </div>
                  ) : (
                    <div className="h-[260px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={pieSlices}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            innerRadius={58}
                            outerRadius={88}
                            paddingAngle={2}
                          >
                            {pieSlices.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.fill} />
                            ))}
                          </Pie>
                          <Tooltip
                            formatter={(value: number) => [
                              `${value} estudiante(s)`,
                              "",
                            ]}
                            contentStyle={{
                              borderRadius: "8px",
                              border: "1px solid oklch(0.9 0.02 95)",
                            }}
                          />
                          <Legend
                            verticalAlign="bottom"
                            height={36}
                            formatter={(value) => (
                              <span className="text-foreground text-xs">
                                {value}
                              </span>
                            )}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="border-foreground/10 shadow-sm">
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="text-primary size-4" />
                    <CardTitle className="text-base">
                      Tendencia (
                      {data.trend.length} día
                      {data.trend.length === 1 ? "" : "s"})
                    </CardTitle>
                  </div>
                  <CardDescription>
                    Porcentaje diario entre quienes tienen marca (un punto por
                    día del rango)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-[260px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={trendChartData}
                        margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          className="stroke-border/80"
                        />
                        <XAxis
                          dataKey="shortLabel"
                          tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                          tickLine={false}
                          axisLine={{ stroke: "var(--border)" }}
                        />
                        <YAxis
                          domain={[0, 100]}
                          width={36}
                          tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                          tickFormatter={(v) => `${v}%`}
                          tickLine={false}
                          axisLine={{ stroke: "var(--border)" }}
                        />
                        <Tooltip
                          formatter={(value) =>
                            typeof value === "number"
                              ? [`${value}%`, "Asistencia"]
                              : ["Sin marcas", ""]
                          }
                          labelFormatter={(_, items) => {
                            const p = items?.[0]?.payload as
                              | (ReportTrendPoint & { shortLabel?: string })
                              | undefined
                            return p?.date ? formatDateLabel(p.date) : ""
                          }}
                          contentStyle={{
                            borderRadius: "8px",
                            border: "1px solid oklch(0.9 0.02 95)",
                          }}
                        />
                        <Line
                          type="monotone"
                          dataKey="rate"
                          name="Asistencia"
                          stroke={CHART_PRESENT}
                          strokeWidth={2.5}
                          dot={{ r: 3, strokeWidth: 2, fill: "var(--card)" }}
                          activeDot={{ r: 5 }}
                          connectNulls={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                  <p className="text-muted-foreground mt-2 text-xs">
                    Los días sin registros no dibujan punto: la línea salta hasta
                    el siguiente día con datos.
                  </p>
                </CardContent>
              </Card>
            </div>

            <section aria-label="Cómo llegaron en el período">
              <Card className="border-foreground/10 shadow-md">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">
                    Cómo llegaron en el período
                  </CardTitle>
                  <CardDescription>
                    Barra proporcional según todas las marcaciones del rango
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {t.totalRecords === 0 ? (
                    <p className="text-muted-foreground text-sm">
                      Aún no hay proporción que mostrar.
                    </p>
                  ) : (
                    <>
                      <div className="flex h-4 w-full overflow-hidden rounded-full ring-1 ring-black/10 dark:ring-white/15">
                        {t.present > 0 ? (
                          <div
                            className="bg-emerald-600 transition-all"
                            style={{
                              width: `${(t.present / t.totalRecords) * 100}%`,
                            }}
                            title={`A tiempo: ${t.present}`}
                          />
                        ) : null}
                        {t.late > 0 ? (
                          <div
                            className="bg-amber-500 transition-all"
                            style={{
                              width: `${(t.late / t.totalRecords) * 100}%`,
                            }}
                            title={`Tarde: ${t.late}`}
                          />
                        ) : null}
                        {t.absent > 0 ? (
                          <div
                            className="bg-rose-600 transition-all"
                            style={{
                              width: `${(t.absent / t.totalRecords) * 100}%`,
                            }}
                            title={`No asistió: ${t.absent}`}
                          />
                        ) : null}
                      </div>
                      <div className="grid gap-3 sm:grid-cols-3">
                        <ArrivalStat
                          label="A tiempo"
                          count={t.present}
                          total={t.totalRecords}
                          colorClass="bg-emerald-600"
                        />
                        <ArrivalStat
                          label="Tarde"
                          count={t.late}
                          total={t.totalRecords}
                          colorClass="bg-amber-500"
                        />
                        <ArrivalStat
                          label="No asistió"
                          count={t.absent}
                          total={t.totalRecords}
                          colorClass="bg-rose-600"
                        />
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </section>

            <section aria-label="Detalle por estudiante">
              <Card className="border-foreground/10 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-base">
                    Detalle del período
                  </CardTitle>
                  <CardDescription>
                    Marcaciones incluidas entre las fechas del filtro
                  </CardDescription>
                </CardHeader>
                <CardContent className="px-0 sm:px-6">
                  {data.detail.length === 0 ? (
                    <p className="text-muted-foreground px-6 pb-4 text-sm">
                      No hay filas para mostrar. Cuando registres asistencia,
                      aparecerán aquí.
                    </p>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow className="hover:bg-transparent">
                          <TableHead className="pl-6">Fecha</TableHead>
                          <TableHead>Estudiante</TableHead>
                          <TableHead>Grado</TableHead>
                          <TableHead>Paralelo</TableHead>
                          <TableHead>Curso</TableHead>
                          <TableHead className="pr-6">Estado</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {data.detail.map((row, idx) => {
                          const st = statusBadgeProps(row.status)
                          return (
                            <TableRow
                              key={`${row.recordDate}-${row.studentId}-${row.courseName ?? "sincurso"}-${idx}`}
                            >
                              <TableCell className="text-muted-foreground whitespace-nowrap pl-6 text-xs sm:text-sm">
                                {formatShortDay(row.recordDate)}
                              </TableCell>
                              <TableCell className="text-foreground max-w-[200px] truncate font-medium">
                                {row.fullName}
                              </TableCell>
                              <TableCell>{row.grade}</TableCell>
                              <TableCell>{row.section}</TableCell>
                              <TableCell className="text-muted-foreground max-w-[160px] truncate">
                                {row.courseName ?? "—"}
                              </TableCell>
                              <TableCell className="pr-6">
                                <Badge
                                  variant="outline"
                                  className={st.className}
                                >
                                  {st.label}
                                </Badge>
                              </TableCell>
                            </TableRow>
                          )
                        })}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </section>
          </>
        ) : null}
      </div>
    </div>
  )
}

function ArrivalStat({
  label,
  count,
  total,
  colorClass,
}: {
  label: string
  count: number
  total: number
  colorClass: string
}) {
  const pct =
    total > 0 ? Math.round((count / total) * 1000) / 10 : 0
  return (
    <div className="border-border/80 bg-card flex items-start gap-3 rounded-lg border p-3 shadow-xs">
      <span
        className={`mt-1 size-2.5 shrink-0 rounded-full ${colorClass} ring-2 ring-black/5 dark:ring-white/10`}
      />
      <div>
        <p className="text-muted-foreground text-xs font-medium uppercase tracking-wide">
          {label}
        </p>
        <p className="text-foreground text-2xl font-semibold tabular-nums">
          {count}
        </p>
        <p className="text-muted-foreground text-xs">{pct}% del total marcado</p>
      </div>
    </div>
  )
}

function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  accent,
  valueIsText,
  footerLink,
}: {
  label: string
  value: number | string
  hint: string
  icon: ComponentType<{ className?: string }>
  accent: "slate" | "blue" | "emerald" | "amber"
  valueIsText?: boolean
  footerLink?: ReactNode
}) {
  const ring = {
    slate:
      "bg-slate-600/12 text-slate-800 ring-slate-600/20 dark:text-slate-100",
    blue: "bg-sky-600/12 text-sky-900 ring-sky-600/25 dark:text-sky-100",
    emerald:
      "bg-emerald-600/12 text-emerald-900 ring-emerald-600/25 dark:text-emerald-100",
    amber:
      "bg-amber-500/14 text-amber-950 ring-amber-500/30 dark:text-amber-100",
  }[accent]

  return (
    <Card className="border-foreground/12 hover:border-primary/25 group shadow-sm transition-colors">
      <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
        <div className="min-w-0 space-y-1 pr-2">
          <CardDescription className="text-foreground/70 text-[11px] font-semibold tracking-wide uppercase">
            {label}
          </CardDescription>
          <CardTitle
            className={`text-foreground font-bold tabular-nums ${valueIsText ? "text-xl sm:text-2xl" : "text-2xl sm:text-3xl"}`}
          >
            {value}
          </CardTitle>
        </div>
        <span
          className={`flex size-10 shrink-0 items-center justify-center rounded-xl ring-1 ${ring}`}
        >
          <Icon className="size-5" />
        </span>
      </CardHeader>
      <CardContent className="space-y-2 pt-0">
        <p className="text-muted-foreground text-xs leading-snug">{hint}</p>
        {footerLink}
      </CardContent>
    </Card>
  )
}
