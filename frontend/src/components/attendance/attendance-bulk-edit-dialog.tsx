"use client"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { NativeSelect } from "@/components/ui/native-select"
import type { AttendanceStatus } from "@/lib/attendance/types"

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedCount: number
  status: AttendanceStatus
  onStatusChange: (s: AttendanceStatus) => void
  loading: boolean
  error: string | null
  onApply: () => void
}

export function AttendanceBulkEditDialog({
  open,
  onOpenChange,
  selectedCount,
  status,
  onStatusChange,
  loading,
  error,
  onApply,
}: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" showCloseButton>
        <DialogHeader>
          <DialogTitle>Editar asistencia masiva</DialogTitle>
          <DialogDescription>
            El mismo estado se aplicará a {selectedCount} registro
            {selectedCount === 1 ? "" : "s"}. Cada uno mantiene su fecha y
            estudiante.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2 py-2">
          <label htmlFor="bulk-edit-status" className="text-sm font-medium">
            Nuevo estado
          </label>
          <NativeSelect
            id="bulk-edit-status"
            value={status}
            onChange={(e) => onStatusChange(e.target.value as AttendanceStatus)}
            disabled={loading}
          >
            <option value="present">Presente</option>
            <option value="absent">Ausente</option>
            <option value="late">Tarde</option>
          </NativeSelect>
        </div>
        {error ? (
          <p className="text-destructive text-sm" role="alert">
            {error}
          </p>
        ) : null}
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={loading}
          >
            Cancelar
          </Button>
          <Button
            onClick={() => void onApply()}
            disabled={loading || selectedCount === 0}
          >
            {loading ? "Guardando…" : "Aplicar a todos"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
