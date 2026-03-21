import { institutionLabel } from "@/lib/institutions"
import type { Course } from "@/lib/courses/types"

export type Student = {
  _id: string
  firstName: string
  lastName: string
  documentId: string
  grade: string
  section: string
  schoolName: string
  guardianPhone?: string
  community?: string
  photoUrl?: string
  createdAt?: string
  updatedAt?: string
}

/** Cuántas matrículas tiene cada estudiante según los cursos cargados. */
export function enrollmentCountByStudentId(
  courses: Pick<Course, "studentIds">[]
): Map<string, number> {
  const m = new Map<string, number>()
  for (const c of courses) {
    for (const sid of c.studentIds ?? []) {
      const k = String(sid)
      m.set(k, (m.get(k) ?? 0) + 1)
    }
  }
  return m
}

export type EnrollmentTableDisplay = {
  /** Grado · paralelo por curso; varios valores separados por "; " */
  gradeSection: string
  schoolName: string
  /** Texto en minúsculas para filtrar en listados */
  searchText: string
}

/**
 * Grado, paralelo e institución visibles en tablas: salen de los cursos
 * donde el estudiante está en `studentIds` (no del documento del estudiante).
 */
export function enrollmentDisplayByStudentId(
  courses: Pick<Course, "studentIds" | "grade" | "section" | "institution">[]
): Map<string, EnrollmentTableDisplay> {
  type Acc = { grades: Set<string>; schools: Set<string> }
  const byStudent = new Map<string, Acc>()

  for (const c of courses) {
    for (const sid of c.studentIds ?? []) {
      const k = String(sid)
      let entry = byStudent.get(k)
      if (!entry) {
        entry = { grades: new Set(), schools: new Set() }
        byStudent.set(k, entry)
      }
      const gParts = [c.grade?.trim(), c.section?.trim()].filter(Boolean)
      if (gParts.length) entry.grades.add(gParts.join(" · "))
      const inst = c.institution?.trim()
      if (inst) entry.schools.add(institutionLabel(inst))
    }
  }

  const out = new Map<string, EnrollmentTableDisplay>()
  for (const [k, v] of byStudent) {
    const gradeSection = [...v.grades].join("; ")
    const schoolName = [...v.schools].join("; ")
    const searchText = [...v.grades, ...v.schools].join(" ").toLowerCase()
    out.set(k, { gradeSection, schoolName, searchText })
  }
  return out
}
