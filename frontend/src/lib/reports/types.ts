export type AttendanceStatusValue = "present" | "late" | "absent"

export type ReportDayDetailRow = {
  recordDate: string
  studentId: string
  fullName: string
  grade: string
  section: string
  status: AttendanceStatusValue
  courseName?: string
}

export type ReportTrendPoint = {
  date: string
  totalRecords: number
  present: number
  late: number
  absent: number
  attendanceRatePercent: number | null
}

export type ReportsSummary = {
  dateFrom: string
  dateTo: string
  totalStudents: number
  today: {
    totalRecords: number
    present: number
    late: number
    absent: number
    attendanceRatePercent: number | null
  }
  detail: ReportDayDetailRow[]
  trend: ReportTrendPoint[]
}
