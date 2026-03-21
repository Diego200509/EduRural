import { z } from "zod"

export const attendanceFormSchema = z.object({
  studentId: z.string().min(1, "Selecciona un estudiante"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida"),
  status: z.enum(["present", "absent", "late"]),
})

export type AttendanceFormValues = z.infer<typeof attendanceFormSchema>
