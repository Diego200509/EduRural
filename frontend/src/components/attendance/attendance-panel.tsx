"use client"

import { ClipboardCheck, RefreshCw } from "lucide-react"

import { PageIntro } from "@/components/layout/page-intro"
import { Button } from "@/components/ui/button"

import { AttendanceBulkEditDialog } from "./attendance-bulk-edit-dialog"
import { AttendanceDeleteDialog } from "./attendance-delete-dialog"
import { AttendanceEmptyStates } from "./attendance-empty-states"
import { AttendanceHistoryCard } from "./attendance-history-card"
import { AttendanceRegisterDialog } from "./attendance-register-dialog"
import { AttendanceSummaryCards } from "./attendance-summary-cards"
import { useAttendancePanel } from "./use-attendance-panel"

export function AttendancePanel() {
  const a = useAttendancePanel()

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-3 py-8 sm:gap-8 sm:px-4 sm:py-10">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <PageIntro
          title="Asistencia"
          description="La asistencia va ligada a un curso y a su horario entre semana: elige curso, fecha y, si hay varias franjas ese día, la hora de inicio. Solo puede haber un registro por estudiante, curso y día."
        />
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button
            variant="outline"
            className="gap-2 transition-all hover:bg-muted/80"
            onClick={() => void a.loadAttendance()}
            disabled={a.listLoading}
          >
            <RefreshCw
              className={a.listLoading ? "size-4 animate-spin" : "size-4"}
            />
            Actualizar historial
          </Button>
          <Button
            size="lg"
            className="gap-2 shadow-md transition-all hover:shadow-lg"
            onClick={a.openCreate}
            disabled={!a.canRecord}
            title={
              !a.canRecord &&
              !a.studentsLoading &&
              !a.coursesLoading
                ? "Necesitas cursos con estudiantes matriculados"
                : undefined
            }
          >
            <ClipboardCheck className="size-5" />
            Registrar asistencia
          </Button>
        </div>
      </div>

      <AttendanceSummaryCards
        listLoading={a.listLoading}
        recordsCount={a.records.length}
        filterDate={a.filterDate}
      />

      <AttendanceEmptyStates
        studentsLoading={a.studentsLoading}
        studentsCount={a.students.length}
        coursesLoading={a.coursesLoading}
        courses={a.courses}
      />

      <AttendanceHistoryCard
        courses={a.courses}
        coursesLoading={a.coursesLoading}
        filterCourseId={a.filterCourseId}
        onFilterCourseId={a.setFilterCourseId}
        filterDate={a.filterDate}
        onFilterDate={a.setFilterDate}
        search={a.search}
        onSearch={a.setSearch}
        onClearFilters={() => {
          a.setFilterDate("")
          a.setFilterCourseId("")
        }}
        listLoading={a.listLoading}
        listError={a.listError}
        records={a.records}
        canRecord={a.canRecord}
        onOpenCreate={a.openCreate}
        filteredRecords={a.filteredRecords}
        paginatedRecords={a.paginatedRecords}
        paginatedRecordIds={a.paginatedRecordIds}
        page={a.page}
        onPageChange={a.setPage}
        historySelectedIds={a.historySelectedIds}
        historySelectAllRef={a.historySelectAllRef}
        allHistoryPageSelected={a.allHistoryPageSelected}
        onToggleHistorySelectPage={a.toggleHistorySelectPage}
        onToggleHistoryRecord={a.toggleHistoryRecord}
        onSelectAllFiltered={a.selectAllFilteredRecords}
        onOpenBulkEdit={a.openBulkEditDialog}
        onClearHistorySelection={a.clearHistorySelection}
        onView={a.openView}
        onEdit={(id) => void a.openEdit(id)}
        onDelete={a.setDeleteTarget}
      />

      <AttendanceRegisterDialog
        dialogMode={a.dialogMode}
        isFormMode={a.isFormMode}
        selectedRecord={a.selectedRecord}
        form={a.form}
        onSubmit={a.onSubmit}
        submitError={a.submitError}
        onOpenChange={a.handleDialogChange}
        courses={a.courses}
        coursesLoading={a.coursesLoading}
        studentsLoading={a.studentsLoading}
        watchedCourseId={a.watchedCourseId}
        watchedDate={a.watchedDate}
        scheduleForForm={a.scheduleForForm}
        bulkStudentSearch={a.bulkStudentSearch}
        onBulkStudentSearch={a.setBulkStudentSearch}
        bulkSelectedIds={a.bulkSelectedIds}
        bulkVisibleIds={a.bulkVisibleIds}
        onToggleBulkStudent={a.toggleBulkStudent}
        onToggleBulkSelectAllVisible={a.toggleBulkSelectAllVisible}
        studentsForBulkPicker={a.studentsForBulkPicker}
        studentsForCourseSelect={a.studentsForCourseSelect}
      />

      <AttendanceBulkEditDialog
        open={a.bulkEditOpen}
        onOpenChange={(open) => {
          a.setBulkEditOpen(open)
          if (!open) a.setBulkEditError(null)
        }}
        selectedCount={a.historySelectedIds.length}
        status={a.bulkEditStatus}
        onStatusChange={a.setBulkEditStatus}
        loading={a.bulkEditLoading}
        error={a.bulkEditError}
        onApply={a.applyBulkEdit}
      />

      <AttendanceDeleteDialog
        target={a.deleteTarget}
        loading={a.deleteLoading}
        onOpenChange={(open) => !open && a.setDeleteTarget(null)}
        onConfirm={a.handleDelete}
      />
    </div>
  )
}
