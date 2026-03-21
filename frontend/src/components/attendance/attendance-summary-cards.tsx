"use client"

import { CalendarDays, ClipboardCheck } from "lucide-react"

import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

type Props = {
  listLoading: boolean
  recordsCount: number
  filterDate: string
}

export function AttendanceSummaryCards({
  listLoading,
  recordsCount,
  filterDate,
}: Props) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Card className="border-primary/20 from-primary/5 to-card bg-gradient-to-br shadow-sm ring-1 ring-primary/10 transition-all hover:shadow-md hover:ring-primary/15">
        <CardHeader className="flex flex-row items-center gap-3 space-y-0 pb-2">
          <span className="bg-primary/15 text-primary flex size-11 items-center justify-center rounded-xl">
            <ClipboardCheck className="size-5" />
          </span>
          <div>
            <CardDescription>Registros (vista actual)</CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {listLoading ? "—" : recordsCount}
            </CardTitle>
          </div>
        </CardHeader>
      </Card>
      <Card className="border-border/80 bg-card/80 shadow-sm ring-1 ring-border/60 transition-all hover:shadow-md">
        <CardHeader className="flex flex-row items-center gap-3 space-y-0 pb-2">
          <span className="bg-muted text-muted-foreground flex size-11 items-center justify-center rounded-xl">
            <CalendarDays className="size-5" />
          </span>
          <div>
            <CardDescription>Fecha en el calendario</CardDescription>
            <CardTitle className="text-base font-medium">
              {filterDate || "Todas las fechas"}
            </CardTitle>
          </div>
        </CardHeader>
      </Card>
    </div>
  )
}
