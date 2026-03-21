"use client"

import { useParams } from "next/navigation"

import { TeacherCourseWorkspace } from "@/components/courses/teacher-course-workspace"

export default function MisCursoDetallePage() {
  const params = useParams()
  const courseId = typeof params.courseId === "string" ? params.courseId : ""

  if (!courseId) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        <p className="text-muted-foreground text-sm">Curso no válido.</p>
      </div>
    )
  }

  return <TeacherCourseWorkspace courseId={courseId} />
}
