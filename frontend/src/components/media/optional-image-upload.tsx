"use client"

import { Loader2, Trash2, Upload } from "lucide-react"
import { useId, useRef, useState } from "react"

import { EntityAvatar } from "@/components/media/entity-avatar"
import { Button } from "@/components/ui/button"
import { formatApiMessage } from "@/lib/api/errors"
import { publicAssetUrl } from "@/lib/media/public-asset-url"
import { uploadPublicImage } from "@/lib/uploads/api"
import { cn } from "@/lib/utils"

type Props = {
  label?: string
  value: string | undefined
  onChange: (path: string | undefined) => void
  disabled?: boolean
  /** Nombre para vista previa con iniciales si aún no hay imagen */
  previewName: string
  previewSize?: "sm" | "md"
  shape?: "circle" | "rounded"
  className?: string
}

const accept = "image/jpeg,image/png,image/webp,image/gif"

/**
 * Selector opcional de imagen: sube al API y expone la ruta pública.
 */
export function OptionalImageUpload({
  label = "Foto (opcional)",
  value,
  onChange,
  disabled,
  previewName,
  previewSize = "md",
  shape = "circle",
  className,
}: Props) {
  const inputId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return
    setError(null)
    setUploading(true)
    try {
      const url = await uploadPublicImage(file)
      onChange(url)
    } catch (err) {
      setError(formatApiMessage(err))
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className={cn("space-y-2", className)}>
      <p className="text-foreground text-sm font-medium">{label}</p>
      <div className="flex flex-wrap items-center gap-3">
        <EntityAvatar
          imageUrl={value}
          name={previewName}
          size={previewSize === "sm" ? "sm" : "md"}
          shape={shape}
          iconFallback
        />
        <div className="flex flex-wrap gap-2">
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept={accept}
            className="sr-only"
            disabled={disabled || uploading}
            onChange={(e) => void onPick(e)}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5"
            disabled={disabled || uploading}
            onClick={() => inputRef.current?.click()}
          >
            {uploading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Upload className="size-4" />
            )}
            {value ? "Cambiar imagen" : "Subir imagen"}
          </Button>
          {value ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-muted-foreground gap-1.5"
              disabled={disabled || uploading}
              onClick={() => onChange(undefined)}
            >
              <Trash2 className="size-4" />
              Quitar
            </Button>
          ) : null}
        </div>
      </div>
      {error ? (
        <p className="text-destructive text-xs" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}
