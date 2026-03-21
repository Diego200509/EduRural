"use client"

import { type LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"

interface FormSectionProps {
  title: string
  description?: string
  icon?: LucideIcon
  children: React.ReactNode
  className?: string
}

function FormSection({
  title,
  description,
  icon: Icon,
  children,
  className,
}: FormSectionProps) {
  return (
    <div
      className={cn(
        "space-y-3 rounded-xl border border-border/60 bg-muted/20 px-4 py-4",
        className
      )}
    >
      <div className="flex items-center gap-2">
        {Icon && <Icon className="text-muted-foreground size-4" />}
        <h3 className="text-sm font-medium">{title}</h3>
      </div>
      {description ? (
        <p className="text-muted-foreground text-xs">{description}</p>
      ) : null}
      <div className="space-y-4 pt-1">{children}</div>
    </div>
  )
}

export { FormSection }
