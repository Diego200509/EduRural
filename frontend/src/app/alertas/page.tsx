import { Suspense } from "react"

import { AlertsPanel } from "@/components/alerts/alerts-panel"

function AlertsFallback() {
  return (
    <div className="text-muted-foreground mx-auto max-w-6xl px-4 py-16 text-center text-sm">
      Cargando alertas…
    </div>
  )
}

export default function AlertasPage() {
  return (
    <Suspense fallback={<AlertsFallback />}>
      <AlertsPanel />
    </Suspense>
  )
}
