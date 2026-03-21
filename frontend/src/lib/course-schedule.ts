import type { WeeklySchedule, WeekdayKey } from "@/lib/courses/types"

export const WEEKDAY_KEYS: WeekdayKey[] = [
  "mon",
  "tue",
  "wed",
  "thu",
  "fri",
]

export const WEEKDAY_LABELS: Record<WeekdayKey, string> = {
  mon: "Lun",
  tue: "Mar",
  wed: "Mié",
  thu: "Jue",
  fri: "Vie",
}

export function emptyWeeklySchedule(): WeeklySchedule {
  return {
    mon: [],
    tue: [],
    wed: [],
    thu: [],
    fri: [],
  }
}

export function cloneWeeklySchedule(
  w?: WeeklySchedule | null
): WeeklySchedule {
  const e = emptyWeeklySchedule()
  if (!w) return e
  for (const k of WEEKDAY_KEYS) {
    e[k] = (w[k] ?? []).map((s) => ({ start: s.start, end: s.end }))
  }
  return e
}

export function timeToMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number)
  if (Number.isNaN(h) || Number.isNaN(m)) return NaN
  return h * 60 + m
}

/** Misma convención que el backend (fecha calendario en UTC). */
export function utcWeekdayFromIsoDate(iso: string): WeekdayKey | null {
  const [y, mo, d] = iso.split("-").map(Number)
  if (!y || !mo || !d) return null
  const dt = new Date(Date.UTC(y, mo - 1, d))
  const dow = dt.getUTCDay()
  if (dow === 0 || dow === 6) return null
  return WEEKDAY_KEYS[dow - 1]
}

export function slotsForDay(
  schedule: WeeklySchedule | undefined,
  day: WeekdayKey
): { start: string; end: string }[] {
  return schedule?.[day] ?? []
}

export function scheduleHasAnySlot(schedule: WeeklySchedule | undefined): boolean {
  if (!schedule) return false
  return WEEKDAY_KEYS.some((k) => (schedule[k] ?? []).length > 0)
}

export function minMaxMinutes(schedule: WeeklySchedule): {
  min: number
  max: number
} | null {
  let min = 24 * 60
  let max = 0
  let any = false
  for (const k of WEEKDAY_KEYS) {
    for (const s of schedule[k] ?? []) {
      const a = timeToMinutes(s.start)
      const b = timeToMinutes(s.end)
      if (!Number.isNaN(a) && !Number.isNaN(b)) {
        any = true
        min = Math.min(min, a)
        max = Math.max(max, b)
      }
    }
  }
  if (!any) return null
  return { min, max }
}
