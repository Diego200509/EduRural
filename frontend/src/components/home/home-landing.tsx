import {
  ArrowRight,
  BarChart3,
  BookOpen,
  ClipboardCheck,
  Clock,
  MapPin,
  Sparkles,
  UserX,
  Users,
} from "lucide-react"
import Link from "next/link"
import type { ComponentType } from "react"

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
  attendanceDateToInputValue,
  todayIsoLocal,
} from "@/lib/attendance/date-utils"
import type { DashboardData } from "@/lib/home/dashboard-data"
import type { UserRole } from "@/lib/auth/types"

function formatDayShort(iso: string) {
  if (!iso) return "—"
  const d = new Date(iso)
  return d.toLocaleDateString("es-CO", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  })
}

function formatRelativeHint(iso: string) {
  if (!iso) return ""
  const key = attendanceDateToInputValue(iso)
  const today = todayIsoLocal()
  const yesterday = (() => {
    const d = new Date()
    d.setDate(d.getDate() - 1)
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, "0")
    const day = String(d.getDate()).padStart(2, "0")
    return `${y}-${m}-${day}`
  })()
  if (key === today) return "Hoy"
  if (key === yesterday) return "Ayer"
  return formatDayShort(iso)
}

interface HomeLandingProps {
  data: DashboardData
  viewerRole: UserRole
}

export function HomeLanding({ data, viewerRole }: HomeLandingProps) {
  const { totalStudents, attendancesToday, absentToday, lastRecord, recent, ok } =
    data
  const isTeacher = viewerRole === "teacher"
  const attendanceHubHref = isTeacher ? "/mis-cursos" : "/asistencia"

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-3 py-8 sm:gap-10 sm:px-4 sm:py-10 md:gap-12 md:py-12">
      {!ok ? (
        <p
          className="text-muted-foreground border-border/80 bg-muted/40 rounded-xl border px-4 py-3 text-center text-sm"
          role="status"
        >
          No pudimos cargar los números de la página. Comprueba que la
          aplicación esté conectada al servidor e inténtalo otra vez.
        </p>
      ) : null}

      <section className="border-border/70 bg-card/90 relative overflow-hidden rounded-2xl border shadow-md ring-1 ring-black/5 dark:ring-white/10">
        <div className="from-primary/15 pointer-events-none absolute -right-20 -top-24 size-80 rounded-full bg-gradient-to-br to-transparent blur-3xl" />
        <div className="from-primary/8 pointer-events-none absolute -bottom-16 -left-16 size-64 rounded-full bg-gradient-to-tr to-transparent blur-2xl" />
        <div className="relative grid items-center gap-6 p-4 sm:gap-8 sm:p-6 md:grid-cols-2 md:gap-10 md:p-8 lg:p-10">
          <div className="flex flex-col gap-3 sm:gap-4">
            <p className="text-primary inline-flex w-fit max-w-full items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-2.5 py-1 text-[0.65rem] font-semibold tracking-wide uppercase sm:px-3 sm:text-xs">
              <MapPin className="size-3.5 shrink-0" aria-hidden />
              Zona rural
            </p>
            <h1 className="text-foreground text-xl font-semibold leading-snug tracking-tight sm:text-2xl md:text-3xl lg:text-[1.75rem] lg:leading-tight">
              Menos deserción,{" "}
              <span className="text-primary">más permanencia</span> escolar
            </h1>
            <p className="text-muted-foreground max-w-md text-sm leading-relaxed sm:text-[0.95rem]">
              {isTeacher
                ? "Desde cada curso ves el horario, la lista de estudiantes y registras la asistencia en el mismo lugar, pensado para aulas con poca señal."
                : "Anota a tus estudiantes y el día a día de la asistencia en una pantalla sencilla, pensada para aulas con poca señal de internet."}
            </p>
            <div className="flex flex-col gap-2 pt-1 min-[400px]:flex-row min-[400px]:flex-wrap">
              {isTeacher ? (
                <>
                  <Button
                    size="default"
                    className="w-full gap-1.5 shadow-sm min-[400px]:w-auto"
                    asChild
                  >
                    <Link href="/mis-cursos">
                      Mis cursos
                      <ArrowRight className="size-4" />
                    </Link>
                  </Button>
                  <Button
                    size="default"
                    variant="outline"
                    className="w-full gap-1.5 min-[400px]:w-auto"
                    asChild
                  >
                    <Link href="/alertas">
                      Alertas
                      <ArrowRight className="size-4" />
                    </Link>
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    size="default"
                    className="w-full gap-1.5 shadow-sm min-[400px]:w-auto"
                    asChild
                  >
                    <Link href="/estudiantes">
                      Estudiantes
                      <ArrowRight className="size-4" />
                    </Link>
                  </Button>
                  <Button
                    size="default"
                    variant="outline"
                    className="w-full gap-1.5 min-[400px]:w-auto"
                    asChild
                  >
                    <Link href="/asistencia">
                      Asistencia
                      <ArrowRight className="size-4" />
                    </Link>
                  </Button>
                </>
              )}
            </div>
          </div>

          <div className="border-border/60 bg-muted/25 flex flex-col gap-3 rounded-xl border p-4 shadow-inner sm:gap-4 sm:p-5">
            <div className="flex items-center gap-2 text-sm font-medium">
              <Sparkles className="text-primary size-4" />
              Resumen rápido
            </div>
            <ul className="text-muted-foreground space-y-3 text-sm leading-relaxed">
              <li className="flex gap-2">
                <span className="bg-primary/20 text-primary mt-1.5 size-1.5 shrink-0 rounded-full" />
                {isTeacher
                  ? "En cada curso ves la lista con datos de contacto cuando los necesites."
                  : "Lista de estudiantes con datos de contacto cuando los necesites."}
              </li>
              <li className="flex gap-2">
                <span className="bg-primary/20 text-primary mt-1.5 size-1.5 shrink-0 rounded-full" />
                {isTeacher
                  ? "Marcas presente, tarde o ausente por día; el historial queda en el mismo curso."
                  : "Cada día marcas quién vino, llegó tarde o faltó, y queda guardado para consultar después."}
              </li>
              <li className="flex gap-2">
                <span className="bg-primary/20 text-primary mt-1.5 size-1.5 shrink-0 rounded-full" />
                En inicio ves números útiles y lo último que se registró.
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section aria-label="Resumen">
        <h2 className="text-foreground mb-4 text-sm font-semibold tracking-tight md:mb-5 md:text-base">
          En resumen
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            label="Estudiantes"
            value={totalStudents}
            hint="En el padrón"
            icon={Users}
            tone="primary"
          />
          <MetricCard
            label="Asistencias hoy"
            value={attendancesToday}
            hint="Lo marcado para hoy"
            icon={ClipboardCheck}
            tone="default"
          />
          <MetricCard
            label="Ausentes hoy"
            value={absentToday}
            hint="Marcados ausentes hoy"
            icon={UserX}
            tone="amber"
          />
          <MetricCard
            label="Último registro"
            value={lastRecord ? formatRelativeHint(lastRecord.dateIso) : "—"}
            hint={
              lastRecord
                ? `${lastRecord.studentLabel} · ${formatDayShort(lastRecord.dateIso)}`
                : "Sin datos aún"
            }
            icon={Clock}
            tone="muted"
            valueIsText
          />
        </div>
      </section>

      <section aria-label="Accesos principales">
        <h2 className="text-foreground mb-4 text-sm font-semibold tracking-tight md:mb-5 md:text-base">
          Qué puedes hacer
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {isTeacher ? (
            <>
              <ModuleCard
                href="/mis-cursos"
                title="Mis cursos"
                description="Horario semanal, estudiantes matriculados y registro de asistencia por curso."
                icon={BookOpen}
                statLabel="En la lista"
                statValue={String(totalStudents)}
                footNote="Abrir mis cursos"
              />
              <ModuleCard
                href="/reportes"
                title="Reportes"
                description="Resúmenes y métricas para dar seguimiento a la permanencia escolar."
                icon={BarChart3}
                statLabel="Hoy"
                statValue={String(attendancesToday)}
                footNote="Ver reportes"
              />
            </>
          ) : (
            <>
              <ModuleCard
                href="/estudiantes"
                title="Estudiantes"
                description="Alta de datos, escuela, curso y teléfono del familiar si lo tienes."
                icon={BookOpen}
                statLabel="En la lista"
                statValue={String(totalStudents)}
                footNote="Ir a estudiantes"
              />
              <ModuleCard
                href="/asistencia"
                title="Asistencia"
                description="Presente, ausente o tarde por día con historial filtrable."
                icon={ClipboardCheck}
                statLabel="Hoy"
                statValue={String(attendancesToday)}
                footNote="Ver historial"
              />
            </>
          )}
        </div>
      </section>

      <section aria-label="Últimas asistencias">
        <div className="mb-4 flex flex-col gap-1 sm:mb-5 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="text-foreground text-sm font-semibold tracking-tight md:text-base">
            Lo último en asistencia
          </h2>
          <Link
            href={attendanceHubHref}
            className="text-primary text-sm font-medium hover:underline"
          >
            {isTeacher ? "Ir a mis cursos" : "Ir a asistencia"}
          </Link>
        </div>
        <Card className="border-border/80 overflow-hidden shadow-sm ring-1 ring-black/5 transition-shadow hover:shadow-md dark:ring-white/10">
          <CardHeader className="border-border/60 bg-muted/30 border-b py-4">
            <CardTitle className="text-base">Últimos registros</CardTitle>
            <CardDescription>
              Las marcas más nuevas que aparecen en el sistema.
            </CardDescription>
          </CardHeader>
          <CardContent className="px-0 pt-0">
            {recent.length === 0 ? (
              <p className="text-muted-foreground px-6 py-10 text-center text-sm">
                Aún no hay registros de asistencia.
              </p>
            ) : (
              <ul className="divide-border/60 divide-y">
                {recent.map((row) => (
                  <li
                    key={row.id}
                    className="hover:bg-muted/40 flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition-colors sm:flex-nowrap"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-foreground truncate text-sm font-medium">
                        {row.studentLabel}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        {formatDayShort(row.dateIso)}
                      </p>
                    </div>
                    <StatusBadge status={row.status} />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  )
}

function MetricCard({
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
  tone: "primary" | "default" | "amber" | "muted"
  valueIsText?: boolean
}) {
  const toneIcon = {
    primary: "bg-primary/15 text-primary ring-primary/20",
    default: "bg-emerald-500/12 text-emerald-700 ring-emerald-500/20 dark:text-emerald-300",
    amber: "bg-amber-500/12 text-amber-800 ring-amber-500/25 dark:text-amber-200",
    muted: "bg-muted text-muted-foreground ring-border",
  }[tone]

  return (
    <Card className="border-border/70 group relative overflow-hidden shadow-sm ring-1 ring-black/5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:ring-white/10">
      <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
        <div className="space-y-1">
          <CardDescription className="text-xs font-medium tracking-wide uppercase">
            {label}
          </CardDescription>
          <CardTitle
            className={`font-semibold tabular-nums tracking-tight ${valueIsText ? "text-lg" : "text-2xl"}`}
          >
            {value}
          </CardTitle>
        </div>
        <span
          className={`flex size-10 shrink-0 items-center justify-center rounded-xl ring-1 transition-transform duration-200 group-hover:scale-105 ${toneIcon}`}
        >
          <Icon className="size-5" aria-hidden />
        </span>
      </CardHeader>
      <CardContent className="pt-0">
        <p className="text-muted-foreground line-clamp-2 text-xs leading-snug">
          {hint}
        </p>
      </CardContent>
    </Card>
  )
}

function ModuleCard({
  href,
  title,
  description,
  icon: Icon,
  statLabel,
  statValue,
  footNote,
}: {
  href: string
  title: string
  description: string
  icon: ComponentType<{ className?: string }>
  statLabel: string
  statValue: string
  footNote: string
}) {
  return (
    <Card className="border-border/80 group relative overflow-hidden shadow-md ring-1 ring-black/5 transition-all duration-200 hover:-translate-y-1 hover:border-primary/25 hover:shadow-lg dark:ring-white/10">
      <div className="from-primary/8 pointer-events-none absolute inset-0 bg-gradient-to-br to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
      <CardHeader className="relative flex flex-row items-start gap-4 space-y-0 pb-3">
        <span className="bg-primary/12 text-primary ring-primary/15 flex size-12 shrink-0 items-center justify-center rounded-2xl ring-1 transition-all duration-200 group-hover:bg-primary/18 group-hover:ring-primary/25">
          <Icon className="size-6" aria-hidden />
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <CardTitle className="text-lg">{title}</CardTitle>
            <span className="text-muted-foreground bg-background/80 flex items-baseline gap-1 rounded-lg border border-border/60 px-2.5 py-1 text-xs tabular-nums shadow-sm">
              <span className="font-medium text-foreground">{statValue}</span>
              <span>{statLabel}</span>
            </span>
          </div>
          <CardDescription className="text-sm leading-relaxed">
            {description}
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="relative pt-0">
        <Button
          variant="secondary"
          className="group/btn w-full gap-2 sm:w-auto"
          asChild
        >
          <Link href={href}>
            {footNote}
            <ArrowRight className="size-4 transition-transform group-hover/btn:translate-x-0.5" />
          </Link>
        </Button>
      </CardContent>
    </Card>
  )
}
