"use client"

import { CheckCircle2, Clock, XCircle } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { AttendanceStatus } from "@/lib/attendance/types"

const statusConfig: Record<
  AttendanceStatus,
  { label: string; icon: typeof CheckCircle2; className: string }
> = {
  present: {
    label: "Presente",
    icon: CheckCircle2,
    className:
      "border-emerald-500/40 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200",
  },
  late: {
    label: "Tarde",
    icon: Clock,
    className:
      "border-amber-500/40 bg-amber-500/15 text-amber-800 dark:text-amber-200",
  },
  absent: {
    label: "Ausente",
    icon: XCircle,
    className: "border-destructive/40 bg-destructive/15 text-destructive",
  },
}

function StatusBadge({ status }: { status: AttendanceStatus }) {
  const config = statusConfig[status]
  const Icon = config.icon

  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1.5 border font-medium transition-colors [&>svg]:size-3",
        config.className
      )}
    >
      <Icon className="size-3.5 shrink-0" />
      {config.label}
    </Badge>
  )
}

export { StatusBadge }
export type { AttendanceStatus }
