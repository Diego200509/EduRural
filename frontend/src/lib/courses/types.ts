export type TeacherRef = {
  _id: string
  firstName: string
  lastName: string
}

export type Course = {
  _id: string
  name: string
  grade: string
  section: string
  schoolName: string
  teacherIds: TeacherRef[] | string[]
}
