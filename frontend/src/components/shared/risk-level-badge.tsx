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
      "border-red-500/45 bg-red-500/12 text-red-800 dark:text-red-200",
  },
  medium: {
    label: "Riesgo medio",
    icon: AlertTriangle,
    className:
      "border-amber-500/45 bg-amber-500/12 text-amber-900 dark:text-amber-100",
  },
  low: {
    label: "Riesgo bajo",
    icon: Info,
    className:
      "border-sky-500/40 bg-sky-500/10 text-sky-900 dark:text-sky-100",
  },
}

function RiskLevelBadge({
  level,
  className,
}: {
  level: RiskLevel
  className?: string
}) {
  const c = config[level]
  const Icon = c.icon

  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1.5 font-medium [&>svg]:size-3.5",
        c.className,
        className
      )}
    >
      <Icon className="shrink-0" />
      {c.label}
    </Badge>
  )
}

export { RiskLevelBadge }
