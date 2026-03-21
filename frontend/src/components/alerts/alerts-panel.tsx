"use client"

import {
  AlertTriangle,
  BarChart3,
  RefreshCw,
  User,
} from "lucide-react"
import Link from "next/link"
import { useCallback, useEffect, useState } from "react"

import { PageIntro } from "@/components/layout/page-intro"
import { useAuth } from "@/components/providers/auth-provider"
import { RiskLevelBadge } from "@/components/shared/risk-level-badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { NativeSelect } from "@/components/ui/native-select"
import { formatApiMessage } from "@/lib/api/errors"
import { fetchAtRiskStudents } from "@/lib/alerts/api"
import type { AtRiskStudent, RiskLevel } from "@/lib/alerts/types"

export function AlertsPanel() {
  const { user } = useAuth()
  const [minRisk, setMinRisk] = useState<RiskLevel | "">("")
  const [items, setItems] = useState<AtRiskStudent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setError(null)
    setLoading(true)
    try {
      const data = await fetchAtRiskStudents(
        minRisk || undefined
      )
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

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-3 py-8 sm:gap-8 sm:px-4 sm:py-10">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <PageIntro
          title="Alertas"
          description="Aquí ves a quién conviene vigilar: el sistema revisa las últimas asistencias (unas cuatro semanas) y señala si hay muchas faltas seguidas o poca asistencia. No sustituye el criterio del docente."
        />
        <div className="flex flex-wrap items-center gap-2">
          <NativeSelect
            value={minRisk}
            onChange={(e) =>
              setMinRisk((e.target.value as RiskLevel) || "")
            }
            className="w-[200px]"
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
        <ul className="grid gap-4 md:grid-cols-2">
          {items.map((row) => (
            <li key={row.student._id}>
              <Card className="border-border/80 h-full shadow-md ring-1 ring-black/5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg dark:ring-white/10">
                <CardHeader className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="bg-muted flex size-9 shrink-0 items-center justify-center rounded-lg">
                        <User className="text-muted-foreground size-4" />
                      </span>
                      <div className="min-w-0">
                        <CardTitle className="text-base leading-tight">
                          {row.student.firstName} {row.student.lastName}
                        </CardTitle>
                        <CardDescription className="truncate">
                          {row.student.grade} · {row.student.section} ·{" "}
                          {row.student.schoolName}
                        </CardDescription>
                      </div>
                    </div>
                    <RiskLevelBadge level={row.riskLevel} />
                  </div>
                  <p className="text-muted-foreground text-xs tabular-nums">
                    Cédula {row.student.documentId}
                  </p>
                </CardHeader>
                <CardContent className="space-y-4 pt-0">
                  <div>
                    <p className="text-muted-foreground mb-1.5 text-xs font-medium tracking-wide uppercase">
                      Por qué aparece aquí
                    </p>
                    <ul className="text-foreground/90 list-inside list-disc space-y-1 text-sm">
                      {row.reasons.map((r) => (
                        <li key={r}>{r}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="border-border/60 bg-muted/30 grid grid-cols-2 gap-2 rounded-lg border p-3 text-xs sm:grid-cols-4">
                    <MetricPill
                      label="Periodo"
                      value={`${row.metrics.windowDays} días`}
                    />
                    <MetricPill
                      label="Días con marca"
                      value={String(row.metrics.recordCount)}
                    />
                    <MetricPill
                      label="Asistió (%)"
                      value={
                        row.metrics.attendanceRatePercent != null
                          ? `${row.metrics.attendanceRatePercent}%`
                          : "—"
                      }
                    />
                    <MetricPill
                      label="Faltas seguidas"
                      value={String(row.metrics.consecutiveAbsences)}
                    />
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function MetricPill({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-muted-foreground">{label}</p>
      <p className="font-semibold tabular-nums">{value}</p>
    </div>
  )
}
