"use client"

import { ChevronRight } from "lucide-react"
import Link from "next/link"

import { RiskLevelBadge } from "@/components/shared/risk-level-badge"
import type { AtRiskStudent } from "@/lib/alerts/types"
import { cn } from "@/lib/utils"

type Props = {
  row: AtRiskStudent
  read: boolean
  onMarkRead: (studentId: string) => void
  onNavigate?: () => void
}

export function NotificationAlertItem({
  row,
  read,
  onMarkRead,
  onNavigate,
}: Props) {
  const { student, riskLevel, reasons } = row
  const href = `/alertas?studentId=${encodeURIComponent(student._id)}`
  const first = reasons[0]
  const preview = first
    ? first.length > 72
      ? `${first.slice(0, 72)}…`
      : first
    : ""

  return (
    <Link
      href={href}
      onClick={() => {
        onMarkRead(student._id)
        onNavigate?.()
      }}
      className={cn(
        "focus-visible:ring-ring relative block rounded-lg p-3 text-left transition-colors",
        "focus-visible:ring-2 focus-visible:outline-none",
        read
          ? "border-border/40 bg-muted/15 hover:bg-muted/40 border"
          : "border-primary/25 bg-primary/[0.06] hover:border-primary/40 hover:bg-primary/[0.11] border border-l-[3px] border-l-primary shadow-sm"
      )}
    >
      {!read ? (
        <span
          className="bg-primary ring-background absolute top-3 left-2.5 size-2 rounded-full ring-2"
          aria-hidden
        />
      ) : null}
      <div className={cn(!read && "pl-4")}>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-foreground text-sm font-semibold leading-tight">
              {student.firstName} {student.lastName}
            </p>
            <p className="text-muted-foreground mt-0.5 text-xs tabular-nums">
              Cédula {student.documentId}
            </p>
          </div>
          <RiskLevelBadge level={riskLevel} className="shrink-0 scale-90" />
        </div>
        {preview ? (
          <p className="text-muted-foreground mt-2 line-clamp-2 text-xs leading-snug">
            {preview}
          </p>
        ) : null}
        <span className="text-primary mt-2 flex items-center gap-0.5 text-xs font-medium">
          Ver en alertas
          <ChevronRight className="size-3.5" />
        </span>
      </div>
    </Link>
  )
}
