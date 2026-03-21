export type UserRole = "admin" | "teacher"

export type AuthUser = {
  _id: string
  email: string
  role: UserRole
  firstName: string
  lastName: string
  teacherId?: string
}

export type LoginResponse = {
  accessToken: string
  user: AuthUser
}
