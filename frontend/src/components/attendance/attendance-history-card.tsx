"use client"

import type { RefObject } from "react"
import { CalendarDays, ClipboardCheck, History, PenLine, RefreshCw } from "lucide-react"

import { ActionMenu } from "@/components/shared/action-menu"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect } from "@/components/ui/native-select"
import { Pagination } from "@/components/ui/pagination"
import { SearchInput } from "@/components/ui/search-input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { cn } from "@/lib/utils"
import type { AttendanceRecord } from "@/lib/attendance/types"
import {
  courseAttendanceLabel,
  isCourseRef,
  isStudentRef,
} from "@/lib/attendance/types"
import type { Course } from "@/lib/courses/types"

import { ATTENDANCE_PAGE_SIZE } from "./attendance-constants"
import { formatAttendanceDay } from "./attendance-utils"

type Props = {
  courses: Course[]
  coursesLoading: boolean
  filterCourseId: string
  onFilterCourseId: (v: string) => void
  filterDate: string
  onFilterDate: (v: string) => void
  search: string
  onSearch: (v: string) => void
  onClearFilters: () => void
  listLoading: boolean
  listError: string | null
  records: AttendanceRecord[]
  canRecord: boolean
  onOpenCreate: () => void
  filteredRecords: AttendanceRecord[]
  paginatedRecords: AttendanceRecord[]
  paginatedRecordIds: string[]
  page: number
  onPageChange: (p: number) => void
  historySelectedIds: string[]
  historySelectAllRef: RefObject<HTMLInputElement | null>
  allHistoryPageSelected: boolean
  onToggleHistorySelectPage: () => void
  onToggleHistoryRecord: (id: string) => void
  onSelectAllFiltered: () => void
  onOpenBulkEdit: () => void
  onClearHistorySelection: () => void
  onView: (id: string) => void
  onEdit: (id: string) => void
  onDelete: (r: AttendanceRecord) => void
}

export function AttendanceHistoryCard({
  courses,
  coursesLoading,
  filterCourseId,
  onFilterCourseId,
  filterDate,
  onFilterDate,
  search,
  onSearch,
  onClearFilters,
  listLoading,
  listError,
  records,
  canRecord,
  onOpenCreate,
  filteredRecords,
  paginatedRecords,
  paginatedRecordIds,
  page,
  onPageChange,
  historySelectedIds,
  historySelectAllRef,
  allHistoryPageSelected,
  onToggleHistorySelectPage,
  onToggleHistoryRecord,
  onSelectAllFiltered,
  onOpenBulkEdit,
  onClearHistorySelection,
  onView,
  onEdit,
  onDelete,
}: Props) {
  return (
    <Card className="overflow-hidden shadow-md ring-1 ring-border/60 transition-all hover:shadow-lg">
      <CardHeader className="border-border/60 flex flex-col gap-4 border-b bg-gradient-to-r from-muted/30 to-transparent sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="bg-muted text-muted-foreground flex size-10 shrink-0 items-center justify-center rounded-xl">
            <History className="size-5" />
          </span>
          <div>
            <CardTitle>Historial</CardTitle>
            <CardDescription>
              Marca varias filas para corregir el estado a la vez, o edita una
              por una desde el menú. Filtra por curso, por día o busca por
              nombre o cédula.
            </CardDescription>
          </div>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center sm:gap-2">
          <div className="flex flex-col gap-1 sm:w-[200px]">
            <Label className="text-muted-foreground sr-only sm:not-sr-only text-xs">
              Curso
            </Label>
            <NativeSelect
              value={filterCourseId}
              onChange={(e) => onFilterCourseId(e.target.value)}
              aria-label="Filtrar por curso"
              disabled={coursesLoading}
            >
              <option value="">Todos los cursos</option>
              {courses.map((c) => (
                <option key={c._id} value={c._id}>
                  {courseAttendanceLabel(c)}
                </option>
              ))}
            </NativeSelect>
          </div>
          <Input
            type="date"
            value={filterDate}
            onChange={(e) => onFilterDate(e.target.value)}
            className="sm:w-[180px]"
            aria-label="Filtrar por fecha"
          />
          <SearchInput
            placeholder="Buscar estudiante o fecha…"
            value={search}
            onChange={(e) => {
              onSearch(e.target.value)
              onPageChange(1)
            }}
            className="sm:w-[220px]"
            aria-label="Buscar en historial"
          />
          <Button type="button" variant="outline" size="sm" onClick={onClearFilters}>
            Ver todas
          </Button>
        </div>
      </CardHeader>
      <CardContent className="pt-6">
        {listLoading ? (
          <div className="text-muted-foreground flex items-center gap-2 text-sm">
            <RefreshCw className="size-4 animate-spin" />
            Cargando…
          </div>
        ) : listError ? (
          <p className="text-destructive text-sm" role="alert">
            {listError}
          </p>
        ) : records.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-border/80 bg-muted/20 px-6 py-14 text-center">
            <span className="bg-background text-muted-foreground flex size-14 items-center justify-center rounded-2xl shadow-sm ring-1 ring-border">
              <CalendarDays className="size-7" />
            </span>
            <div className="max-w-sm space-y-1">
              <p className="text-foreground font-medium">
                Sin registros {filterDate ? "para esa fecha" : ""}
              </p>
              <p className="text-muted-foreground text-sm">
                Cuando guardes asistencia desde el botón de arriba, aparecerá
                aquí.
              </p>
            </div>
            {canRecord ? (
              <Button variant="secondary" className="gap-2" onClick={onOpenCreate}>
                <ClipboardCheck className="size-4" />
                Registrar asistencia
              </Button>
            ) : null}
          </div>
        ) : (
          <>
            <div className="mb-4 flex flex-wrap items-center gap-2">
              {historySelectedIds.length > 0 ? (
                <>
                  <Button
                    type="button"
                    size="sm"
                    className="gap-2"
                    onClick={onOpenBulkEdit}
                  >
                    <PenLine className="size-4" />
                    Editar {historySelectedIds.length} seleccionado
                    {historySelectedIds.length === 1 ? "" : "s"}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={onClearHistorySelection}
                  >
                    Limpiar selección
                  </Button>
                </>
              ) : null}
              {filteredRecords.length > paginatedRecordIds.length ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onSelectAllFiltered}
                >
                  Seleccionar todos los resultados ({filteredRecords.length})
                </Button>
              ) : null}
            </div>
            <div className="rounded-xl ring-1 ring-border/60 overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40 hover:bg-muted/40">
                    <TableHead className="w-11 pr-0">
                      <span className="sr-only">Seleccionar fila</span>
                      {paginatedRecordIds.length > 0 ? (
                        <input
                          ref={historySelectAllRef}
                          type="checkbox"
                          className="border-input size-4 rounded border"
                          checked={allHistoryPageSelected}
                          onChange={onToggleHistorySelectPage}
                          aria-label="Seleccionar todos en esta página"
                        />
                      ) : null}
                    </TableHead>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Curso</TableHead>
                    <TableHead>Estudiante</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="w-12" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedRecords.map((r) => {
                    const stu = isStudentRef(r.studentId) ? r.studentId : null
                    return (
                      <TableRow
                        key={r._id}
                        className={cn(
                          "transition-colors hover:bg-muted/30",
                          historySelectedIds.includes(r._id) && "bg-primary/10"
                        )}
                      >
                        <TableCell className="w-11 pr-0 align-middle">
                          <input
                            type="checkbox"
                            className="border-input size-4 rounded border"
                            checked={historySelectedIds.includes(r._id)}
                            onChange={() => onToggleHistoryRecord(r._id)}
                            aria-label={`Seleccionar asistencia de ${
                              stu
                                ? `${stu.firstName} ${stu.lastName}`
                                : "estudiante"
                            }`}
                          />
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {formatAttendanceDay(r.date)}
                        </TableCell>
                        <TableCell className="max-w-[200px] text-sm">
                          {isCourseRef(r.courseId)
                            ? courseAttendanceLabel(r.courseId)
                            : r.courseId
                              ? "Curso"
                              : "—"}
                          {r.slotStart ? (
                            <span className="text-muted-foreground block text-xs">
                              Franja {r.slotStart}
                            </span>
                          ) : null}
                        </TableCell>
                        <TableCell className="font-medium">
                          {stu
                            ? `${stu.firstName} ${stu.lastName}`
                            : "Estudiante"}
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={r.status} />
                        </TableCell>
                        <TableCell>
                          <ActionMenu
                            actions={{
                              onView: () => onView(r._id),
                              onEdit: () => onEdit(r._id),
                              onDelete: () => onDelete(r),
                            }}
                            aria-label={`Acciones del registro ${r._id}`}
                          />
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
            <Pagination
              page={page}
              pageSize={ATTENDANCE_PAGE_SIZE}
              totalItems={filteredRecords.length}
              onPageChange={onPageChange}
              className="mt-4"
            />
          </>
        )}
      </CardContent>
    </Card>
  )
}
