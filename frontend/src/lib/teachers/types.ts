export type Teacher = {
  _id: string
  firstName: string
  lastName: string
  photoUrl?: string
  userId?: {
    _id: string
    email: string
    role: string
    firstName: string
    lastName: string
  }
}
