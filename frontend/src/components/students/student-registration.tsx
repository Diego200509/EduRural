"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { isAxiosError } from "axios"
import { useCallback, useEffect, useState } from "react"
import { useForm } from "react-hook-form"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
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
import { createStudent, fetchStudents } from "@/lib/students/api"
import {
  type CreateStudentFormValues,
  createStudentSchema,
} from "@/lib/students/schema"
import type { Student } from "@/lib/students/types"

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

function formatApiMessage(err: unknown): string {
  if (isAxiosError(err)) {
    const data = err.response?.data as
      | { message?: string | string[] }
      | undefined
    if (Array.isArray(data?.message)) return data.message.join(" ")
    if (typeof data?.message === "string") return data.message
    return err.message || "Error al comunicarse con el servidor"
  }
  return "Ocurrió un error inesperado"
}

export function StudentRegistration() {
  const [students, setStudents] = useState<Student[]>([])
  const [listLoading, setListLoading] = useState(true)
  const [listError, setListError] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)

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
    } catch (e) {
      setSubmitError(formatApiMessage(e))
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Registro de estudiantes
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Alta y listado para el seguimiento en zona rural (MVP).
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Nuevo estudiante</CardTitle>
          <CardDescription>
            Completa los datos obligatorios. Los campos opcionales ayudan al
            contexto rural (comunidad, contacto del acudiente).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="grid gap-4 sm:grid-cols-2"
            >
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
                name="documentId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Documento o código (opcional)</FormLabel>
                    <FormControl>
                      <Input placeholder="Cédula / código interno" {...field} />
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
                    <FormLabel>Grado</FormLabel>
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
                    <FormLabel>Sección (opcional)</FormLabel>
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
                    <FormLabel>Teléfono acudiente (opcional)</FormLabel>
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
                    <FormLabel>Comunidad o vereda (opcional)</FormLabel>
                    <FormControl>
                      <Input placeholder="Ej. El Retiro" {...field} />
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
              <div className="sm:col-span-2">
                <Button type="submit" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting
                    ? "Guardando…"
                    : "Registrar estudiante"}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Estudiantes registrados</CardTitle>
          <CardDescription>
          </CardDescription>
        </CardHeader>
        <CardContent>
          {listLoading ? (
            <p className="text-muted-foreground text-sm">Cargando…</p>
          ) : listError ? (
            <p className="text-destructive text-sm" role="alert">
              {listError}
            </p>
          ) : students.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              Aún no hay estudiantes. Registra el primero con el formulario de
              arriba.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Grado</TableHead>
                  <TableHead>Institución</TableHead>
                  <TableHead>Documento</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {students.map((s) => (
                  <TableRow key={s._id}>
                    <TableCell className="font-medium">
                      {s.firstName} {s.lastName}
                    </TableCell>
                    <TableCell>
                      {s.grade}
                      {s.section ? ` · ${s.section}` : ""}
                    </TableCell>
                    <TableCell>{s.schoolName}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {s.documentId ?? "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
