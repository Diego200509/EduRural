"use client"

import { cn } from "@/lib/utils"
import {
  WEEKDAY_KEYS,
  WEEKDAY_LABELS,
} from "@/lib/course-schedule"
import type { WeeklySchedule } from "@/lib/courses/types"

type Props = {
  schedule: WeeklySchedule
  className?: string
  /** Texto cuando no hay franjas (vista docente vs. admin) */
  emptyHint?: string
  /** Título sobre la rejilla */
  title?: string
}

export function WeeklySchedulePreview({
  schedule,
  className,
  emptyHint = "Sin franjas: agrega horarios de lunes a viernes para ver la vista previa.",
  title = "Vista previa del horario (lunes a viernes)",
}: Props) {
  const hasAny = WEEKDAY_KEYS.some((k) => (schedule[k] ?? []).length > 0)
  if (!hasAny) {
    return (
      <p className="text-muted-foreground rounded-lg border border-dashed px-3 py-6 text-center text-sm">
        {emptyHint}
      </p>
    )
  }

  return (
    <div
      className={cn(
        "rounded-xl border border-border/60 bg-muted/10 p-3",
        className
      )}
    >
      <p className="text-muted-foreground mb-2 text-xs font-medium">{title}</p>
      <div className="grid grid-cols-5 gap-2 sm:gap-3">
        {WEEKDAY_KEYS.map((day) => (
          <div
            key={day}
            className="border-border/50 flex min-h-[100px] flex-col gap-1 rounded-lg border bg-background/80 p-1.5 shadow-sm"
          >
            <div className="text-muted-foreground text-center text-[10px] font-semibold uppercase tracking-wide">
              {WEEKDAY_LABELS[day]}
            </div>
            <div className="flex flex-1 flex-col justify-start gap-1">
              {(schedule[day] ?? []).length ? (
                (schedule[day] ?? []).map((s, i) => (
                  <div
                    key={`${day}-${i}-${s.start}`}
                    className="bg-primary/90 rounded-md px-1 py-1 text-center text-[10px] font-medium text-primary-foreground shadow-sm"
                  >
                    {s.start} – {s.end}
                  </div>
                ))
              ) : (
                <span className="text-muted-foreground flex flex-1 items-center justify-center text-[10px]">
                  —
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
