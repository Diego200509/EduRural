"use client"

import {
  Eye,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export interface ActionMenuActions {
  onView?: () => void
  onEdit?: () => void
  onDelete?: () => void
}

interface ActionMenuProps {
  actions: ActionMenuActions
  /** Ocultar acciones no definidas. Por defecto true. */
  hideEmpty?: boolean
  "aria-label"?: string
}

function ActionMenu({
  actions,
  hideEmpty = true,
  "aria-label": ariaLabel = "Acciones",
}: ActionMenuProps) {
  const hasActions =
    actions.onView || actions.onEdit || actions.onDelete

  if (!hasActions && hideEmpty) return null

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          className="h-8 w-8 shrink-0"
          aria-label={ariaLabel}
        >
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        {actions.onView && (
          <DropdownMenuItem onClick={actions.onView}>
            <Eye className="mr-2 size-4" />
            Ver
          </DropdownMenuItem>
        )}
        {actions.onEdit && (
          <DropdownMenuItem onClick={actions.onEdit}>
            <Pencil className="mr-2 size-4" />
            Editar
          </DropdownMenuItem>
        )}
        {actions.onDelete && (
          <DropdownMenuItem
            variant="destructive"
            onClick={actions.onDelete}
          >
            <Trash2 className="mr-2 size-4" />
            Eliminar
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export { ActionMenu }
