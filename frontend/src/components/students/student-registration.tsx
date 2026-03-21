"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { BookUser, RefreshCw, UserPlus, Users } from "lucide-react"
import { useCallback, useEffect, useState } from "react"
import { useForm } from "react-hook-form"

import { PageIntro } from "@/components/layout/page-intro"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatApiMessage } from "@/lib/api/errors"
import { createStudent, fetchStudents } from "@/lib/students/api"
import {
  type CreateStudentFormValues,
  createStudentSchema,
} from "@/lib/students/schema"
import type { Student } from "@/lib/students/types"

const STUDENT_FORM_ID = "student-register-form"

const defaultValues: CreateStudentFormValues = {
  firstName: "",
  lastName: "",
  documentId: "",
  grade: "",
  section: "",
  schoolName: "",
  guardianPhone: "",
  community: "",
}

export function StudentRegistration() {
  const [students, setStudents] = useState<Student[]>([])
  const [listLoading, setListLoading] = useState(true)
  const [listError, setListError] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)

  const loadStudents = useCallback(async () => {
    setListError(null)
    setListLoading(true)
    try {
      const data = await fetchStudents()
      setStudents(data)
    } catch (e) {
      setListError(formatApiMessage(e))
    } finally {
      setListLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadStudents()
  }, [loadStudents])

  const form = useForm({
    resolver: zodResolver(createStudentSchema),
    defaultValues,
  })

  async function onSubmit(values: CreateStudentFormValues) {
    setSubmitError(null)
    try {
      const created = await createStudent(values)
      setStudents((prev) => [created, ...prev])
      form.reset(defaultValues)
      setDialogOpen(false)
    } catch (e) {
      setSubmitError(formatApiMessage(e))
    }
  }

  function handleDialogChange(open: boolean) {
    setDialogOpen(open)
    if (!open) {
      form.reset(defaultValues)
      setSubmitError(null)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <PageIntro
          title="Estudiantes"
          description="Gestiona el padrón para seguimiento en zona rural: datos obligatorios y contexto opcional (dirección, representante)."
        />
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button
            variant="outline"
            size="default"
            className="gap-2"
            onClick={() => void loadStudents()}
            disabled={listLoading}
          >
            <RefreshCw
              className={listLoading ? "size-4 animate-spin" : "size-4"}
            />
            Actualizar
          </Button>
          <Button
            size="lg"
            className="gap-2 shadow-md"
            onClick={() => setDialogOpen(true)}
          >
            <UserPlus className="size-5" />
            Nuevo estudiante
          </Button>
        </div>
      </div>

      <div className="grid max-w-sm gap-4">
        <Card className="border-primary/15 from-primary/5 bg-gradient-to-br to-card ring-primary/10 shadow-sm ring-1">
          <CardHeader className="flex flex-row items-center gap-3 space-y-0 pb-2">
            <span className="bg-primary/15 text-primary flex size-11 items-center justify-center rounded-xl">
              <Users className="size-5" />
            </span>
            <div>
              <CardDescription>Total registrados</CardDescription>
              <CardTitle className="text-2xl tabular-nums">
                {listLoading ? "—" : students.length}
              </CardTitle>
            </div>
          </CardHeader>
        </Card>
      </div>

      <Card className="border-border/80 overflow-hidden shadow-md ring-1 ring-black/5 dark:ring-white/10">
        <CardHeader className="from-muted/30 border-border/60 flex flex-col gap-1 border-b bg-gradient-to-r to-transparent sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="bg-muted text-muted-foreground flex size-10 shrink-0 items-center justify-center rounded-xl">
              <BookUser className="size-5" />
            </span>
            <div>
              <CardTitle>Listado</CardTitle>
              <CardDescription>
                Cédula, nombre, curso e institución.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          {listLoading ? (
            <div className="text-muted-foreground flex items-center gap-2 text-sm">
              <RefreshCw className="size-4 animate-spin" />
              Cargando estudiantes…
            </div>
          ) : listError ? (
            <p className="text-destructive text-sm" role="alert">
              {listError}
            </p>
          ) : students.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-border/80 bg-muted/20 px-6 py-14 text-center">
              <span className="bg-background text-muted-foreground flex size-14 items-center justify-center rounded-2xl shadow-sm ring-1 ring-border">
                <Users className="size-7" />
              </span>
              <div className="max-w-sm space-y-1">
                <p className="text-foreground font-medium">
                  Aún no hay estudiantes
                </p>
                <p className="text-muted-foreground text-sm">
                  Agrega el primero para poder usar asistencia y futuros
                  reportes.
                </p>
              </div>
              <Button size="lg" className="gap-2" onClick={() => setDialogOpen(true)}>
                <UserPlus className="size-5" />
                Registrar estudiante
              </Button>
            </div>
          ) : (
            <div className="rounded-xl ring-1 ring-border/60">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40 hover:bg-muted/40">
                    <TableHead>Cédula</TableHead>
                    <TableHead>Nombre</TableHead>
                    <TableHead>Curso</TableHead>
                    <TableHead>Institución</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {students.map((s) => (
                    <TableRow
                      key={s._id}
                      className="transition-colors hover:bg-muted/30"
                    >
                      <TableCell className="text-muted-foreground tabular-nums">
                        {s.documentId}
                      </TableCell>
                      <TableCell className="font-medium">
                        {s.firstName} {s.lastName}
                      </TableCell>
                      <TableCell>
                        {s.grade} · {s.section}
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate sm:max-w-none">
                        {s.schoolName}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={handleDialogChange}>
        <DialogContent
          showCloseButton
          className="flex max-h-[min(90vh,720px)] max-w-[calc(100%-1.5rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg"
        >
          <DialogHeader className="border-border/60 space-y-2 border-b px-6 py-5">
            <div className="flex items-center gap-3">
              <span className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-xl">
                <UserPlus className="size-5" />
              </span>
              <div>
                <DialogTitle>Nuevo estudiante</DialogTitle>
                <DialogDescription className="sr-only">
                  Formulario de registro de estudiante
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <Form {...form}>
            <form
              id={STUDENT_FORM_ID}
              onSubmit={form.handleSubmit(onSubmit)}
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="grid max-h-[50vh] gap-4 overflow-y-auto px-6 py-5 sm:grid-cols-2 sm:max-h-[min(52vh,420px)]">
                <FormField
                  control={form.control}
                  name="documentId"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel>Cédula</FormLabel>
                      <FormControl>
                        <Input placeholder="Ej. 1801234567" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="firstName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nombre</FormLabel>
                      <FormControl>
                        <Input placeholder="Ej. María" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="lastName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Apellido</FormLabel>
                      <FormControl>
                        <Input placeholder="Ej. Pérez" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="grade"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Curso</FormLabel>
                      <FormControl>
                        <Input placeholder="Ej. 9°" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="section"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Paralelo</FormLabel>
                      <FormControl>
                        <Input placeholder="Ej. A" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="schoolName"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel>Institución o sede</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Nombre de la escuela o vereda"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="guardianPhone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Teléfono del representante (opcional)</FormLabel>
                      <FormControl>
                        <Input placeholder="Ej. 3001234567" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="community"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Dirección (opcional)</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Ej. Vereda El Retiro, vía principal"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {submitError ? (
                  <p
                    className="text-destructive text-sm sm:col-span-2"
                    role="alert"
                  >
                    {submitError}
                  </p>
                ) : null}
              </div>

              <DialogFooter className="mx-0 mb-0 mt-auto rounded-none border-border/60 border-t bg-muted/30 px-6 py-4 sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleDialogChange(false)}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={form.formState.isSubmitting}
                  className="min-w-[140px]"
                >
                  {form.formState.isSubmitting ? "Guardando…" : "Guardar"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
