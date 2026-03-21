"use client"

import { ClipboardCheck } from "lucide-react"
import type { UseFormReturn } from "react-hook-form"

import { FormSection } from "@/components/shared/form-section"
import { SelectAllVisibleRow } from "@/components/shared/select-all-visible-row"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/native-select"
import { SearchInput } from "@/components/ui/search-input"
import type { AttendanceFormValues } from "@/lib/attendance/schema"
import type { AttendanceRecord } from "@/lib/attendance/types"
import { courseAttendanceLabel } from "@/lib/attendance/types"
import type { Course } from "@/lib/courses/types"
import type { Student } from "@/lib/students/types"

import { ATTENDANCE_FORM_ID } from "./attendance-constants"
import {
  ATTENDANCE_WEEKDAY_MSG,
  type ScheduleForFormState,
} from "./attendance-schedule-submit"
import { attendanceStudentLabel } from "./attendance-utils"
import { ViewAttendanceContent } from "./view-attendance-content"

export type AttendanceDialogMode = "create" | "view" | "edit" | null

type Props = {
  dialogMode: AttendanceDialogMode
  isFormMode: boolean
  selectedRecord: AttendanceRecord | null
  form: UseFormReturn<AttendanceFormValues>
  onSubmit: (values: AttendanceFormValues) => void | Promise<void>
  submitError: string | null
  onOpenChange: (open: boolean) => void
  courses: Course[]
  coursesLoading: boolean
  studentsLoading: boolean
  watchedCourseId: string
  watchedDate: string
  scheduleForForm: ScheduleForFormState
  bulkStudentSearch: string
  onBulkStudentSearch: (v: string) => void
  bulkSelectedIds: string[]
  bulkVisibleIds: string[]
  onToggleBulkStudent: (id: string) => void
  onToggleBulkSelectAllVisible: () => void
  studentsForBulkPicker: Student[]
  studentsForCourseSelect: Student[]
}

export function AttendanceRegisterDialog({
  dialogMode,
  isFormMode,
  selectedRecord,
  form,
  onSubmit,
  submitError,
  onOpenChange,
  courses,
  coursesLoading,
  studentsLoading,
  watchedCourseId,
  watchedDate,
  scheduleForForm,
  bulkStudentSearch,
  onBulkStudentSearch,
  bulkSelectedIds,
  bulkVisibleIds,
  onToggleBulkStudent,
  onToggleBulkSelectAllVisible,
  studentsForBulkPicker,
  studentsForCourseSelect,
}: Props) {
  return (
    <Dialog open={dialogMode !== null} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton
        className={
          dialogMode === "create"
            ? "max-w-[calc(100%-1.5rem)] flex max-h-[min(92dvh,880px)] min-h-0 flex-col gap-0 overflow-hidden p-0 sm:max-w-lg"
            : "max-w-[calc(100%-1.5rem)] flex max-h-[min(92dvh,880px)] min-h-0 flex-col gap-0 overflow-hidden p-0 sm:max-w-md"
        }
      >
        <DialogHeader className="border-border/60 shrink-0 space-y-2 border-b px-6 py-5">
          <div className="flex items-center gap-3">
            <span className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-xl">
              <ClipboardCheck className="size-5" />
            </span>
            <div>
              <DialogTitle>
                {dialogMode === "view"
                  ? "Detalle del registro"
                  : dialogMode === "edit"
                    ? "Editar asistencia"
                    : "Registrar asistencia"}
              </DialogTitle>
              <DialogDescription>
                {dialogMode === "view"
                  ? "Solo consulta; para cambiar algo usa editar en el menú de la tabla."
                  : dialogMode === "create"
                    ? "Elige curso y estudiantes; la fecha debe coincidir con el horario del curso cuando esté definido."
                    : "Ajusta curso, estudiante, fecha o franja si el día tiene varias clases."}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {dialogMode === "view" && selectedRecord ? (
          <div className="max-h-[min(75dvh,560px)] min-h-0 overflow-y-auto overscroll-contain px-6 py-5">
            <ViewAttendanceContent record={selectedRecord} />
          </div>
        ) : isFormMode ? (
          <Form {...form}>
            <form
              id={ATTENDANCE_FORM_ID}
              onSubmit={form.handleSubmit(onSubmit)}
              className="flex min-h-0 flex-1 flex-col overflow-hidden"
            >
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-5">
                <FormSection
                  title="Datos del día"
                  description={
                    dialogMode === "create"
                      ? "Curso, estudiantes matriculados, fecha y estado (el mismo para todos los marcados)."
                      : "Curso, estudiante, fecha, franja si aplica y estado."
                  }
                  icon={ClipboardCheck}
                >
                  <FormField
                    control={form.control}
                    name="courseId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Curso</FormLabel>
                        <FormControl>
                          <NativeSelect
                            {...field}
                            value={field.value ?? ""}
                            disabled={studentsLoading || coursesLoading}
                          >
                            <option value="">Seleccionar…</option>
                            {courses.map((c) => (
                              <option key={c._id} value={c._id}>
                                {courseAttendanceLabel(c)}
                              </option>
                            ))}
                          </NativeSelect>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {watchedCourseId && watchedDate ? (
                    <div className="border-border/50 bg-muted/20 space-y-1 rounded-lg border px-3 py-2 text-sm">
                      {!scheduleForForm.anyScheduled ? (
                        <p className="text-muted-foreground text-xs">
                          Este curso aún no tiene horario: puedes registrar
                          asistencia en la fecha que elijas.
                        </p>
                      ) : scheduleForForm.day === null ? (
                        <p className="text-amber-800 text-xs">
                          Fin de semana: con el horario del curso no hay clase ese
                          día.
                        </p>
                      ) : scheduleForForm.slots.length === 0 ? (
                        <p className="text-amber-800 text-xs">
                          No hay clase de este curso los{" "}
                          {ATTENDANCE_WEEKDAY_MSG[scheduleForForm.day]}.
                        </p>
                      ) : scheduleForForm.slots.length === 1 ? (
                        <p className="text-muted-foreground text-xs">
                          Clase programada:{" "}
                          {scheduleForForm.slots[0].start} –{" "}
                          {scheduleForForm.slots[0].end}
                        </p>
                      ) : null}
                    </div>
                  ) : null}

                  {scheduleForForm.slots.length > 1 ? (
                    <FormField
                      control={form.control}
                      name="slotStart"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Franja (hora de inicio)</FormLabel>
                          <FormControl>
                            <NativeSelect
                              {...field}
                              value={field.value ?? ""}
                            >
                              <option value="">Seleccionar…</option>
                              {scheduleForForm.slots.map((s) => (
                                <option key={s.start} value={s.start}>
                                  {s.start} – {s.end}
                                </option>
                              ))}
                            </NativeSelect>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  ) : null}

                  {dialogMode === "create" ? (
                    <div className="flex min-h-0 flex-col gap-3">
                      <div>
                        <p className="mb-2 text-sm font-medium">
                          Estudiantes del curso
                        </p>
                        <SearchInput
                          placeholder="Buscar por cédula o nombre…"
                          value={bulkStudentSearch}
                          onChange={(e) => onBulkStudentSearch(e.target.value)}
                          disabled={studentsLoading || !watchedCourseId}
                          aria-label="Buscar estudiante para asistencia"
                        />
                        <div className="mt-2">
                          <SelectAllVisibleRow
                            visibleIds={bulkVisibleIds}
                            selectedIds={bulkSelectedIds}
                            onToggleAll={onToggleBulkSelectAllVisible}
                            disabled={studentsLoading || !watchedCourseId}
                            inputId="attendance-bulk-select-all"
                          />
                        </div>
                      </div>
                      <div className="min-h-0">
                        {studentsLoading ? (
                          <p className="text-muted-foreground py-4 text-center text-sm">
                            Cargando estudiantes…
                          </p>
                        ) : !watchedCourseId ? (
                          <p className="text-muted-foreground py-4 text-center text-sm">
                            Elige un curso para ver a los estudiantes
                            matriculados.
                          </p>
                        ) : studentsForBulkPicker.length === 0 ? (
                          <p className="text-muted-foreground py-4 text-center text-sm">
                            Este curso no tiene estudiantes matriculados o
                            ninguno coincide con la búsqueda.
                          </p>
                        ) : (
                          <ul
                            className="max-h-[min(52vh,22rem)] min-h-[9rem] space-y-2 overflow-y-auto overscroll-contain rounded-lg border border-border/50 bg-background/80 py-1 pr-2 pl-1 shadow-inner"
                            aria-label="Lista de estudiantes"
                          >
                            {studentsForBulkPicker.map((s) => {
                              const sid = String(s._id)
                              return (
                                <li
                                  key={sid}
                                  className="border-border/60 flex items-center gap-3 rounded-lg border px-3 py-2"
                                >
                                  <input
                                    id={`att-stu-${sid}`}
                                    type="checkbox"
                                    className="border-input size-4 shrink-0 rounded border"
                                    checked={bulkSelectedIds.includes(sid)}
                                    onChange={() => onToggleBulkStudent(sid)}
                                  />
                                  <label
                                    htmlFor={`att-stu-${sid}`}
                                    className="min-w-0 flex-1 cursor-pointer text-sm"
                                  >
                                    <span className="font-medium">
                                      {s.firstName} {s.lastName}
                                    </span>
                                    <span className="text-muted-foreground block text-xs">
                                      Cédula: {s.documentId}
                                    </span>
                                  </label>
                                </li>
                              )
                            })}
                          </ul>
                        )}
                      </div>
                      {bulkSelectedIds.length > 0 ? (
                        <p className="text-muted-foreground text-xs">
                          {bulkSelectedIds.length} seleccionado
                          {bulkSelectedIds.length === 1 ? "" : "s"}
                        </p>
                      ) : null}
                    </div>
                  ) : (
                    <FormField
                      control={form.control}
                      name="studentId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Estudiante</FormLabel>
                          <FormControl>
                            <NativeSelect
                              {...field}
                              value={field.value ?? ""}
                            >
                              <option value="">Seleccionar…</option>
                              {studentsForCourseSelect.map((s) => (
                                <option key={s._id} value={s._id}>
                                  {attendanceStudentLabel(s)}
                                </option>
                              ))}
                            </NativeSelect>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="date"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Fecha</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="status"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Estado</FormLabel>
                          <FormControl>
                            <NativeSelect {...field}>
                              <option value="present">Presente</option>
                              <option value="absent">Ausente</option>
                              <option value="late">Tarde</option>
                            </NativeSelect>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </FormSection>
                {submitError ? (
                  <p className="text-destructive text-sm" role="alert">
                    {submitError}
                  </p>
                ) : null}
              </div>
              <DialogFooter className="border-border/60 mx-0 mb-0 mt-auto shrink-0 rounded-none border-t bg-muted/30 px-6 py-4 sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={form.formState.isSubmitting}
                  className="min-w-[140px]"
                >
                  {form.formState.isSubmitting
                    ? "Guardando…"
                    : dialogMode === "create" && bulkSelectedIds.length > 0
                      ? `Guardar (${bulkSelectedIds.length})`
                      : "Guardar"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
