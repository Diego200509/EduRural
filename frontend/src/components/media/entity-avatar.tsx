"use client"

import { BookOpen, UserRound } from "lucide-react"

import { publicAssetUrl } from "@/lib/media/public-asset-url"
import { cn } from "@/lib/utils"

const sizeMap = {
  xs: { box: "size-7", text: "text-[10px]" },
  sm: { box: "size-9", text: "text-xs" },
  md: { box: "size-11", text: "text-sm" },
  lg: { box: "size-14", text: "text-base" },
} as const

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "?"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase()
}

type Props = {
  /** Ruta `/uploads/…` o URL absoluta */
  imageUrl?: string | null
  /** Para iniciales o texto alternativo */
  name: string
  size?: keyof typeof sizeMap
  shape?: "circle" | "rounded"
  className?: string
  iconFallback?: boolean
  bookIconFallback?: boolean
}

/**
 * Avatar con foto opcional; si no hay imagen, iniciales o icono genérico.
 */
export function EntityAvatar({
  imageUrl,
  name,
  size = "md",
  shape = "circle",
  className,
  iconFallback = false,
  bookIconFallback = false,
}: Props) {
  const src = publicAssetUrl(imageUrl ?? undefined)
  const rounded = shape === "circle" ? "rounded-full" : "rounded-xl"
  const { box, text } = sizeMap[size]

  if (src) {
    return (
      <img
        src={src}
        alt=""
        className={cn(
          "shrink-0 object-cover ring-2 ring-background",
          rounded,
          box,
          className
        )}
      />
    )
  }

  if (iconFallback) {
    const Icon = bookIconFallback ? BookOpen : UserRound
    return (
      <span
        className={cn(
          "bg-muted text-muted-foreground flex shrink-0 items-center justify-center ring-2 ring-background",
          rounded,
          box,
          className
        )}
        aria-hidden
      >
        <Icon className="size-[45%] opacity-80" />
      </span>
    )
  }

  return (
    <span
      className={cn(
        "bg-primary/15 text-primary flex shrink-0 items-center justify-center font-semibold tracking-tight ring-2 ring-background",
        rounded,
        box,
        text,
        className
      )}
      aria-hidden
    >
      {initialsFromName(name)}
    </span>
  )
}
