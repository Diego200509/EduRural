/** Interpreta YYYY-MM-DD como medianoche UTC (alineado con asistencia). */
export function parseDayUtc(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) {
    throw new Error('Fecha inválida');
  }
  return new Date(Date.UTC(y, m - 1, d));
}
