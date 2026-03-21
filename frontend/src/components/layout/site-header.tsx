"use client"

import { GraduationCap, Loader2, LogOut, Menu } from "lucide-react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useMemo, useState } from "react"

import { EntityAvatar } from "@/components/media/entity-avatar"
import { OptionalImageUpload } from "@/components/media/optional-image-upload"
import { NotificationBell } from "@/components/notifications/notification-bell"
import { useAuth } from "@/components/providers/auth-provider"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"

type NavItem = { href: string; label: string }

function navItemsForUser(
  role: "admin" | "teacher" | undefined
): NavItem[] {
  const common: NavItem[] = [
    { href: "/", label: "Inicio" },
    { href: "/estudiantes", label: "Estudiantes" },
    { href: "/asistencia", label: "Asistencia" },
    { href: "/alertas", label: "Alertas" },
    { href: "/reportes", label: "Reportes" },
  ]
  if (role === "admin") {
    return [
      { href: "/", label: "Inicio" },
      { href: "/admin/profesores", label: "Profesores" },
      { href: "/admin/cursos", label: "Cursos" },
      { href: "/estudiantes", label: "Estudiantes" },
      { href: "/asistencia", label: "Asistencia" },
      { href: "/alertas", label: "Alertas" },
      { href: "/reportes", label: "Reportes" },
    ]
  }
  if (role === "teacher") {
    return [
      { href: "/", label: "Inicio" },
      { href: "/mis-cursos", label: "Mis cursos" },
      { href: "/alertas", label: "Alertas" },
      { href: "/reportes", label: "Reportes" },
    ]
  }
  return [{ href: "/", label: "Inicio" }]
}

export function SiteHeader() {
  const pathname = usePathname()
  const router = useRouter()
  const { user, loading, logout, updateMyPhoto } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const nav = useMemo(() => navItemsForUser(user?.role), [user?.role])

  function handleLogout() {
    logout()
    router.push("/login")
    router.refresh()
  }

  if (pathname === "/login") {
    return null
  }

  return (
    <header className="border-border/60 bg-card/85 supports-[backdrop-filter]:bg-card/70 sticky top-0 z-50 border-b backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-4">
        <Link
          href="/"
          className="text-foreground flex min-w-0 items-center gap-2 font-semibold tracking-tight transition-opacity hover:opacity-90 sm:gap-2.5"
        >
          <span className="bg-primary text-primary-foreground flex size-9 shrink-0 items-center justify-center rounded-xl shadow-md">
            <GraduationCap className="size-5" aria-hidden />
          </span>
          <span className="truncate text-sm sm:text-base">EduRural</span>
        </Link>

        <nav
          className="hidden items-center gap-0.5 md:flex md:gap-1"
          aria-label="Navegación principal"
        >
          {loading ? (
            <Loader2 className="text-muted-foreground size-5 animate-spin" />
          ) : (
            nav.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href)
              return (
                <Button
                  key={item.href}
                  variant={active ? "secondary" : "ghost"}
                  size="sm"
                  className={cn(
                    "shrink-0",
                    active && "ring-ring/40 shadow-sm ring-2"
                  )}
                  asChild
                >
                  <Link href={item.href}>{item.label}</Link>
                </Button>
              )
            })
          )}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5">
          {loading ? null : user &&
          (user.role === "admin" || user.role === "teacher") ? (
            <NotificationBell enabled />
          ) : null}
          {loading ? null : user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="border-border/80 hidden gap-2 md:inline-flex"
                >
                  <EntityAvatar
                    imageUrl={user.photoUrl}
                    name={`${user.firstName} ${user.lastName}`}
                    size="xs"
                    className="ring-0"
                  />
                  <span className="max-w-[140px] truncate">
                    {user.firstName}
                  </span>
                  <span className="text-muted-foreground text-xs capitalize">
                    ({user.role === "admin" ? "admin" : "docente"})
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-[min(100vw-2rem,17rem)]">
                <div className="px-2 py-1.5">
                  <p className="text-sm font-medium">{user.email}</p>
                  <p className="text-muted-foreground text-xs">
                    {user.firstName} {user.lastName}
                  </p>
                </div>
                <div
                  className="border-border/60 border-t px-2 py-2"
                  onPointerDown={(e) => e.preventDefault()}
                >
                  <OptionalImageUpload
                    label="Tu foto (opcional)"
                    value={user.photoUrl?.trim() || undefined}
                    onChange={(path) => {
                      void updateMyPhoto(path?.trim() ?? "")
                    }}
                    previewName={`${user.firstName} ${user.lastName}`}
                    previewSize="sm"
                  />
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onClick={handleLogout}>
                  <LogOut className="size-4" />
                  Cerrar sesión
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}

          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            className="border-border/80 shrink-0 md:hidden"
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-dialog"
            aria-label="Abrir menú de navegación"
            onClick={() => setMobileOpen(true)}
          >
            <Menu className="size-5" aria-hidden />
          </Button>
        </div>
      </div>

      <Dialog open={mobileOpen} onOpenChange={setMobileOpen}>
        <DialogContent
          id="mobile-nav-dialog"
          showCloseButton
          overlayClassName="z-[60] bg-black/40"
          className={cn(
            "z-[60] flex h-[100dvh] max-h-[100dvh] max-w-none flex-col gap-0 rounded-none rounded-l-2xl border-y-0 border-r-0 p-0",
            "top-0 right-0 bottom-0 left-auto w-[min(100vw-0.75rem,18.5rem)] translate-x-0 translate-y-0",
            "data-[state=open]:slide-in-from-right data-[state=closed]:slide-out-to-right",
            "data-[state=open]:animate-in data-[state=closed]:animate-out",
            "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
            "duration-200 sm:max-w-none"
          )}
        >
          <DialogHeader className="border-border/60 shrink-0 border-b px-4 py-4 pr-12 text-left">
            <DialogTitle className="text-base">Menú</DialogTitle>
            <DialogDescription className="text-xs">
              Ir a una sección de la aplicación
            </DialogDescription>
          </DialogHeader>
          <nav
            className="flex flex-1 flex-col gap-1 overflow-y-auto p-3"
            aria-label="Navegación principal"
          >
            {user ? (
              <div className="border-border/60 mb-2 rounded-lg border bg-muted/30 px-3 py-2 text-sm">
                <p className="font-medium">
                  {user.firstName} {user.lastName}
                </p>
                <p className="text-muted-foreground text-xs">{user.email}</p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-2 w-full gap-2"
                  onClick={() => {
                    setMobileOpen(false)
                    handleLogout()
                  }}
                >
                  <LogOut className="size-4" />
                  Cerrar sesión
                </Button>
              </div>
            ) : null}
            {nav.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href)
              return (
                <Button
                  key={item.href}
                  variant={active ? "secondary" : "ghost"}
                  size="default"
                  className={cn(
                    "h-11 w-full justify-start text-base font-medium",
                    active && "ring-ring/40 ring-2"
                  )}
                  asChild
                >
                  <Link
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                  >
                    {item.label}
                  </Link>
                </Button>
              )
            })}
          </nav>
        </DialogContent>
      </Dialog>
    </header>
  )
}
