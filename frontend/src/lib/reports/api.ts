import { api } from "@/lib/api/client"
import type { ReportsSummary } from "@/lib/reports/types"

export async function fetchReportsSummary(
  date?: string
): Promise<ReportsSummary> {
  const { data } = await api.get<ReportsSummary>("/reports/summary", {
    params: date ? { date } : undefined,
  })
  return data
}
