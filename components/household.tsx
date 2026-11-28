"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"

import { ApiError, request } from "@/lib/client"
import type { Patient } from "@/lib/types"

type HouseholdValue = {
  patients: Patient[]
  patient: Patient
  ephemeral: boolean
  loading: boolean
  error: string | null
  select: (id: string) => void
  reload: () => Promise<void>
  reset: () => Promise<void>
}

const HouseholdContext = createContext<HouseholdValue | null>(null)

export function HouseholdProvider({ children }: { children: React.ReactNode }) {
  const [patients, setPatients] = useState<Patient[] | null>(null)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [ephemeral, setEphemeral] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    const data = await request<{ patients: Patient[]; ephemeral?: boolean }>("/api/patients")
    setPatients(data.patients)
    setEphemeral(Boolean(data.ephemeral))
    setError(null)
    setActiveId((current) => {
      const stored = current ?? window.localStorage.getItem("afyafile.patient")
      if (stored && data.patients.some((patient) => patient.id === stored)) return stored
      return data.patients[0]?.id ?? null
    })
  }, [])

  useEffect(() => {
    let cancelled = false
    reload().catch((reason: unknown) => {
      if (cancelled) return
      setError(reason instanceof ApiError ? reason.message : "The household file could not be opened")
    })
    return () => {
      cancelled = true
    }
  }, [reload])

  const value = useMemo<HouseholdValue | null>(() => {
    if (!patients || !activeId) return null
    const patient = patients.find((item) => item.id === activeId) ?? patients[0]
    if (!patient) return null
    return {
      patients,
      patient,
      ephemeral,
      loading: false,
      error,
      select: (id: string) => {
        setActiveId(id)
        window.localStorage.setItem("afyafile.patient", id)
      },
      reload,
      reset: async () => {
        const data = await request<{ patients: Patient[]; ephemeral?: boolean }>("/api/reset", {
          method: "POST",
        })
        setPatients(data.patients)
        setEphemeral(Boolean(data.ephemeral))
        setError(null)
      },
    }
  }, [patients, activeId, ephemeral, error, reload])

  if (error && !patients) {
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 px-6">
        <p className="font-heading text-3xl">The file did not open</p>
        <p className="text-muted-foreground">{error}</p>
        <button
          className="h-10 rounded-lg bg-primary px-4 text-primary-foreground"
          onClick={() => {
            setError(null)
            reload().catch((reason: unknown) => {
              setError(reason instanceof Error ? reason.message : "The household file could not be opened")
            })
          }}
        >
          Try again
        </button>
      </div>
    )
  }

  if (!value) {
    return (
      <div className="flex min-h-screen items-center justify-center px-6">
        <p className="text-muted-foreground">Opening the household file…</p>
      </div>
    )
  }

  return <HouseholdContext.Provider value={value}>{children}</HouseholdContext.Provider>
}

export function useHousehold() {
  const value = useContext(HouseholdContext)
  if (!value) throw new Error("useHousehold must be used inside the patient shell")
  return value
}
