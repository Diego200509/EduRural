export type ReportsSummary = {
  date: string
  totalStudents: number
  today: {
    totalRecords: number
    present: number
    late: number
    absent: number
    attendanceRatePercent: number | null
  }
}
