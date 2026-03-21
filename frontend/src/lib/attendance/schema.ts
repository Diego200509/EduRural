import { z } from "zod"

/** studentId obligatorio solo al editar; en creación masiva se usa checklist aparte */
export const attendanceFormSchema = z.object({
  courseId: z.string().min(1, "Selecciona un curso"),
  studentId: z.string().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida"),
  status: z.enum(["present", "absent", "late"]),
  /** Franja cuando el curso tiene más de una clase ese día (HH:mm) */
  slotStart: z.string().optional(),
})

export type AttendanceFormValues = z.infer<typeof attendanceFormSchema>
