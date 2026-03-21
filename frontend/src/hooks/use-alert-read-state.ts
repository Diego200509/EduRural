"use client"

import { useCallback, useEffect, useState } from "react"

const STORAGE_KEY = "edurural-alerts-read-student-ids-v1"

function loadReadIds(): Set<string> {
  if (typeof window === "undefined") return new Set()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return new Set()
    const arr = JSON.parse(raw) as unknown
    if (!Array.isArray(arr)) return new Set()
    return new Set(arr.filter((x): x is string => typeof x === "string"))
  } catch {
    return new Set()
  }
}

function saveReadIds(ids: Set<string>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...ids]))
  } catch {
    /* ignore quota / private mode */
  }
}

/**
 * IDs de estudiantes cuya alerta el usuario ya abrió (persistido en localStorage).
 */
export function useAlertReadState(enabled: boolean) {
  const [readIds, setReadIds] = useState<Set<string>>(() => new Set())

  useEffect(() => {
    if (!enabled) {
      setReadIds(new Set())
      return
    }
    setReadIds(loadReadIds())
  }, [enabled])

  useEffect(() => {
    if (!enabled) return
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) setReadIds(loadReadIds())
    }
    window.addEventListener("storage", onStorage)
    return () => window.removeEventListener("storage", onStorage)
  }, [enabled])

  const markRead = useCallback((studentId: string) => {
    setReadIds((prev) => {
      if (prev.has(studentId)) return prev
      const next = new Set(prev)
      next.add(studentId)
      saveReadIds(next)
      return next
    })
  }, [])

  const isRead = useCallback(
    (studentId: string) => readIds.has(studentId),
    [readIds]
  )

  return { readIds, markRead, isRead }
}
