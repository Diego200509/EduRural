"use client"

import { Plus, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  WEEKDAY_KEYS,
  WEEKDAY_LABELS,
} from "@/lib/course-schedule"
import type { TimeSlot, WeeklySchedule, WeekdayKey } from "@/lib/courses/types"

type Props = {
  value: WeeklySchedule
  onChange: (next: WeeklySchedule) => void
}

function cloneSchedule(s: WeeklySchedule): WeeklySchedule {
  const out = {} as WeeklySchedule
  for (const k of WEEKDAY_KEYS) {
    out[k] = (s[k] ?? []).map((x) => ({ ...x }))
  }
  return out
}

function updateDay(
  schedule: WeeklySchedule,
  day: WeekdayKey,
  slots: TimeSlot[]
): WeeklySchedule {
  const next = cloneSchedule(schedule)
  next[day] = slots
  return next
}

export function WeeklyScheduleEditor({ value, onChange }: Props) {
  function addSlot(day: WeekdayKey) {
    const cur = value[day] ?? []
    onChange(
      updateDay(value, day, [...cur, { start: "08:00", end: "09:00" }])
    )
  }

  function removeSlot(day: WeekdayKey, index: number) {
    const cur = [...(value[day] ?? [])]
    cur.splice(index, 1)
    onChange(updateDay(value, day, cur))
  }

  function patchSlot(
    day: WeekdayKey,
    index: number,
    patch: Partial<TimeSlot>
  ) {
    const cur = [...(value[day] ?? [])]
    const prev = cur[index]
    if (!prev) return
    cur[index] = { ...prev, ...patch }
    onChange(updateDay(value, day, cur))
  }

  return (
    <div className="space-y-4">
      <p className="text-muted-foreground text-xs">
        Franjas de lunes a viernes. Puedes añadir varias por día (ej. mañana y
        tarde).
      </p>
      <div className="max-h-[min(50vh,22rem)] space-y-3 overflow-y-auto pr-1">
        {WEEKDAY_KEYS.map((day) => (
          <div
            key={day}
            className="border-border/60 rounded-lg border bg-muted/5 p-3"
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-sm font-medium">{WEEKDAY_LABELS[day]}</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 gap-1"
                onClick={() => addSlot(day)}
              >
                <Plus className="size-3.5" />
                Franja
              </Button>
            </div>
            {(value[day] ?? []).length === 0 ? (
              <p className="text-muted-foreground text-xs">Sin clases este día</p>
            ) : (
              <ul className="space-y-2">
                {(value[day] ?? []).map((slot, i) => (
                  <li
                    key={`${day}-${i}`}
                    className="flex flex-wrap items-end gap-2 sm:flex-nowrap"
                  >
                    <label className="flex min-w-[7rem] flex-1 flex-col gap-1">
                      <span className="text-muted-foreground text-[10px] font-medium uppercase tracking-wide">
                        Inicio
                      </span>
                      <input
                        type="time"
                        value={slot.start}
                        onChange={(e) =>
                          patchSlot(day, i, { start: e.target.value })
                        }
                        className="border-input bg-background h-9 w-full rounded-md border px-2 text-sm shadow-sm"
                      />
                    </label>
                    <label className="flex min-w-[7rem] flex-1 flex-col gap-1">
                      <span className="text-muted-foreground text-[10px] font-medium uppercase tracking-wide">
                        Fin
                      </span>
                      <input
                        type="time"
                        value={slot.end}
                        onChange={(e) =>
                          patchSlot(day, i, { end: e.target.value })
                        }
                        className="border-input bg-background h-9 w-full rounded-md border px-2 text-sm shadow-sm"
                      />
                    </label>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="text-muted-foreground hover:text-destructive mb-0.5 shrink-0"
                      onClick={() => removeSlot(day, i)}
                      aria-label="Quitar franja"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
