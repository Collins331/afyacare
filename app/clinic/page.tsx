"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { normalizeCode } from "@/lib/share"

export default function ClinicEntryPage() {
  const router = useRouter()
  const [code, setCode] = useState("")
  const [error, setError] = useState("")

  return (
    <div className="grid gap-6">
      <div>
        <p className="text-sm text-muted-foreground">AfyaFile</p>
        <h1 className="font-heading text-4xl">Open a shared record</h1>
        <p className="mt-2 max-w-xl text-sm text-muted-foreground">
          Ask the patient for the code on their screen. The link is the only lock, and this desk
          is a prototype, not a system for real patients.
        </p>
      </div>
      <form
        className="grid gap-3 rounded-2xl bg-card p-4 ring-1 ring-foreground/10"
        onSubmit={(event) => {
          event.preventDefault()
          const clean = normalizeCode(code)
          if (clean.length !== 8) {
            setError("Codes are 8 characters, like K7M4-Q2P8.")
            return
          }
          router.push(`/clinic/${clean}`)
        }}
      >
        <label className="grid gap-1.5">
          <span className="text-sm font-medium">Share code</span>
          <Input
            className="h-12 font-heading text-2xl tracking-widest uppercase"
            value={code}
            onChange={(event) => {
              setCode(event.target.value)
              setError("")
            }}
            placeholder="K7M4-Q2P8"
            autoCapitalize="characters"
            autoComplete="off"
          />
        </label>
        {error ? <p className="text-sm text-clay">{error}</p> : null}
        <Button type="submit" className="h-10">
          Open record
        </Button>
      </form>
    </div>
  )
}
