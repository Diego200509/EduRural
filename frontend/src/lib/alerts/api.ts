import { api } from "@/lib/api/client"
import type { AtRiskStudent, RiskLevel } from "@/lib/alerts/types"

export async function fetchAtRiskStudents(
  minRisk?: RiskLevel
): Promise<AtRiskStudent[]> {
  const { data } = await api.get<AtRiskStudent[]>("/alerts/at-risk", {
    params: minRisk ? { minRisk } : undefined,
  })
  return data
}
