"use client"

import { Bell, Inbox } from "lucide-react"
import Link from "next/link"

import { NotificationAlertItem } from "@/components/notifications/notification-alert-item"
import { Button } from "@/components/ui/button"
import type { AtRiskStudent } from "@/lib/alerts/types"
import { cn } from "@/lib/utils"

const MAX_ITEMS = 12

type Props = {
  items: AtRiskStudent[]
  loading: boolean
  isRead: (studentId: string) => boolean
  onMarkRead: (studentId: string) => void
  onItemNavigate?: () => void
}

export function NotificationPanelList({
  items,
  loading,
  isRead,
  onMarkRead,
  onItemNavigate,
}: Props) {
  const shown = items.slice(0, MAX_ITEMS)
  const more = items.length - shown.length

  if (loading && items.length === 0) {
    return (
      <div className="text-muted-foreground flex flex-col items-center gap-2 py-10 text-sm">
        <Bell className="size-8 animate-pulse opacity-40" />
        Cargando alertas…
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 px-2 py-10 text-center">
        <span className="bg-muted text-muted-foreground flex size-12 items-center justify-center rounded-2xl">
          <Inbox className="size-6" />
        </span>
        <p className="text-foreground text-sm font-medium">
          Sin alertas por ahora
        </p>
        <p className="text-muted-foreground max-w-[240px] text-xs leading-relaxed">
          Cuando el sistema detecte riesgo por asistencia, aparecerá aquí.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col">
      <div
        className={cn(
          "max-h-72 space-y-2 overflow-y-auto overscroll-contain p-2",
          "[scrollbar-width:none] [-ms-overflow-style:none]",
          "[&::-webkit-scrollbar]:hidden"
        )}
      >
        {shown.map((row) => (
          <NotificationAlertItem
            key={row.student._id}
            row={row}
            read={isRead(row.student._id)}
            onMarkRead={onMarkRead}
            onNavigate={onItemNavigate}
          />
        ))}
      </div>
      {more > 0 ? (
        <p className="text-muted-foreground border-border/60 border-t px-3 py-2 text-center text-[11px]">
          +{more} más en la página de alertas
        </p>
      ) : null}
      <div className="border-border/60 border-t p-2">
        <Button variant="secondary" size="sm" className="w-full" asChild>
          <Link href="/alertas" onClick={onItemNavigate}>
            Ver todas las alertas
          </Link>
        </Button>
      </div>
    </div>
  )
}
