export type Teacher = {
  _id: string
  firstName: string
  lastName: string
  userId?: {
    _id: string
    email: string
    role: string
    firstName: string
    lastName: string
  }
}
