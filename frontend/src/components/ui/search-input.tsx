"use client"

import { Search } from "lucide-react"

import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"

interface SearchInputProps
  extends Omit<React.ComponentProps<typeof Input>, "type"> {
  onClear?: () => void
}

function SearchInput({ className, onClear, ...props }: SearchInputProps) {
  return (
    <div className="relative">
      <Search className="text-muted-foreground pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2" />
      <Input
        type="search"
        autoComplete="off"
        className={cn("pl-9 pr-4", className)}
        {...props}
      />
    </div>
  )
}

export { SearchInput }
