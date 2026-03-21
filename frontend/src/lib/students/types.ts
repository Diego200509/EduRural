export type CourseSummary = {
  _id: string
  name: string
  grade: string
  section: string
  schoolName: string
}

export type Student = {
  _id: string
  courseId: string | CourseSummary
  firstName: string
  lastName: string
  documentId: string
  grade: string
  section: string
  schoolName: string
  guardianPhone?: string
  community?: string
  createdAt?: string
  updatedAt?: string
}

export function studentCourseLabel(s: Student): string {
  const c = s.courseId
  if (c && typeof c === "object" && "name" in c) {
    return `${c.name} · ${c.grade} ${c.section}`
  }
  return "—"
}

export function studentCourseId(s: Student): string {
  const c = s.courseId
  if (c && typeof c === "object" && "_id" in c) return c._id
  if (typeof c === "string") return c
  return ""
}
