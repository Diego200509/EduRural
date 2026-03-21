"use client"

import { Loader2 } from "lucide-react"
import type { ReactNode } from "react"

import { useAuth } from "@/components/providers/auth-provider"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export function AdminOnly({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <Loader2
          className="text-muted-foreground size-10 animate-spin"
          aria-label="Cargando"
        />
      </div>
    )
  }

  if (!user || user.role !== "admin") {
    return (
      <div className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 py-16">
        <Card>
          <CardHeader>
            <CardTitle>Acceso restringido</CardTitle>
            <CardDescription>
              Esta sección solo está disponible para el rol administrador.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground text-sm">
              Si necesitas gestionar cursos o profesores, inicia sesión con una
              cuenta de administración.
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return <>{children}</>
}
