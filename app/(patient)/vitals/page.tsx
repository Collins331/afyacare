"use client"

import { useState } from "react"
import { toast } from "sonner"

import { Field } from "@/components/field"
import { useHousehold } from "@/components/household"
import { Sparkline } from "@/components/sparkline"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ApiError, request } from "@/lib/client"
import { formatDay, nairobiToday } from "@/lib/dates"
import { cn } from "@/lib/utils"
import type { VitalKind } from "@/lib/types"
import { vitalFlag, vitalTitle, vitalUnit, vitalValue } from "@/lib/vitals"

const kinds: VitalKind[] = ["bp", "glucose", "weight"]

export default function VitalsPage() {
  const { patient, reload } = useHousehold()
  const [kind, setKind] = useState<VitalKind>("bp")
  const readings = patient.vitals
    .filter((vital) => vital.kind === kind)
    .sort((a, b) => a.date.localeCompare(b.date))
  const newestFirst = [...readings].reverse()
  const series = readings.map((vital) =>
    kind === "bp" ? vital.systolic ?? 0 : kind === "glucose" ? vital.glucose ?? 0 : vital.weight ?? 0
  )

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="font-heading text-4xl">Vitals</h1>
        <p className="mt-1 max-w-xl text-sm text-muted-foreground">
          Home readings for monitoring. Blood pressure at or above 140/90, and glucose at or above
          11 mmol/L, are marked high.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {kinds.map((item) => (
          <Button
            key={item}
            type="button"
            variant={item === kind ? "default" : "outline"}
            className="h-10"
            onClick={() => setKind(item)}
          >
            {vitalTitle(item)}
          </Button>
        ))}
      </div>

      <section className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-heading text-2xl">{vitalTitle(kind)}</h2>
          <span className="text-sm text-muted-foreground">{vitalUnit(kind)}</span>
        </div>
        {readings.length === 0 ? (
          <p className="py-8 text-center text-muted-foreground">No {vitalTitle(kind).toLowerCase()} readings yet.</p>
        ) : (
          <>
            <Sparkline values={series} />
            <ul className="mt-3 divide-y">
              {newestFirst.map((vital) => {
                const flag = vitalFlag(vital)
                return (
                  <li key={vital.id} className="flex items-start justify-between gap-3 py-2">
                    <div>
                      <p className={cn("text-lg", flag && "text-clay")}>
                        {vitalValue(vital)} <span className="text-sm">{vitalUnit(kind)}</span>
                      </p>
                      {vital.note ? <p className="text-sm text-muted-foreground">{vital.note}</p> : null}
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-muted-foreground">{formatDay(vital.date)}</p>
                      {flag ? <Badge variant="destructive">{flag}</Badge> : null}
                    </div>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </section>

      <ReadingForm
        patientId={patient.id}
        kind={kind}
        onSaved={reload}
      />
    </div>
  )
}

function ReadingForm({
  patientId,
  kind,
  onSaved,
}: {
  patientId: string
  kind: VitalKind
  onSaved: () => Promise<void>
}) {
  const [date, setDate] = useState(nairobiToday())
  const [systolic, setSystolic] = useState("")
  const [diastolic, setDiastolic] = useState("")
  const [glucose, setGlucose] = useState("")
  const [weight, setWeight] = useState("")
  const [note, setNote] = useState("")
  const [saving, setSaving] = useState(false)

  async function save() {
    setSaving(true)
    try {
      await request(`/api/patients/${patientId}/vitals`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          kind,
          systolic: systolic === "" ? undefined : Number(systolic),
          diastolic: diastolic === "" ? undefined : Number(diastolic),
          glucose: glucose === "" ? undefined : Number(glucose),
          weight: weight === "" ? undefined : Number(weight),
          note,
        }),
      })
      setNote("")
      toast.success("Reading saved")
      await onSaved()
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "The reading could not be saved")
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      className="grid gap-3 rounded-2xl bg-card p-4 ring-1 ring-foreground/10"
      onSubmit={(event) => {
        event.preventDefault()
        void save()
      }}
    >
      <h2 className="font-heading text-2xl">Log a reading</h2>
      <Field label="Date">
        <Input className="h-10" type="date" max={nairobiToday()} value={date} onChange={(event) => setDate(event.target.value)} required />
      </Field>
      {kind === "bp" ? (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Systolic">
            <Input className="h-10" inputMode="numeric" value={systolic} onChange={(event) => setSystolic(event.target.value)} placeholder="128" required />
          </Field>
          <Field label="Diastolic">
            <Input className="h-10" inputMode="numeric" value={diastolic} onChange={(event) => setDiastolic(event.target.value)} placeholder="82" required />
          </Field>
        </div>
      ) : null}
      {kind === "glucose" ? (
        <Field label="Glucose (mmol/L)">
          <Input className="h-10" inputMode="decimal" value={glucose} onChange={(event) => setGlucose(event.target.value)} placeholder="8.4" required />
        </Field>
      ) : null}
      {kind === "weight" ? (
        <Field label="Weight (kg)">
          <Input className="h-10" inputMode="decimal" value={weight} onChange={(event) => setWeight(event.target.value)} placeholder="74" required />
        </Field>
      ) : null}
      <Field label="Note">
        <Input className="h-10" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Morning, before medicine" />
      </Field>
      <Button type="submit" className="h-10" disabled={saving}>
        {saving ? "Saving…" : "Save reading"}
      </Button>
    </form>
  )
}
