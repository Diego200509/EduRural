import type { AttendanceFormValues } from "@/lib/attendance/schema"
import type { WeekdayKey } from "@/lib/courses/types"

export const ATTENDANCE_WEEKDAY_MSG: Record<WeekdayKey, string> = {
  mon: "lunes",
  tue: "martes",
  wed: "miércoles",
  thu: "jueves",
  fri: "viernes",
}

export type ScheduleForFormState = {
  anyScheduled: boolean
  day: WeekdayKey | null
  slots: { start: string; end: string }[]
}

export function attendanceScheduleSubmitError(
  schedule: ScheduleForFormState,
  values: AttendanceFormValues
): string | null {
  if (!schedule.anyScheduled) return null
  if (!schedule.day) {
    return "Fin de semana: con el horario definido para este curso no hay clase ese día."
  }
  if (schedule.slots.length === 0) {
    return `No hay clase de este curso los ${ATTENDANCE_WEEKDAY_MSG[schedule.day]}.`
  }
  if (schedule.slots.length > 1) {
    const s = values.slotStart?.trim()
    if (!s) {
      return "Este día hay varias franjas: elige la hora de inicio de la clase."
    }
    if (!schedule.slots.some((sl) => sl.start === s)) {
      return "La franja elegida no coincide con el horario del curso."
    }
  }
  return null
}

export function attendanceResolveSlotStart(
  schedule: ScheduleForFormState,
  values: AttendanceFormValues
): string | undefined {
  if (!schedule.anyScheduled) return undefined
  if (!schedule.day) return undefined
  if (schedule.slots.length <= 1) return undefined
  const s = values.slotStart?.trim()
  return s || undefined
}
