"use client"

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import type { AttendanceRecord } from "@/lib/attendance/types"
import { isStudentRef } from "@/lib/attendance/types"

import { formatAttendanceDay } from "./attendance-utils"

type Props = {
  target: AttendanceRecord | null
  loading: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}

export function AttendanceDeleteDialog({
  target,
  loading,
  onOpenChange,
  onConfirm,
}: Props) {
  return (
    <AlertDialog open={!!target} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Eliminar registro de asistencia?</AlertDialogTitle>
          <AlertDialogDescription>
            Esta acción no se puede deshacer.
            {target && isStudentRef(target.studentId)
              ? ` Se eliminará el registro de ${target.studentId.firstName} ${target.studentId.lastName} del ${formatAttendanceDay(target.date)}.`
              : ""}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>Cancelar</AlertDialogCancel>
          <Button
            variant="destructive"
            onClick={() => void onConfirm()}
            disabled={loading}
          >
            {loading ? "Eliminando…" : "Eliminar"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
