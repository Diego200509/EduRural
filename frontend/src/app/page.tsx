import { BookOpen, ClipboardCheck, MapPin } from "lucide-react"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

const features = [
  {
    href: "/estudiantes",
    title: "Estudiantes",
    description:
      "Registro con contexto rural: institución, dirección y contacto del representante.",
    icon: BookOpen,
  },
  {
    href: "/asistencia",
    title: "Asistencia",
    description:
      "Marca presente, ausente o tarde por día y revisa el historial cuando quieras.",
    icon: ClipboardCheck,
  },
]

export default function Home() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 py-12 md:py-16">
      <section className="relative overflow-hidden rounded-3xl border border-border/60 bg-card p-8 shadow-lg ring-1 ring-black/5 md:p-12 dark:ring-white/10">
        <div className="from-primary/12 pointer-events-none absolute -top-24 right-0 size-72 rounded-full bg-gradient-to-br to-transparent blur-3xl" />
        <div className="relative max-w-2xl space-y-5">
          <p className="text-primary inline-flex items-center gap-2 text-sm font-medium">
            <MapPin className="size-4" aria-hidden />
            Seguimiento en zona rural
          </p>
          <h1 className="text-foreground text-3xl font-semibold tracking-tight md:text-4xl">
            Menos deserción,{" "}
            <span className="text-primary">más permanencia</span> escolar
          </h1>
          <p className="text-muted-foreground text-base leading-relaxed md:text-lg">
            Herramienta web para registrar estudiantes y controlar asistencia,
            pensada para docentes y coordinación en contextos con trabajo
            infantil, desplazamientos y conectividad limitada.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Button size="lg" asChild>
              <Link href="/estudiantes">Registrar estudiantes</Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/asistencia">Tomar asistencia</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="grid gap-5 md:grid-cols-2">
        {features.map(({ href, title, description, icon: Icon }) => (
          <Card
            key={href}
            className="border-border/80 group shadow-md ring-1 ring-black/5 transition-shadow hover:shadow-lg dark:ring-white/10"
          >
            <CardHeader className="flex flex-row items-start gap-4 space-y-0">
              <span className="bg-primary/10 text-primary group-hover:bg-primary/15 flex size-12 shrink-0 items-center justify-center rounded-2xl transition-colors">
                <Icon className="size-6" aria-hidden />
              </span>
              <div className="space-y-1">
                <CardTitle className="text-lg">{title}</CardTitle>
                <CardDescription className="text-sm leading-relaxed">
                  {description}
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <Button variant="secondary" asChild>
                <Link href={href}>Abrir módulo</Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </section>
    </div>
  )
}
