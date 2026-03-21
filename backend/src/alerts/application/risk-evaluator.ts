import { AttendanceStatus } from '../../attendance/domain/attendance-status';
import type { RiskLevel } from '../domain/risk-level';

/** Registros ordenados por fecha descendente (más reciente primero). */
export type StatusAtDate = { date: Date; status: AttendanceStatus };

const WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

export interface WindowMetrics {
  recordCount: number;
  present: number;
  late: number;
  absent: number;
}

export function filterRecordsInWindow(
  records: StatusAtDate[],
  windowEnd: Date,
): StatusAtDate[] {
  const start = new Date(windowEnd.getTime() - WINDOW_MS);
  return records.filter((r) => r.date >= start && r.date <= windowEnd);
}

export function aggregateWindow(records: StatusAtDate[]): WindowMetrics {
  let present = 0;
  let late = 0;
  let absent = 0;
  for (const r of records) {
    if (r.status === AttendanceStatus.PRESENT) present++;
    else if (r.status === AttendanceStatus.LATE) late++;
    else absent++;
  }
  return {
    recordCount: records.length,
    present,
    late,
    absent,
  };
}

export function countConsecutiveAbsencesFromLatest(
  sortedDesc: StatusAtDate[],
): number {
  let n = 0;
  for (const r of sortedDesc) {
    if (r.status === AttendanceStatus.ABSENT) n++;
    else break;
  }
  return n;
}

export interface RiskEvaluationResult {
  level: RiskLevel;
  reasons: string[];
}

/**
 * Heurísticas extensibles: combina rachas de ausencias, tasa de asistencia
 * y frecuencia de faltas en la ventana de 30 días.
 */
export function evaluateDropoutRisk(
  windowMetrics: WindowMetrics,
  consecutiveAbsences: number,
): RiskEvaluationResult | null {
  const { recordCount, present, late, absent } = windowMetrics;
  const attended = present + late;
  const total = recordCount;
  const ratePercent =
    total > 0 ? Math.round((attended / total) * 1000) / 10 : null;
  const absentShare =
    total > 0 ? Math.round((absent / total) * 1000) / 10 : null;

  let level: RiskLevel | null = null;
  const reasons: string[] = [];

  const bump = (next: RiskLevel, reason: string) => {
    reasons.push(reason);
    if (!level || rank(next) > rank(level)) level = next;
  };

  if (consecutiveAbsences >= 3) {
    bump(
      'high',
      `Lleva ${consecutiveAbsences} días seguidos marcado como ausente (desde lo último que guardaste)`,
    );
  } else if (consecutiveAbsences === 2) {
    bump('medium', 'Dos días seguidos marcado como ausente');
  }

  if (total >= 5 && ratePercent !== null && ratePercent < 55) {
    bump(
      'high',
      `En las últimas semanas solo asistió o llegó a tiempo en el ${ratePercent}% de las marcas`,
    );
  } else if (total >= 4 && ratePercent !== null && ratePercent < 70) {
    bump(
      'medium',
      `En las últimas semanas asistió o llegó a tiempo en el ${ratePercent}% de las marcas`,
    );
  } else if (total >= 5 && ratePercent !== null && ratePercent < 85) {
    bump(
      'low',
      `En las últimas semanas asistió o llegó a tiempo en el ${ratePercent}% de las marcas`,
    );
  }

  if (total >= 5 && absentShare !== null && absentShare >= 45) {
    bump(
      'high',
      `Casi la mitad o más de las marcas son ausencias (${absentShare}%)`,
    );
  } else if (total >= 4 && absent >= 4) {
    bump('medium', `En las últimas semanas suma ${absent} días marcados como ausente`);
  } else if (total >= 3 && absent >= 2 && ratePercent !== null && ratePercent < 80) {
    bump('low', 'Varias faltas y la asistencia no se ve estable');
  }

  if (total === 0) {
    bump('low', 'En las últimas cuatro semanas no hay ninguna asistencia guardada para esta persona');
  } else if (consecutiveAbsences === 1 && total >= 3 && absent >= 2) {
    bump('low', 'Faltó el último día marcado y ya había otras ausencias antes');
  }

  if (!level) return null;
  return { level, reasons: [...new Set(reasons)] };
}

function rank(l: RiskLevel): number {
  return l === 'high' ? 3 : l === 'medium' ? 2 : 1;
}
