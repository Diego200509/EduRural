"use client"

import { useCallback, useEffect, useRef, useState } from "react"

import { fetchAtRiskStudents } from "@/lib/alerts/api"
import type { AtRiskStudent } from "@/lib/alerts/types"

const POLL_INTERVAL_MS = 25_000

/**
 * Estudiantes en riesgo para la campana (todos los niveles).
 * Polling + refresco al volver a la pestaña.
 */
export function useAlertNotifications(enabled: boolean) {
  const [atRisk, setAtRisk] = useState<AtRiskStudent[]>([])
  const [loading, setLoading] = useState(false)
  const mounted = useRef(true)

  const load = useCallback(
    async (silent: boolean) => {
      if (!enabled) return
      if (!silent) setLoading(true)
      try {
        const data = await fetchAtRiskStudents()
        if (mounted.current) setAtRisk(data)
      } catch {
        if (mounted.current) setAtRisk([])
      } finally {
        if (mounted.current) setLoading(false)
      }
    },
    [enabled]
  )

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  useEffect(() => {
    if (!enabled) {
      setAtRisk([])
      setLoading(false)
      return
    }
    void load(false)
  }, [enabled, load])

  useEffect(() => {
    if (!enabled) return
    const id = window.setInterval(() => void load(true), POLL_INTERVAL_MS)
    return () => window.clearInterval(id)
  }, [enabled, load])

  useEffect(() => {
    if (!enabled) return
    const onVis = () => {
      if (document.visibilityState === "visible") {
        void load(true)
      }
    }
    document.addEventListener("visibilitychange", onVis)
    return () => document.removeEventListener("visibilitychange", onVis)
  }, [enabled, load])

  return {
    atRisk,
    count: atRisk.length,
    loading,
    refresh: () => void load(true),
  }
}
