"use client"

import { ClipboardCheck } from "lucide-react"

import { FormSection } from "@/components/shared/form-section"
import { StatusBadge } from "@/components/shared/status-badge"
import type { AttendanceRecord } from "@/lib/attendance/types"
import {
  courseAttendanceLabel,
  isCourseRef,
  isStudentRef,
} from "@/lib/attendance/types"

import { formatAttendanceDay } from "./attendance-utils"

type Props = { record: AttendanceRecord }

export function ViewAttendanceContent({ record }: Props) {
  const stu = isStudentRef(record.studentId) ? record.studentId : null
  const crs = isCourseRef(record.courseId) ? record.courseId : null
  return (
    <FormSection
      title="Registro"
      description="Lo que quedó guardado para ese día"
      icon={ClipboardCheck}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <p className="text-muted-foreground text-xs">Fecha</p>
          <p className="font-medium">{formatAttendanceDay(record.date)}</p>
        </div>
        <div>
          <p className="text-muted-foreground text-xs">Curso</p>
          <p className="font-medium">
            {crs ? courseAttendanceLabel(crs) : "—"}
          </p>
          {record.slotStart ? (
            <p className="text-muted-foreground mt-0.5 text-xs">
              Franja {record.slotStart}
            </p>
          ) : null}
        </div>
        <div>
          <p className="text-muted-foreground text-xs">Estudiante</p>
          <p className="font-medium">
            {stu ? `${stu.firstName} ${stu.lastName}` : "—"}
          </p>
        </div>
        <div>
          <p className="text-muted-foreground mb-1 text-xs">Estado</p>
          <StatusBadge status={record.status} />
        </div>
      </div>
    </FormSection>
  )
}
