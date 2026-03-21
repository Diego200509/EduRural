import { z } from "zod"

export const createStudentSchema = z.object({
  courseId: z.string().min(1, "Selecciona el curso del estudiante"),
  firstName: z.string().min(1, "El nombre es obligatorio").max(120),
  lastName: z.string().min(1, "El apellido es obligatorio").max(120),
  documentId: z
    .string()
    .min(1, "La cédula es obligatoria")
    .max(32),
  grade: z.string().min(1, "El curso es obligatorio").max(32),
  section: z
    .string()
    .min(1, "El paralelo es obligatorio")
    .max(32),
  schoolName: z
    .string()
    .min(1, "La institución es obligatoria")
    .max(200),
  guardianPhone: z.string().max(32),
  community: z.string().max(200),
})

export type CreateStudentFormValues = z.infer<typeof createStudentSchema>
