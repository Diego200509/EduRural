export type UserRole = "admin" | "teacher"

export type AuthUser = {
  _id: string
  email: string
  role: UserRole
  firstName: string
  lastName: string
  teacherId?: string
  /** Foto de perfil (`/uploads/…`): docente desde Teacher; admin desde User */
  photoUrl?: string
}

export type LoginResponse = {
  accessToken: string
  user: AuthUser
}
