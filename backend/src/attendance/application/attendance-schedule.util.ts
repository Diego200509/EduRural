import { BadRequestException } from '@nestjs/common';
import type { CourseDocument } from '../../courses/infrastructure/course.schema';

const WEEK_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri'] as const;
export type WeekdayKey = (typeof WEEK_KEYS)[number];

const DAY_LABEL: Record<WeekdayKey, string> = {
  mon: 'lunes',
  tue: 'martes',
  wed: 'miércoles',
  thu: 'jueves',
  fri: 'viernes',
};

export function utcCalendarDateToWeekdayKey(d: Date): WeekdayKey | null {
  const dow = d.getUTCDay();
  if (dow === 0 || dow === 6) return null;
  return WEEK_KEYS[dow - 1];
}

export function assertDateMatchesCourseSchedule(
  course: CourseDocument,
  dayUtc: Date,
  slotStart?: string,
): void {
  const sched = course.weeklySchedule;
  if (!sched) return;
  const anySlot = WEEK_KEYS.some((k) => (sched[k] ?? []).length > 0);
  if (!anySlot) return;

  const key = utcCalendarDateToWeekdayKey(dayUtc);
  if (!key) {
    throw new BadRequestException(
      'Fin de semana: este curso no tiene clases programadas ese día',
    );
  }
  const slots = sched[key] ?? [];
  if (slots.length === 0) {
    throw new BadRequestException(
      `No hay clase de este curso los ${DAY_LABEL[key]}`,
    );
  }
  if (slots.length > 1) {
    const s = slotStart?.trim();
    if (!s) {
      throw new BadRequestException(
        'Este día hay varias franjas: indica la hora de inicio (HH:mm)',
      );
    }
  }
  if (slotStart !== undefined && slotStart !== null && slotStart.trim() !== '') {
    const trimmed = slotStart.trim();
    const ok = slots.some((s) => s.start === trimmed);
    if (!ok) {
      throw new BadRequestException(
        'La hora elegida no coincide con el horario del curso ese día',
      );
    }
  }
}
