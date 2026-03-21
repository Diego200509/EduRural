"use client"

import {
  CalendarDays,
  ClipboardCheck,
  PieChart,
  RefreshCw,
  UserMinus,
  UserX,
  Users,
} from "lucide-react"
import Link from "next/link"
import { useCallback, useEffect, useState, type ComponentType } from "react"

import { PageIntro } from "@/components/layout/page-intro"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { formatApiMessage } from "@/lib/api/errors"
import { todayIsoLocal } from "@/lib/attendance/date-utils"
import { fetchReportsSummary } from "@/lib/reports/api"
import type { ReportsSummary } from "@/lib/reports/types"

function formatDateLabel(iso: string) {
  const d = new Date(iso + "T12:00:00")
  return d.toLocaleDateString("es-CO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  })
}

export function ReportsPanel() {
  const [date, setDate] = useState(todayIsoLocal)
  const [data, setData] = useState<ReportsSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setError(null)
    setLoading(true)
    try {
      const summary = await fetchReportsSummary(date)
      setData(summary)
    } catch (e) {
      setError(formatApiMessage(e))
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [date])

  useEffect(() => {
    void load()
  }, [load])

  const t = data?.today

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-3 py-8 sm:gap-8 sm:px-4 sm:py-10">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <PageIntro
          title="Reportes"
          description="Elige un día y revisa de un vistazo cuántos estudiantes hay en el sistema, cuántas asistencias marcaste ese día y cuántos vinieron, llegaron tarde o faltaron. El porcentaje solo cuenta lo que ya guardaste para esa fecha."
        />
        <div className="flex flex-wrap items-end gap-2">
          <div className="space-y-1">
            <label
              htmlFor="report-date"
              className="text-muted-foreground text-xs font-medium"
            >
              Fecha del reporte
            </label>
            <Input
              id="report-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-[180px]"
            />
          </div>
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

      {data ? (
        <p className="text-muted-foreground -mt-4 text-sm capitalize">
          {formatDateLabel(data.date)}
        </p>
      ) : null}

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
          <section aria-label="Números del día">
            <h2 className="text-foreground mb-4 text-sm font-semibold md:text-base">
              Resumen del día
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <ReportMetricCard
                label="Estudiantes inscritos"
                value={data.totalStudents}
                hint="Todos los que tienes dados de alta"
                icon={Users}
                tone="primary"
              />
              <ReportMetricCard
                label="Marcaciones ese día"
                value={t.totalRecords}
                hint="Cuántas veces guardaste asistencia (una por estudiante)"
                icon={ClipboardCheck}
                tone="default"
              />
              <ReportMetricCard
                label="Asistencia del día"
                value={
                  t.attendanceRatePercent != null
                    ? `${t.attendanceRatePercent}%`
                    : "—"
                }
                hint="Entre quienes tienen marca: cuántos vinieron o llegaron tarde"
                icon={PieChart}
                tone="emerald"
                valueIsText
              />
            </div>
          </section>

          <section aria-label="Presentes, tardes y ausentes">
            <h2 className="text-foreground mb-4 text-sm font-semibold md:text-base">
              Cómo llegaron ese día
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <ReportMetricCard
                label="A tiempo"
                value={t.present}
                hint="Marcados como presentes"
                icon={Users}
                tone="emerald"
              />
              <ReportMetricCard
                label="Tarde"
                value={t.late}
                hint="Llegaron pero tarde"
                icon={CalendarDays}
                tone="amber"
              />
              <ReportMetricCard
                label="No asistió"
                value={t.absent}
                hint="Marcados como ausentes"
                icon={UserX}
                tone="rose"
              />
            </div>
          </section>

          <Card className="border-dashed">
            <CardContent className="flex flex-col items-start gap-3 py-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 text-sm">
                <UserMinus className="text-muted-foreground size-4" />
                <span>
                  ¿Quieres ver a quién conviene llamar o visitar? Mira la
                  pantalla de alertas.
                </span>
              </div>
              <Button variant="secondary" asChild>
                <Link href="/alertas">Ver alertas</Link>
              </Button>
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  )
}

function ReportMetricCard({
  label,
  value,
  hint,
  icon: Icon,
  tone,
  valueIsText,
}: {
  label: string
  value: number | string
  hint: string
  icon: ComponentType<{ className?: string }>
  tone: "primary" | "default" | "emerald" | "amber" | "rose"
  valueIsText?: boolean
}) {
  const toneIcon = {
    primary: "bg-primary/15 text-primary ring-primary/20",
    default: "bg-muted text-muted-foreground ring-border",
    emerald:
      "bg-emerald-500/12 text-emerald-700 ring-emerald-500/25 dark:text-emerald-300",
    amber:
      "bg-amber-500/12 text-amber-800 ring-amber-500/30 dark:text-amber-200",
    rose: "bg-rose-500/12 text-rose-800 ring-rose-500/25 dark:text-rose-200",
  }[tone]

  return (
    <Card className="border-border/80 group overflow-hidden shadow-sm ring-1 ring-black/5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:ring-white/10">
      <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
        <div className="space-y-1">
          <CardDescription className="text-xs font-medium tracking-wide uppercase">
            {label}
          </CardDescription>
          <CardTitle
            className={`font-semibold tabular-nums ${valueIsText ? "text-xl" : "text-2xl"}`}
          >
            {value}
          </CardTitle>
        </div>
        <span
          className={`flex size-10 shrink-0 items-center justify-center rounded-xl ring-1 transition-transform group-hover:scale-105 ${toneIcon}`}
        >
          <Icon className="size-5" />
        </span>
      </CardHeader>
      <CardContent className="pt-0">
        <p className="text-muted-foreground text-xs leading-snug">{hint}</p>
      </CardContent>
    </Card>
  )
}
