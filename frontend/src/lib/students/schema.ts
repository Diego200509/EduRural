import { z } from "zod"

export const createStudentSchema = z.object({
  firstName: z.string().min(1, "El nombre es obligatorio").max(120),
  lastName: z.string().min(1, "El apellido es obligatorio").max(120),
  documentId: z
    .string()
    .min(1, "La cédula es obligatoria")
    .max(32),
  guardianPhone: z.string().max(32),
  community: z.string().max(200),
  photoUrl: z.string().max(500).optional(),
})

export type CreateStudentFormValues = z.infer<typeof createStudentSchema>
