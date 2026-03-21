/** Debe coincidir con SchoolInstitution en el backend */
export const SCHOOL_INSTITUTIONS = [
  "UE_QUISAPINCHA",
  "UE_CHIBULEO",
  "UE_PASA",
  "UE_SANTA_ROSA",
  "UE_PILAHUIN",
] as const

export type SchoolInstitution = (typeof SCHOOL_INSTITUTIONS)[number]

/** Valor por defecto en formularios y migración de datos antiguos */
export const DEFAULT_SCHOOL_INSTITUTION: SchoolInstitution = "UE_QUISAPINCHA"

export const INSTITUTION_LABELS: Record<SchoolInstitution, string> = {
  UE_QUISAPINCHA: "Unidad Educativa Quisapincha",
  UE_CHIBULEO: "Unidad Educativa Chibuleo",
  UE_PASA: "Unidad Educativa Pasa",
  UE_SANTA_ROSA: "Unidad Educativa Santa Rosa",
  UE_PILAHUIN: "Unidad Educativa Pilahuín",
}

export function institutionLabel(v: string | null | undefined): string {
  if (!v) return "—"
  return INSTITUTION_LABELS[v as SchoolInstitution] ?? v
}

export const INSTITUTION_OPTIONS = SCHOOL_INSTITUTIONS.map((value) => ({
  value,
  label: INSTITUTION_LABELS[value],
}))
