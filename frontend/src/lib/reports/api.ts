import { api } from "@/lib/api/client"
import type { ReportsSummary } from "@/lib/reports/types"

export async function fetchReportsSummary(
  dateFrom: string,
  dateTo: string
): Promise<ReportsSummary> {
  const { data } = await api.get<ReportsSummary>("/reports/summary", {
    params: { dateFrom, dateTo },
  })
  return data
}
