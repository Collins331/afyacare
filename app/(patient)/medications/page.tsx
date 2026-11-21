"use client"

import { useState } from "react"
import { toast } from "sonner"

import { Choice } from "@/components/choice"
import { Field } from "@/components/field"
import { useHousehold } from "@/components/household"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { ApiError, request } from "@/lib/client"
import { formatDay, nairobiToday } from "@/lib/dates"
import { formatSlot, refillState, slotsFor } from "@/lib/schedule"
import type { Frequency, Medication } from "@/lib/types"
import { FREQUENCIES, frequencyLabel } from "@/lib/types"

export default function MedicationsPage() {
  const { patient, reload } = useHousehold()
  const today = nairobiToday()
  const active = patient.medications.filter((medication) => medication.status === "active")
  const past = patient.medications.filter((medication) => medication.status === "past")
  const [open, setOpen] = useState(false)

  return (
    <div className="grid gap-6">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-4xl">Medications</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            What is being taken now, and what has already stopped.
          </p>
        </div>
        <Dialog
          open={open}
          onOpenChange={(next) => {
            setOpen(next)
          }}
        >
          <DialogTrigger render={<Button className="h-10" />}>Add medicine</DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Add a medicine</DialogTitle>
              <DialogDescription>
                AfyaFile checks a short built-in list for duplicates and a few risky pairs.
              </DialogDescription>
            </DialogHeader>
            <MedicationForm
              patientId={patient.id}
              onSaved={async () => {
                await reload()
                setOpen(false)
              }}
            />
          </DialogContent>
        </Dialog>
      </div>

      {active.length === 0 ? (
        <p className="rounded-2xl border border-dashed px-4 py-10 text-center text-muted-foreground">
          No active medicines. Add one when a clinician prescribes it.
        </p>
      ) : (
        <ul className="grid gap-3">
          {active.map((medication) => (
            <MedicineCard key={medication.id} medication={medication} today={today} />
          ))}
        </ul>
      )}

      {past.length > 0 ? (
        <section className="grid gap-3">
          <h2 className="font-heading text-2xl">Past</h2>
          <ul className="grid gap-3">
            {past.map((medication) => (
              <MedicineCard key={medication.id} medication={medication} today={today} />
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}

function MedicineCard({ medication, today }: { medication: Medication; today: string }) {
  const refill = refillState(medication, today)
  return (
    <li className="rounded-2xl bg-card px-4 py-3 ring-1 ring-foreground/10">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-lg">{medication.name}</p>
        <span className="text-muted-foreground">{medication.dose}</span>
        {refill === "overdue" ? <Badge variant="destructive">Refill overdue</Badge> : null}
        {refill === "soon" ? <Badge variant="destructive">Refill due {formatDay(medication.refillDue!)}</Badge> : null}
        {medication.status === "past" ? <Badge variant="outline">Stopped</Badge> : null}
      </div>
      <p className="text-sm text-muted-foreground">
        {frequencyLabel(medication.frequency)}
        {slotsFor(medication.frequency).length > 0
          ? ` · ${slotsFor(medication.frequency).map(formatSlot).join(", ")}`
          : ""}
        {medication.indication ? ` · ${medication.indication}` : ""}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        {medication.prescriber} · since {formatDay(medication.startDate)}
        {medication.endDate ? ` · stopped ${formatDay(medication.endDate)}` : ""}
      </p>
    </li>
  )
}

function MedicationForm({ patientId, onSaved }: { patientId: string; onSaved: () => Promise<void> }) {
  const [name, setName] = useState("")
  const [dose, setDose] = useState("")
  const [frequency, setFrequency] = useState<Frequency | "">("once_daily")
  const [prescriber, setPrescriber] = useState("")
  const [startDate, setStartDate] = useState(nairobiToday())
  const [indication, setIndication] = useState("")
  const [warnings, setWarnings] = useState<string[]>([])
  const [saving, setSaving] = useState(false)

  async function save(acknowledge: boolean) {
    setSaving(true)
    try {
      await request(`/api/patients/${patientId}/medications`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          dose,
          frequency,
          prescriber,
          startDate,
          indication,
          acknowledge,
        }),
      })
      toast.success(acknowledge ? "Medicine saved with the warning" : "Medicine added")
      setWarnings([])
      await onSaved()
    } catch (error) {
      if (error instanceof ApiError && error.status === 409 && error.warnings) {
        setWarnings(error.warnings)
      } else {
        toast.error(error instanceof ApiError ? error.message : "The medicine could not be saved")
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      className="grid gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        void save(warnings.length > 0)
      }}
    >
      <Field label="Name">
        <Input className="h-10" value={name} onChange={(event) => setName(event.target.value)} placeholder="Ibuprofen" required />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Dose">
          <Input className="h-10" value={dose} onChange={(event) => setDose(event.target.value)} placeholder="400 mg" required />
        </Field>
        <Field label="Schedule">
          <Choice value={frequency} onChange={setFrequency} options={FREQUENCIES} />
        </Field>
      </div>
      <Field label="Prescriber">
        <Input className="h-10" value={prescriber} onChange={(event) => setPrescriber(event.target.value)} placeholder="Dr. Wanjiku" required />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Started">
          <Input className="h-10" type="date" max={nairobiToday()} value={startDate} onChange={(event) => setStartDate(event.target.value)} required />
        </Field>
        <Field label="For">
          <Input className="h-10" value={indication} onChange={(event) => setIndication(event.target.value)} placeholder="Pain" />
        </Field>
      </div>
      {warnings.length > 0 ? (
        <div className="rounded-xl border border-clay/40 bg-clay-soft px-3 py-2 text-sm">
          <p className="font-medium">Check this before saving</p>
          <ul className="mt-1 list-disc pl-4">
            {warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </div>
      ) : null}
      <Button type="submit" className="h-10" disabled={saving}>
        {saving ? "Saving…" : warnings.length > 0 ? "Save anyway" : "Add medicine"}
      </Button>
    </form>
  )
}
