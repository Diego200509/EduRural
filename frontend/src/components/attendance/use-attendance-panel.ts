"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useForm, useWatch } from "react-hook-form"

import { formatApiMessage } from "@/lib/api/errors"
import {
  createAttendance,
  deleteAttendance,
  fetchAttendance,
  fetchAttendanceRecord,
  updateAttendance,
} from "@/lib/attendance/api"
import {
  attendanceDateToInputValue,
  todayIsoLocal as getCalendarToday,
} from "@/lib/attendance/date-utils"
import {
  type AttendanceFormValues,
  attendanceFormSchema,
} from "@/lib/attendance/schema"
import {
  type AttendanceRecord,
  type AttendanceStatus,
  attendanceRecordCourseId,
  courseAttendanceLabel,
  isCourseRef,
  isStudentRef,
} from "@/lib/attendance/types"
import {
  scheduleHasAnySlot,
  slotsForDay,
  utcWeekdayFromIsoDate,
} from "@/lib/course-schedule"
import { fetchCourses } from "@/lib/courses/api"
import type { Course } from "@/lib/courses/types"
import { fetchStudents } from "@/lib/students/api"
import type { Student } from "@/lib/students/types"

import { ATTENDANCE_PAGE_SIZE } from "./attendance-constants"
import {
  attendanceResolveSlotStart,
  attendanceScheduleSubmitError,
} from "./attendance-schedule-submit"
import {
  attendanceRecordStudentId,
} from "./attendance-utils"
import type { AttendanceDialogMode } from "./attendance-register-dialog"

export function useAttendancePanel() {
  const [students, setStudents] = useState<Student[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [coursesLoading, setCoursesLoading] = useState(true)
  const [records, setRecords] = useState<AttendanceRecord[]>([])
  const [studentsLoading, setStudentsLoading] = useState(true)
  const [listLoading, setListLoading] = useState(true)
  const [listError, setListError] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [filterDate, setFilterDate] = useState("")
  const [filterCourseId, setFilterCourseId] = useState("")
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [dialogMode, setDialogMode] = useState<AttendanceDialogMode>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<AttendanceRecord | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [bulkStudentSearch, setBulkStudentSearch] = useState("")
  const [bulkSelectedIds, setBulkSelectedIds] = useState<string[]>([])
  const [historySelectedIds, setHistorySelectedIds] = useState<string[]>([])
  const [bulkEditOpen, setBulkEditOpen] = useState(false)
  const [bulkEditStatus, setBulkEditStatus] =
    useState<AttendanceStatus>("present")
  const [bulkEditLoading, setBulkEditLoading] = useState(false)
  const [bulkEditError, setBulkEditError] = useState<string | null>(null)
  const historySelectAllRef = useRef<HTMLInputElement>(null)

  const defaultForm = useMemo(
    () => ({
      courseId: "",
      studentId: "" as string | undefined,
      date: getCalendarToday(),
      status: "present" as const,
      slotStart: "",
    }),
    []
  )

  const loadCourses = useCallback(async () => {
    setCoursesLoading(true)
    try {
      setCourses(await fetchCourses())
    } catch {
      setCourses([])
    } finally {
      setCoursesLoading(false)
    }
  }, [])

  const loadStudents = useCallback(async () => {
    setStudentsLoading(true)
    try {
      setStudents(await fetchStudents())
    } catch {
      setStudents([])
    } finally {
      setStudentsLoading(false)
    }
  }, [])

  const loadAttendance = useCallback(async () => {
    setListError(null)
    setListLoading(true)
    try {
      const data = await fetchAttendance({
        date: filterDate || undefined,
        courseId: filterCourseId || undefined,
      })
      setRecords(data)
      setPage(1)
    } catch (e) {
      setListError(formatApiMessage(e))
    } finally {
      setListLoading(false)
    }
  }, [filterDate, filterCourseId])

  useEffect(() => {
    void loadStudents()
  }, [loadStudents])

  useEffect(() => {
    void loadCourses()
  }, [loadCourses])

  useEffect(() => {
    void loadAttendance()
  }, [loadAttendance])

  useEffect(() => {
    setHistorySelectedIds((prev) =>
      prev.filter((id) => records.some((r) => r._id === id))
    )
  }, [records])

  const filteredRecords = useMemo(() => {
    if (!search.trim()) return records
    const q = search.toLowerCase().trim()
    return records.filter((r) => {
      const stu = isStudentRef(r.studentId) ? r.studentId : null
      if (!stu) return false
      const courseQ = isCourseRef(r.courseId)
        ? courseAttendanceLabel(r.courseId).toLowerCase()
        : ""
      return (
        stu.firstName.toLowerCase().includes(q) ||
        stu.lastName.toLowerCase().includes(q) ||
        (stu.documentId ?? "").toLowerCase().includes(q) ||
        r.date.includes(q) ||
        r.status.toLowerCase().includes(q) ||
        courseQ.includes(q)
      )
    })
  }, [records, search])

  const paginatedRecords = useMemo(() => {
    const start = (page - 1) * ATTENDANCE_PAGE_SIZE
    return filteredRecords.slice(start, start + ATTENDANCE_PAGE_SIZE)
  }, [filteredRecords, page])

  const paginatedRecordIds = useMemo(
    () => paginatedRecords.map((r) => r._id),
    [paginatedRecords]
  )

  const allHistoryPageSelected =
    paginatedRecordIds.length > 0 &&
    paginatedRecordIds.every((id) => historySelectedIds.includes(id))
  const someHistoryPageSelected =
    !allHistoryPageSelected &&
    paginatedRecordIds.some((id) => historySelectedIds.includes(id))

  useEffect(() => {
    const el = historySelectAllRef.current
    if (el) el.indeterminate = someHistoryPageSelected
  }, [someHistoryPageSelected])

  const form = useForm({
    resolver: zodResolver(attendanceFormSchema),
    defaultValues: defaultForm,
  })

  const watchedCourseId = useWatch({ control: form.control, name: "courseId" })
  const watchedDate = useWatch({ control: form.control, name: "date" })

  const scheduleForForm = useMemo(() => {
    const course = courses.find((c) => c._id === watchedCourseId)
    const day = watchedDate ? utcWeekdayFromIsoDate(watchedDate) : null
    const sched = course?.weeklySchedule
    const anyScheduled = scheduleHasAnySlot(sched)
    const slots = day ? slotsForDay(sched, day) : []
    return { course, day, slots, anyScheduled }
  }, [courses, watchedCourseId, watchedDate])

  const enrolledInSelectedCourse = useMemo(() => {
    const c = courses.find((x) => x._id === watchedCourseId)
    return new Set((c?.studentIds ?? []).map(String))
  }, [courses, watchedCourseId])

  useEffect(() => {
    if (dialogMode === "create") setBulkSelectedIds([])
  }, [watchedCourseId, dialogMode])

  const studentsForBulkPicker = useMemo(() => {
    let base = students
    if (dialogMode === "create" && watchedCourseId) {
      base = students.filter((s) =>
        enrolledInSelectedCourse.has(String(s._id))
      )
    }
    const q = bulkStudentSearch.trim().toLowerCase()
    if (!q) return base
    return base.filter(
      (s) =>
        s.documentId.toLowerCase().includes(q) ||
        s.firstName.toLowerCase().includes(q) ||
        s.lastName.toLowerCase().includes(q)
    )
  }, [
    students,
    bulkStudentSearch,
    dialogMode,
    watchedCourseId,
    enrolledInSelectedCourse,
  ])

  const studentsForCourseSelect = useMemo(() => {
    if (!watchedCourseId) return students
    return students.filter((s) =>
      enrolledInSelectedCourse.has(String(s._id))
    )
  }, [students, watchedCourseId, enrolledInSelectedCourse])

  const bulkVisibleIds = useMemo(
    () => studentsForBulkPicker.map((s) => String(s._id)),
    [studentsForBulkPicker]
  )

  async function onSubmit(values: AttendanceFormValues) {
    setSubmitError(null)
    const schedErr = attendanceScheduleSubmitError(scheduleForForm, values)
    if (schedErr) {
      setSubmitError(schedErr)
      return
    }
    const slotStart = attendanceResolveSlotStart(scheduleForForm, values)

    try {
      if (dialogMode === "edit" && selectedId) {
        const sid = values.studentId?.trim()
        if (!sid) {
          setSubmitError("Selecciona un estudiante")
          return
        }
        const cid = values.courseId?.trim()
        if (!cid) {
          setSubmitError("Selecciona un curso")
          return
        }
        await updateAttendance(selectedId, {
          courseId: cid,
          studentId: sid,
          date: values.date,
          status: values.status,
          slotStart,
        })
        await loadAttendance()
        form.reset({ ...defaultForm, date: getCalendarToday() })
        setDialogMode(null)
        setSelectedId(null)
        return
      }

      if (dialogMode === "create") {
        if (bulkSelectedIds.length === 0) {
          setSubmitError("Selecciona al menos un estudiante")
          return
        }
        const idsSnapshot = [...bulkSelectedIds]
        const results = await Promise.allSettled(
          idsSnapshot.map((studentId) =>
            createAttendance({
              courseId: values.courseId,
              studentId,
              date: values.date,
              status: values.status,
              slotStart,
            })
          )
        )
        const failedIds = idsSnapshot.filter(
          (_, i) => results[i]?.status === "rejected"
        )
        const ok = results.length - failedIds.length
        await loadAttendance()

        if (failedIds.length === results.length) {
          const first = results.find((r) => r.status === "rejected")
          const reason =
            first?.status === "rejected"
              ? formatApiMessage(first.reason)
              : ""
          setSubmitError(
            reason ||
              "No se pudo guardar. Puede que ya exista asistencia para esa fecha y curso."
          )
          return
        }

        setBulkSelectedIds(failedIds)
        form.reset({
          ...defaultForm,
          courseId: values.courseId,
          date: values.date,
          status: values.status,
          slotStart: values.slotStart ?? "",
        })

        if (failedIds.length) {
          setSubmitError(
            `Se guardaron ${ok} de ${results.length}. Los que quedan marcados ya tenían registro ese día o fallaron.`
          )
          return
        }

        setBulkStudentSearch("")
        setDialogMode(null)
        setSelectedId(null)
      }
    } catch (e) {
      setSubmitError(formatApiMessage(e))
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleteLoading(true)
    try {
      await deleteAttendance(deleteTarget._id)
      setRecords((prev) => prev.filter((r) => r._id !== deleteTarget._id))
      setHistorySelectedIds((prev) =>
        prev.filter((id) => id !== deleteTarget._id)
      )
      setDeleteTarget(null)
    } finally {
      setDeleteLoading(false)
    }
  }

  function toggleBulkStudent(id: string) {
    setBulkSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  function toggleBulkSelectAllVisible() {
    const allOn =
      bulkVisibleIds.length > 0 &&
      bulkVisibleIds.every((id) => bulkSelectedIds.includes(id))
    if (allOn) {
      setBulkSelectedIds((prev) =>
        prev.filter((id) => !bulkVisibleIds.includes(id))
      )
    } else {
      setBulkSelectedIds((prev) => [...new Set([...prev, ...bulkVisibleIds])])
    }
  }

  function toggleHistoryRecord(id: string) {
    setHistorySelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  function toggleHistorySelectPage() {
    const allOn =
      paginatedRecordIds.length > 0 &&
      paginatedRecordIds.every((id) => historySelectedIds.includes(id))
    if (allOn) {
      setHistorySelectedIds((prev) =>
        prev.filter((id) => !paginatedRecordIds.includes(id))
      )
    } else {
      setHistorySelectedIds((prev) => [
        ...new Set([...prev, ...paginatedRecordIds]),
      ])
    }
  }

  function selectAllFilteredRecords() {
    setHistorySelectedIds(filteredRecords.map((r) => r._id))
  }

  function openBulkEditDialog() {
    setBulkEditError(null)
    const first = records.find((r) => historySelectedIds.includes(r._id))
    if (first) setBulkEditStatus(first.status)
    setBulkEditOpen(true)
  }

  async function applyBulkEdit() {
    if (historySelectedIds.length === 0) return
    setBulkEditLoading(true)
    setBulkEditError(null)
    const idsSnapshot = [...historySelectedIds]
    const results = await Promise.allSettled(
      idsSnapshot.map((id) => {
        const r = records.find((x) => x._id === id)
        if (!r) return Promise.reject(new Error("Registro no encontrado"))
        const cid = attendanceRecordCourseId(r)
        if (!cid) {
          return Promise.reject(
            new Error(
              "Registro sin curso: edítalo individualmente y asigna curso."
            )
          )
        }
        return updateAttendance(id, {
          courseId: cid,
          studentId: attendanceRecordStudentId(r),
          date: attendanceDateToInputValue(r.date),
          status: bulkEditStatus,
          slotStart: r.slotStart,
        })
      })
    )
    const failedIds = idsSnapshot.filter(
      (_, i) => results[i]?.status === "rejected"
    )
    const ok = idsSnapshot.length - failedIds.length
    await loadAttendance()
    if (failedIds.length === idsSnapshot.length) {
      const first = results.find((r) => r.status === "rejected")
      setBulkEditError(
        first?.status === "rejected"
          ? formatApiMessage(first.reason)
          : "No se pudo actualizar ningún registro"
      )
      setBulkEditLoading(false)
      return
    }
    setHistorySelectedIds(failedIds)
    if (failedIds.length) {
      setBulkEditError(
        `Se actualizaron ${ok} de ${idsSnapshot.length}. Los que siguen seleccionados fallaron.`
      )
    } else {
      setBulkEditOpen(false)
      setBulkEditError(null)
    }
    setBulkEditLoading(false)
  }

  function openCreate() {
    form.reset({ ...defaultForm, date: getCalendarToday() })
    setBulkSelectedIds([])
    setBulkStudentSearch("")
    setSubmitError(null)
    setDialogMode("create")
    setSelectedId(null)
  }

  function openView(id: string) {
    setSelectedId(id)
    setDialogMode("view")
  }

  async function openEdit(id: string) {
    setSubmitError(null)
    setSelectedId(id)
    try {
      const record = await fetchAttendanceRecord(id)
      const studentId = isStudentRef(record.studentId)
        ? record.studentId._id
        : String(record.studentId)
      form.reset({
        courseId: attendanceRecordCourseId(record) ?? "",
        studentId,
        date: attendanceDateToInputValue(record.date),
        status: record.status,
        slotStart: record.slotStart ?? "",
      })
      setDialogMode("edit")
    } catch {
      setDialogMode(null)
      setSelectedId(null)
    }
  }

  function handleDialogChange(open: boolean) {
    if (!open) {
      setDialogMode(null)
      setSelectedId(null)
      form.reset({ ...defaultForm, date: getCalendarToday() })
      setBulkSelectedIds([])
      setBulkStudentSearch("")
      setSubmitError(null)
    }
  }

  const selectedRecord = useMemo(() => {
    if (!selectedId) return null
    return records.find((r) => r._id === selectedId) ?? null
  }, [records, selectedId])

  const canRecord =
    !studentsLoading &&
    !coursesLoading &&
    students.length > 0 &&
    courses.some((c) => (c.studentIds?.length ?? 0) > 0)
  const isFormMode = dialogMode === "create" || dialogMode === "edit"

  return {
    students,
    courses,
    studentsLoading,
    coursesLoading,
    records,
    listLoading,
    listError,
    submitError,
    filterDate,
    setFilterDate,
    filterCourseId,
    setFilterCourseId,
    search,
    setSearch,
    page,
    setPage,
    dialogMode,
    selectedRecord,
    deleteTarget,
    setDeleteTarget,
    deleteLoading,
    bulkStudentSearch,
    setBulkStudentSearch,
    bulkSelectedIds,
    historySelectedIds,
    historySelectAllRef,
    bulkEditOpen,
    setBulkEditOpen,
    bulkEditStatus,
    setBulkEditStatus,
    bulkEditLoading,
    bulkEditError,
    setBulkEditError,
    filteredRecords,
    paginatedRecords,
    paginatedRecordIds,
    allHistoryPageSelected,
    form,
    onSubmit,
    watchedCourseId: watchedCourseId ?? "",
    watchedDate: watchedDate ?? "",
    scheduleForForm,
    bulkVisibleIds,
    studentsForBulkPicker,
    studentsForCourseSelect,
    loadAttendance,
    toggleBulkStudent,
    toggleBulkSelectAllVisible,
    toggleHistoryRecord,
    toggleHistorySelectPage,
    selectAllFilteredRecords,
    openBulkEditDialog,
    applyBulkEdit,
    openCreate,
    openView,
    openEdit,
    handleDialogChange,
    handleDelete,
    canRecord,
    isFormMode,
    clearHistorySelection: () => setHistorySelectedIds([]),
  }
}
