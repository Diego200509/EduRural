"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { RefreshCw, UserPlus, Users } from "lucide-react"
import { useCallback, useEffect, useState } from "react"
import { Controller, useForm } from "react-hook-form"
import { z } from "zod"

import { PageIntro } from "@/components/layout/page-intro"
import { EntityAvatar } from "@/components/media/entity-avatar"
import { OptionalImageUpload } from "@/components/media/optional-image-upload"
import { ActionMenu } from "@/components/shared/action-menu"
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
import {
  createTeacher,
  deleteTeacher,
  fetchTeacher,
  fetchTeachers,
  updateTeacher,
} from "@/lib/teachers/api"
import type { Teacher } from "@/lib/teachers/types"

const createTeacherSchema = z.object({
  email: z.string().email("Correo inválido"),
  password: z.string().min(6, "Mínimo 6 caracteres"),
  firstName: z.string().min(1, "Nombre obligatorio"),
  lastName: z.string().min(1, "Apellido obligatorio"),
  photoUrl: z.string().max(500).optional(),
})

const editTeacherSchema = z.object({
  email: z.string().email("Correo inválido"),
  firstName: z.string().min(1, "Nombre obligatorio"),
  lastName: z.string().min(1, "Apellido obligatorio"),
  password: z
    .string()
    .refine((v) => v === "" || v.length >= 6, "Mínimo 6 caracteres si cambias la contraseña"),
  photoUrl: z.string().max(500).optional(),
})

type CreateTeacherForm = z.infer<typeof createTeacherSchema>
type EditTeacherForm = z.infer<typeof editTeacherSchema>

function teacherEmail(t: Teacher): string {
  return typeof t.userId === "object" && t.userId?.email ? t.userId.email : ""
}

export function TeachersAdminPanel() {
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [panelDialog, setPanelDialog] = useState<"create" | "view" | "edit" | null>(
    null
  )
  const [activeTeacher, setActiveTeacher] = useState<Teacher | null>(null)
  const [createError, setCreateError] = useState<string | null>(null)
  const [editError, setEditError] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Teacher | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  const load = useCallback(async () => {
    setError(null)
    setLoading(true)
    try {
      const data = await fetchTeachers()
      setTeachers(data)
    } catch (e) {
      setError(formatApiMessage(e))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const createForm = useForm<CreateTeacherForm>({
    resolver: zodResolver(createTeacherSchema),
    defaultValues: {
      email: "",
      password: "",
      firstName: "",
      lastName: "",
      photoUrl: undefined,
    },
  })

  const editForm = useForm<EditTeacherForm>({
    resolver: zodResolver(editTeacherSchema),
    defaultValues: {
      email: "",
      firstName: "",
      lastName: "",
      password: "",
      photoUrl: undefined,
    },
  })

  function handleDialogOpenChange(open: boolean) {
    if (!open) {
      setPanelDialog(null)
      setActiveTeacher(null)
      setCreateError(null)
      setEditError(null)
      createForm.reset({
        email: "",
        password: "",
        firstName: "",
        lastName: "",
        photoUrl: undefined,
      })
      editForm.reset({
        email: "",
        firstName: "",
        lastName: "",
        password: "",
        photoUrl: undefined,
      })
    }
  }

  function openCreate() {
    setCreateError(null)
    setActiveTeacher(null)
    createForm.reset({
      email: "",
      password: "",
      firstName: "",
      lastName: "",
      photoUrl: undefined,
    })
    setPanelDialog("create")
  }

  async function openView(t: Teacher) {
    setEditError(null)
    try {
      const fresh = await fetchTeacher(t._id)
      setActiveTeacher(fresh)
      setPanelDialog("view")
    } catch {
      setActiveTeacher(t)
      setPanelDialog("view")
    }
  }

  async function openEdit(t: Teacher) {
    setEditError(null)
    try {
      const fresh = await fetchTeacher(t._id)
      setActiveTeacher(fresh)
      editForm.reset({
        email: teacherEmail(fresh),
        firstName: fresh.firstName,
        lastName: fresh.lastName,
        password: "",
        photoUrl: fresh.photoUrl?.trim() || undefined,
      })
      setPanelDialog("edit")
    } catch (e) {
      setEditError(formatApiMessage(e))
    }
  }

  async function onCreateSubmit(values: CreateTeacherForm) {
    setCreateError(null)
    try {
      const created = await createTeacher({
        ...values,
        photoUrl: values.photoUrl?.trim() || undefined,
      })
      setTeachers((prev) => [created, ...prev])
      createForm.reset()
      setPanelDialog(null)
      setActiveTeacher(null)
    } catch (e) {
      setCreateError(formatApiMessage(e))
    }
  }

  async function onEditSubmit(values: EditTeacherForm) {
    if (!activeTeacher) return
    setEditError(null)
    try {
      const updated = await updateTeacher(activeTeacher._id, {
        email: values.email,
        firstName: values.firstName,
        lastName: values.lastName,
        photoUrl: values.photoUrl?.trim() ?? "",
        ...(values.password.trim()
          ? { password: values.password.trim() }
          : {}),
      })
      setTeachers((prev) =>
        prev.map((x) => (x._id === updated._id ? updated : x))
      )
      setPanelDialog(null)
      setActiveTeacher(null)
      editForm.reset()
    } catch (e) {
      setEditError(formatApiMessage(e))
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleteLoading(true)
    try {
      await deleteTeacher(deleteTarget._id)
      setTeachers((prev) => prev.filter((x) => x._id !== deleteTarget._id))
      setDeleteTarget(null)
    } catch (e) {
      setError(formatApiMessage(e))
      setDeleteTarget(null)
    } finally {
      setDeleteLoading(false)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-3 py-8 sm:px-4 sm:py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <PageIntro
          title="Profesores"
          description="Crea cuentas de docente: recibirán el rol teacher y podrán iniciar sesión con el correo y la contraseña que definas. Puedes ver, editar o eliminar desde el listado."
        />
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="default"
            className="gap-2"
            onClick={() => void load()}
            disabled={loading}
          >
            <RefreshCw
              className={loading ? "size-4 animate-spin" : "size-4"}
            />
            Actualizar
          </Button>
          <Button className="gap-2 shadow-md" onClick={openCreate}>
            <UserPlus className="size-5" />
            Nuevo profesor
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden shadow-md ring-1 ring-border/60">
        <CardHeader className="border-border/60 border-b bg-muted/20">
          <div className="flex items-start gap-3">
            <span className="bg-primary/12 text-primary flex size-10 items-center justify-center rounded-xl">
              <Users className="size-5" />
            </span>
            <div>
              <CardTitle>Listado</CardTitle>
              <CardDescription>
                Docentes vinculados a un usuario de la plataforma.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          {loading ? (
            <p className="text-muted-foreground text-sm">Cargando…</p>
          ) : error ? (
            <p className="text-destructive text-sm" role="alert">
              {error}
            </p>
          ) : teachers.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              No hay profesores registrados.
            </p>
          ) : (
            <div className="rounded-xl ring-1 ring-border/60 overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40 hover:bg-muted/40">
                    <TableHead>Nombre</TableHead>
                    <TableHead>Correo</TableHead>
                    <TableHead className="w-12" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {teachers.map((t) => (
                    <TableRow key={t._id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <EntityAvatar
                            imageUrl={t.photoUrl}
                            name={`${t.firstName} ${t.lastName}`}
                            size="sm"
                          />
                          <span>
                            {t.firstName} {t.lastName}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {teacherEmail(t) || "—"}
                      </TableCell>
                      <TableCell>
                        <ActionMenu
                          actions={{
                            onView: () => void openView(t),
                            onEdit: () => void openEdit(t),
                            onDelete: () => setDeleteTarget(t),
                          }}
                          aria-label={`Acciones de ${t.firstName} ${t.lastName}`}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={panelDialog !== null} onOpenChange={handleDialogOpenChange}>
        <DialogContent className="sm:max-w-md">
          {panelDialog === "create" ? (
            <>
              <DialogHeader>
                <DialogTitle>Nuevo profesor</DialogTitle>
                <DialogDescription>
                  El docente podrá iniciar sesión con este correo y contraseña.
                </DialogDescription>
              </DialogHeader>
              <Form {...createForm}>
                <form
                  onSubmit={createForm.handleSubmit(onCreateSubmit)}
                  className="flex flex-col gap-4"
                >
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField
                      control={createForm.control}
                      name="firstName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Nombre</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={createForm.control}
                      name="lastName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Apellido</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={createForm.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Correo (usuario)</FormLabel>
                        <FormControl>
                          <Input type="email" autoComplete="off" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={createForm.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Contraseña inicial</FormLabel>
                        <FormControl>
                          <Input
                            type="password"
                            autoComplete="new-password"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Controller
                    control={createForm.control}
                    name="photoUrl"
                    render={({ field }) => (
                      <OptionalImageUpload
                        label="Foto de perfil (opcional)"
                        value={field.value}
                        onChange={field.onChange}
                        previewName={`${createForm.watch("firstName")} ${createForm.watch("lastName")}`.trim() || "Docente"}
                      />
                    )}
                  />
                  {createError ? (
                    <p className="text-destructive text-sm" role="alert">
                      {createError}
                    </p>
                  ) : null}
                  <DialogFooter>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => handleDialogOpenChange(false)}
                    >
                      Cancelar
                    </Button>
                    <Button
                      type="submit"
                      disabled={createForm.formState.isSubmitting}
                    >
                      {createForm.formState.isSubmitting
                        ? "Guardando…"
                        : "Crear"}
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </>
          ) : null}

          {panelDialog === "view" && activeTeacher ? (
            <>
              <DialogHeader>
                <DialogTitle>Detalle del profesor</DialogTitle>
                <DialogDescription>
                  Datos del perfil y del usuario de acceso.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-3 py-2 text-sm">
                <div className="flex items-center gap-3">
                  <EntityAvatar
                    imageUrl={activeTeacher.photoUrl}
                    name={`${activeTeacher.firstName} ${activeTeacher.lastName}`}
                    size="md"
                  />
                  <div>
                    <p className="text-muted-foreground text-xs">Nombre</p>
                    <p className="font-medium">
                      {activeTeacher.firstName} {activeTeacher.lastName}
                    </p>
                  </div>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Correo</p>
                  <p className="font-medium">{teacherEmail(activeTeacher)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Rol</p>
                  <p className="font-medium capitalize">
                    {typeof activeTeacher.userId === "object" &&
                    activeTeacher.userId?.role
                      ? activeTeacher.userId.role
                      : "teacher"}
                  </p>
                </div>
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleDialogOpenChange(false)}
                >
                  Cerrar
                </Button>
                <Button
                  type="button"
                  onClick={() => void openEdit(activeTeacher)}
                >
                  Editar
                </Button>
              </DialogFooter>
            </>
          ) : null}

          {panelDialog === "edit" && activeTeacher ? (
            <>
              <DialogHeader>
                <DialogTitle>Editar profesor</DialogTitle>
                <DialogDescription>
                  Actualiza datos o correo. Deja la contraseña en blanco para no
                  cambiarla.
                </DialogDescription>
              </DialogHeader>
              <Form {...editForm}>
                <form
                  onSubmit={editForm.handleSubmit(onEditSubmit)}
                  className="flex flex-col gap-4"
                >
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField
                      control={editForm.control}
                      name="firstName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Nombre</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={editForm.control}
                      name="lastName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Apellido</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={editForm.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Correo (usuario)</FormLabel>
                        <FormControl>
                          <Input type="email" autoComplete="off" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={editForm.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nueva contraseña</FormLabel>
                        <FormControl>
                          <Input
                            type="password"
                            autoComplete="new-password"
                            placeholder="Dejar vacío = sin cambios"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Controller
                    control={editForm.control}
                    name="photoUrl"
                    render={({ field }) => (
                      <OptionalImageUpload
                        label="Foto de perfil (opcional)"
                        value={field.value}
                        onChange={field.onChange}
                        previewName={`${editForm.watch("firstName")} ${editForm.watch("lastName")}`.trim() || "Docente"}
                      />
                    )}
                  />
                  {editError ? (
                    <p className="text-destructive text-sm" role="alert">
                      {editError}
                    </p>
                  ) : null}
                  <DialogFooter>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => handleDialogOpenChange(false)}
                    >
                      Cancelar
                    </Button>
                    <Button
                      type="submit"
                      disabled={editForm.formState.isSubmitting}
                    >
                      {editForm.formState.isSubmitting
                        ? "Guardando…"
                        : "Guardar"}
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar profesor?</AlertDialogTitle>
            <AlertDialogDescription>
              Se eliminará el usuario y el perfil docente. Se quitará de todos los
              cursos donde estuviera asignado. Esta acción no se puede deshacer.
              {deleteTarget ? (
                <>
                  {" "}
                  <span className="text-foreground font-medium">
                    {deleteTarget.firstName} {deleteTarget.lastName}
                  </span>{" "}
                  ({teacherEmail(deleteTarget)}).
                </>
              ) : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteLoading}>
              Cancelar
            </AlertDialogCancel>
            <Button
              variant="destructive"
              onClick={() => void handleDelete()}
              disabled={deleteLoading}
            >
              {deleteLoading ? "Eliminando…" : "Eliminar"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
