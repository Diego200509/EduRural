"use client"

import { Bell } from "lucide-react"
import { useMemo, useState } from "react"

import { NotificationPanelList } from "@/components/notifications/notification-panel-list"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { useAlertNotifications } from "@/hooks/use-alert-notifications"
import { useAlertReadState } from "@/hooks/use-alert-read-state"
import { formatNotificationBadgeCount } from "@/lib/notifications/format-badge"

type Props = {
  /** Solo admin y docente ven alertas en este sistema */
  enabled: boolean
}

export function NotificationBell({ enabled }: Props) {
  const [open, setOpen] = useState(false)
  const { atRisk, count, loading, refresh } = useAlertNotifications(enabled)
  const { markRead, isRead, readIds } = useAlertReadState(enabled)
  const unreadCount = useMemo(
    () => atRisk.filter((r) => !readIds.has(r.student._id)).length,
    [atRisk, readIds]
  )
  const badge = formatNotificationBadgeCount(unreadCount)

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) {
          void refresh()
        }
      }}
    >
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon-lg"
          className="border-border/80 relative shrink-0 rounded-xl"
          aria-label={
            count > 0
              ? `Notificaciones: ${count} alerta${count === 1 ? "" : "s"}`
              : "Notificaciones de alertas"
          }
        >
          <Bell className="size-5" />
          {badge ? (
            <span
              className="bg-destructive text-destructive-foreground absolute -top-1 -right-1 flex min-h-[1.125rem] min-w-[1.125rem] items-center justify-center rounded-full px-1 text-[10px] font-bold tabular-nums shadow-sm ring-2 ring-background"
              aria-hidden
            >
              {badge}
            </span>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        side="bottom"
        sideOffset={8}
        className="w-[min(100vw-1.5rem,22rem)] p-0"
      >
        <div className="border-border/60 bg-muted/30 border-b px-3 py-2.5">
          <p className="text-foreground text-sm font-semibold">Alertas</p>
          <p className="text-muted-foreground text-xs">
            Estudiantes con riesgo por asistencia · se actualiza solo
          </p>
        </div>
        <NotificationPanelList
          items={atRisk}
          loading={loading}
          isRead={isRead}
          onMarkRead={markRead}
          onItemNavigate={() => setOpen(false)}
        />
      </PopoverContent>
    </Popover>
  )
}
