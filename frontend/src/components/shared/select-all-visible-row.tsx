"use client"

import { useEffect, useRef } from "react"

type SelectAllVisibleRowProps = {
  visibleIds: string[]
  selectedIds: readonly string[]
  onToggleAll: () => void
  disabled?: boolean
  inputId: string
  label?: string
}

/**
 * Checkbox maestro para la lista filtrada: marca o quita todos los IDs visibles.
 * Estado indeterminado si solo una parte está seleccionada.
 */
export function SelectAllVisibleRow({
  visibleIds,
  selectedIds,
  onToggleAll,
  disabled,
  inputId,
  label = "Marcar todos (resultados actuales)",
}: SelectAllVisibleRowProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const allSelected =
    visibleIds.length > 0 &&
    visibleIds.every((id) => selectedIds.includes(id))
  const someSelected =
    !allSelected &&
    visibleIds.some((id) => selectedIds.includes(id))

  useEffect(() => {
    const el = inputRef.current
    if (el) el.indeterminate = someSelected
  }, [someSelected])

  if (visibleIds.length === 0) return null

  return (
    <div className="border-border/60 bg-muted/20 flex items-center gap-3 rounded-lg border border-dashed px-3 py-2">
      <input
        ref={inputRef}
        id={inputId}
        type="checkbox"
        className="border-input size-4 shrink-0 rounded border"
        checked={allSelected}
        onChange={onToggleAll}
        disabled={disabled}
      />
      <label
        htmlFor={inputId}
        className="min-w-0 flex-1 cursor-pointer text-sm font-medium"
      >
        {label}
      </label>
    </div>
  )
}
