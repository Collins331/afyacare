"use client"

import { useState } from "react"
import { toast } from "sonner"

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
import { emptyVisit, VisitForm, type VisitValues } from "@/components/visit-form"
import { ApiError, request } from "@/lib/client"
import { formatDay, formatMonth } from "@/lib/dates"
import type { Encounter, EncounterKind, Patient } from "@/lib/types"
import { latestVital, vitalFlag, vitalUnit, vitalValue } from "@/lib/vitals"

const kindLabel: Record<EncounterKind, string> = {
  visit: "Visit",
  lab: "Lab",
  immunization: "Immunization",
  pharmacy: "Pharmacy",
}

export default function TimelinePage() {
  const { patient, reload } = useHousehold()
  const [open, setOpen] = useState(false)
  const [values, setValues] = useState<VisitValues>(emptyVisit())
  const [saving, setSaving] = useState(false)
  const groups = groupEncounters(patient.encounters)
  const due = [...patient.encounters]
    .sort((a, b) => b.date.localeCompare(a.date))
    .find((encounter) => /due/i.test(encounter.diagnosis))
  const latestPressure = latestVital(patient.vitals, "bp")
  const latestGlucose = latestVital(patient.vitals, "glucose")

  async function saveVisit() {
    setSaving(true)
    try {
      await request(`/api/patients/${patient.id}/encounters`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: values.date,
          facility: values.facility,
          clinician: values.clinician,
          diagnosis: values.diagnosis,
          note: values.note,
          kind: values.kind,
        }),
      })
      await reload()
      setValues(emptyVisit())
      setOpen(false)
      toast.success("Visit added to the timeline")
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "The visit could not be saved")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="grid gap-6">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">{patient.place}</p>
          <h1 className="font-heading text-4xl">Timeline</h1>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button className="h-10" />}>Add visit</DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Add a visit</DialogTitle>
              <DialogDescription>
                Record what the facility wrote down, in {patient.name.split(" ")[0]}&apos;s own file.
              </DialogDescription>
            </DialogHeader>
            <VisitForm
              values={values}
              onChange={setValues}
              onSubmit={saveVisit}
              saving={saving}
              allowKind
              submitLabel="Add to timeline"
            />
          </DialogContent>
        </Dialog>
      </div>

      <section className="grid gap-3 sm:grid-cols-2">
        <article className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
          <p className="text-xs tracking-wide text-muted-foreground uppercase">Allergies</p>
          {patient.allergies.length === 0 ? (
            <p className="mt-2 text-lg">None recorded</p>
          ) : (
            <ul className="mt-2 grid gap-1">
              {patient.allergies.map((allergy) => (
                <li key={allergy.substance} className="text-lg">
                  {allergy.substance}
                  <span className="text-base text-clay"> · {allergy.reaction}</span>
                </li>
              ))}
            </ul>
          )}
        </article>
        <article className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
          <p className="text-xs tracking-wide text-muted-foreground uppercase">Conditions</p>
          {patient.conditions.filter((condition) => condition.status === "active").length === 0 ? (
            <p className="mt-2 text-lg">No active conditions</p>
          ) : (
            <ul className="mt-2 flex flex-wrap gap-2">
              {patient.conditions
                .filter((condition) => condition.status === "active")
                .map((condition) => (
                  <li key={condition.id}>
                    <Badge>{condition.name}</Badge>
                  </li>
                ))}
            </ul>
          )}
        </article>
      </section>

      {due ? (
        <p className="rounded-2xl bg-clay-soft px-4 py-3 text-sm">
          Still open from {formatDay(due.date)}: {due.diagnosis} at {due.facility}.
        </p>
      ) : null}
      {latestPressure && vitalFlag(latestPressure) ? (
        <p className="rounded-2xl bg-clay-soft px-4 py-3 text-sm">
          Latest blood pressure is {vitalValue(latestPressure)} {vitalUnit("bp")}, above 140/90.
        </p>
      ) : null}
      {latestGlucose && vitalFlag(latestGlucose) ? (
        <p className="rounded-2xl bg-clay-soft px-4 py-3 text-sm">
          Latest glucose is {vitalValue(latestGlucose)} {vitalUnit("glucose")}, at or above 11.
        </p>
      ) : null}

      {groups.length === 0 ? (
        <p className="rounded-2xl border border-dashed px-4 py-10 text-center text-muted-foreground">
          No visits yet. Add the last clinic, lab, or pharmacy stop.
        </p>
      ) : (
        <div className="grid gap-8">
          {groups.map((group) => (
            <section key={group.key} className="grid gap-3">
              <h2 className="font-heading text-2xl">{group.label}</h2>
              <ol className="grid gap-3">
                {group.items.map((encounter) => (
                  <EncounterCard key={encounter.id} encounter={encounter} />
                ))}
              </ol>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}

function EncounterCard({ encounter }: { encounter: Encounter }) {
  return (
    <li className="rounded-2xl bg-card px-4 py-3 ring-1 ring-foreground/10">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary">{kindLabel[encounter.kind]}</Badge>
        {encounter.source === "clinician" ? <Badge variant="outline">Added in clinic</Badge> : null}
        <span className="text-sm text-muted-foreground">{formatDay(encounter.date)}</span>
      </div>
      <p className="mt-2 text-lg">{encounter.diagnosis}</p>
      <p className="text-sm text-muted-foreground">
        {encounter.facility} · {encounter.clinician}
      </p>
      {encounter.note ? <p className="mt-2 text-sm leading-6">{encounter.note}</p> : null}
    </li>
  )
}

function groupEncounters(encounters: Patient["encounters"]) {
  const sorted = [...encounters].sort((a, b) => b.date.localeCompare(a.date))
  const groups: { key: string; label: string; items: Encounter[] }[] = []
  for (const encounter of sorted) {
    const key = encounter.date.slice(0, 7)
    const last = groups.at(-1)
    if (!last || last.key !== key) {
      groups.push({ key, label: formatMonth(encounter.date), items: [encounter] })
    } else {
      last.items.push(encounter)
    }
  }
  return groups
}
