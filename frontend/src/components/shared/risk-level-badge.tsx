"use client"

import { AlertTriangle, Info, ShieldAlert } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { RiskLevel } from "@/lib/alerts/types"

const config: Record<
  RiskLevel,
  { label: string; icon: typeof AlertTriangle; className: string }
> = {
  high: {
    label: "Riesgo alto",
    icon: ShieldAlert,
    className:
      "border-red-600/50 bg-red-600/15 text-red-900 shadow-sm dark:border-red-500/55 dark:bg-red-500/20 dark:text-red-100",
  },
  medium: {
    label: "Riesgo medio",
    icon: AlertTriangle,
    className:
      "border-amber-600/50 bg-amber-500/18 text-amber-950 shadow-sm dark:border-amber-500/50 dark:bg-amber-500/20 dark:text-amber-50",
  },
  low: {
    label: "Riesgo bajo",
    icon: Info,
    className:
      "border-sky-600/45 bg-sky-500/15 text-sky-950 shadow-sm dark:border-sky-500/50 dark:bg-sky-500/18 dark:text-sky-50",
  },
}

function RiskLevelBadge({
  level,
  className,
  prominent = false,
}: {
  level: RiskLevel
  className?: string
  /** Badge más grande y visible en tarjetas */
  prominent?: boolean
}) {
  const c = config[level]
  const Icon = c.icon

  return (
    <Badge
      variant="outline"
      className={cn(
        "shrink-0 font-semibold [&>svg]:shrink-0",
        prominent
          ? "gap-2 px-3 py-1.5 text-sm shadow-md [&>svg]:size-4"
          : "gap-1.5 font-medium [&>svg]:size-3.5",
        c.className,
        prominent && "ring-2 ring-current/20",
        className
      )}
    >
      <Icon />
      {c.label}
    </Badge>
  )
}

/** Borde izquierdo + fondo suave para tarjetas de alerta */
function riskCardShellClass(level: RiskLevel): string {
  switch (level) {
    case "high":
      return "border-l-[5px] border-l-red-600 bg-gradient-to-br from-red-500/[0.06] via-card to-card dark:from-red-500/10"
    case "medium":
      return "border-l-[5px] border-l-amber-500 bg-gradient-to-br from-amber-500/[0.07] via-card to-card dark:from-amber-500/12"
    default:
      return "border-l-[5px] border-l-sky-500 bg-gradient-to-br from-sky-500/[0.06] via-card to-card dark:from-sky-500/10"
  }
}

export { RiskLevelBadge, riskCardShellClass }
