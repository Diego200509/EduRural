"use client"

import { GraduationCap } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const nav = [
  { href: "/", label: "Inicio" },
  { href: "/estudiantes", label: "Estudiantes" },
  { href: "/asistencia", label: "Asistencia" },
]

export function SiteHeader() {
  const pathname = usePathname()

  return (
    <header className="border-border/60 bg-card/85 supports-[backdrop-filter]:bg-card/70 sticky top-0 z-50 border-b backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4">
        <Link
          href="/"
          className="text-foreground flex items-center gap-2.5 font-semibold tracking-tight transition-opacity hover:opacity-90"
        >
          <span className="bg-primary text-primary-foreground flex size-9 items-center justify-center rounded-xl shadow-md">
            <GraduationCap className="size-5" aria-hidden />
          </span>
          <span className="hidden sm:inline">EduRural</span>
        </Link>
        <nav className="flex flex-wrap items-center justify-end gap-1">
          {nav.map((item) => {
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
                  active && "ring-ring/40 shadow-sm ring-2"
                )}
                asChild
              >
                <Link href={item.href}>{item.label}</Link>
              </Button>
            )
          })}
        </nav>
      </div>
    </header>
  )
}
