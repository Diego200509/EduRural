export type TeacherRef = {
  _id: string
  firstName: string
  lastName: string
  photoUrl?: string
}

export type TimeSlot = { start: string; end: string }

export type WeekdayKey = "mon" | "tue" | "wed" | "thu" | "fri"

export type WeeklySchedule = Record<WeekdayKey, TimeSlot[]>

export type Course = {
  _id: string
  name: string
  grade: string
  section: string
  institution: string
  weeklySchedule?: WeeklySchedule
  teacherIds: TeacherRef[] | string[]
  /** IDs de estudiantes matriculados en este curso */
  studentIds?: string[]
  /** Imagen del curso (`/uploads/…`) */
  coverImageUrl?: string
}
