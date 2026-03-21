export type RiskLevel = "low" | "medium" | "high"

export type AtRiskStudent = {
  student: {
    _id: string
    firstName: string
    lastName: string
    documentId: string
    grade: string
    section: string
    schoolName: string
    courseIds: string[]
    guardianPhone?: string
    photoUrl?: string
  }
  riskLevel: RiskLevel
  reasons: string[]
  metrics: {
    windowDays: number
    recordCount: number
    present: number
    late: number
    absent: number
    attendanceRatePercent: number | null
    consecutiveAbsences: number
  }
}
