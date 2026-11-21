"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { emptyVisit, VisitForm, type VisitValues } from "@/components/visit-form"
import { ApiError, request } from "@/lib/client"
import { ageFromDob, formatDay, formatMonth, formatWhen } from "@/lib/dates"
import { formatCode } from "@/lib/share"
import type { Encounter, Patient, Share } from "@/lib/types"
import { DOCUMENT_KINDS, frequencyLabel, type EncounterKind } from "@/lib/types"
import { vitalFlag, vitalTitle, vitalUnit, vitalValue } from "@/lib/vitals"

type SharePayload = { share: Share; patient: Patient }

export default function ClinicRecordPage({ params }: { params: Promise<{ code: string }> }) {
  const [code, setCode] = useState<string | null>(null)
  const [payload, setPayload] = useState<SharePayload | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    params.then((resolved) => {
      if (cancelled) return
      setCode(resolved.code)
    })
    return () => {
      cancelled = true
    }
  }, [params])

  useEffect(() => {
    if (!code) return
    let cancelled = false
    setLoading(true)
    request<SharePayload>(`/api/shares/${code}`)
      .then((data) => {
        if (!cancelled) {
          setPayload(data)
          setError(null)
        }
      })
      .catch((reason: unknown) => {
        if (cancelled) return
        setPayload(null)
        setError(reason instanceof ApiError ? reason.message : "The shared record could not be opened")
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [code])

  if (loading) {
    return <p className="text-muted-foreground">Opening the shared record…</p>
  }

  if (error || !payload || !code) {
    return (
      <div className="grid gap-3">
        <h1 className="font-heading text-4xl">This code will not open</h1>
        <p className="text-muted-foreground">{error ?? "No share matches that code."}</p>
        <p className="text-sm text-muted-foreground">
          Ask {payload ? payload.patient.name : "the patient"} for a new code if the old one has ended.
        </p>
      </div>
    )
  }

  return (
    <Record
      code={code}
      payload={payload}
      onUpdated={(patient) => setPayload({ ...payload, patient })}
    />
  )
}

function Record({
  code,
  payload,
  onUpdated,
}: {
  code: string
  payload: SharePayload
  onUpdated: (patient: Patient) => void
}) {
  const { share, patient } = payload
  const activeMeds = patient.medications.filter((medication) => medication.status === "active")
  const conditions = patient.conditions.filter((condition) => condition.status === "active")
  const vitals = [...patient.vitals].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4)
  const groups = groupEncounters(patient.encounters)
  const [values, setValues] = useState<VisitValues>(emptyVisit())
  const [warnings, setWarnings] = useState<string[]>([])
  const [saving, setSaving] = useState(false)

  async function saveVisit() {
    setSaving(true)
    try {
      const data = await request<SharePayload & { warnings?: string[] }>(
        `/api/shares/${code}/encounters`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            date: values.date,
            facility: values.facility,
            clinician: values.clinician,
            diagnosis: values.diagnosis,
            note: values.note,
            acknowledge: warnings.length > 0,
            medication: values.medicationName.trim()
              ? {
                  name: values.medicationName,
                  dose: values.medicationDose,
                  frequency: values.medicationFrequency,
                }
              : null,
          }),
        }
      )
      onUpdated(data.patient)
      setValues(emptyVisit())
      setWarnings([])
      toast.success("Visit added to the patient file")
    } catch (error) {
      if (error instanceof ApiError && error.status === 409 && error.warnings) {
        setWarnings(error.warnings)
      } else {
        toast.error(error instanceof ApiError ? error.message : "The visit could not be saved")
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="grid gap-6">
      <div>
        <p className="text-sm text-muted-foreground">
          Code {formatCode(share.code)} · {share.scope === "emergency" ? "Emergency card" : "Full visit record"} · open until {formatWhen(share.expiresAt)}
        </p>
        <h1 className="font-heading text-4xl">{patient.name}</h1>
        <p className="text-muted-foreground">
          {ageFromDob(patient.dob)} years · {patient.sex} · {patient.bloodGroup} · {patient.place}
        </p>
      </div>

      <p className="rounded-2xl bg-clay-soft px-4 py-3 text-sm">
        You are viewing a shared copy. The link is the only lock. Do not use this screen for real patients.
        {share.scope === "emergency"
          ? " Notes and documents are hidden on an emergency share."
          : ""}
      </p>

      <section className="grid gap-3 sm:grid-cols-2">
        <article className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
          <h2 className="text-xs tracking-wide text-muted-foreground uppercase">Allergies</h2>
          <p className="mt-2 text-lg">
            {patient.allergies.length === 0
              ? "None recorded"
              : patient.allergies.map((allergy) => `${allergy.substance} (${allergy.reaction})`).join(", ")}
          </p>
        </article>
        <article className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
          <h2 className="text-xs tracking-wide text-muted-foreground uppercase">Active problems</h2>
          <p className="mt-2 text-lg">
            {conditions.length === 0 ? "None recorded" : conditions.map((condition) => condition.name).join(", ")}
          </p>
        </article>
        <article className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10 sm:col-span-2">
          <h2 className="text-xs tracking-wide text-muted-foreground uppercase">Current medicines</h2>
          {activeMeds.length === 0 ? (
            <p className="mt-2">None recorded</p>
          ) : (
            <ul className="mt-2 grid gap-1">
              {activeMeds.map((medication) => (
                <li key={medication.id}>
                  {medication.name} {medication.dose} · {frequencyLabel(medication.frequency)}
                  <span className="text-muted-foreground"> · {medication.prescriber}</span>
                </li>
              ))}
            </ul>
          )}
        </article>
        <article className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10 sm:col-span-2">
          <h2 className="text-xs tracking-wide text-muted-foreground uppercase">Next of kin</h2>
          <p className="mt-2">
            {patient.nextOfKin.name}, {patient.nextOfKin.relation} · {patient.nextOfKin.phone}
          </p>
        </article>
      </section>

      <section className="grid gap-2">
        <h2 className="font-heading text-2xl">Recent readings</h2>
        {vitals.length === 0 ? (
          <p className="text-sm text-muted-foreground">No readings in the file.</p>
        ) : (
          <ul className="grid gap-2">
            {vitals.map((vital) => (
              <li key={vital.id} className="flex items-center justify-between gap-3 rounded-xl bg-card px-3 py-2 ring-1 ring-foreground/10">
                <span>
                  {vitalTitle(vital.kind)} {vitalValue(vital)} {vitalUnit(vital.kind)}
                  {vitalFlag(vital) ? <Badge variant="destructive" className="ml-2">{vitalFlag(vital)}</Badge> : null}
                </span>
                <span className="text-sm text-muted-foreground">{formatDay(vital.date)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="grid gap-4">
        <h2 className="font-heading text-2xl">Timeline</h2>
        {groups.length === 0 ? (
          <p className="text-sm text-muted-foreground">No visits in the file.</p>
        ) : (
          groups.map((group) => (
            <div key={group.key} className="grid gap-2">
              <h3 className="text-sm text-muted-foreground">{group.label}</h3>
              {group.items.map((encounter) => (
                <article key={encounter.id} className="rounded-2xl bg-card px-4 py-3 ring-1 ring-foreground/10">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">{kindLabel[encounter.kind]}</Badge>
                    {encounter.source === "clinician" ? <Badge variant="outline">Added in clinic</Badge> : null}
                    <span className="text-sm text-muted-foreground">{formatDay(encounter.date)}</span>
                  </div>
                  <p className="mt-1 text-lg">{encounter.diagnosis}</p>
                  <p className="text-sm text-muted-foreground">
                    {encounter.facility} · {encounter.clinician}
                  </p>
                  {encounter.note ? <p className="mt-2 text-sm leading-6">{encounter.note}</p> : null}
                </article>
              ))}
            </div>
          ))
        )}
      </section>

      {share.scope === "visit" ? (
        <section className="grid gap-3">
          <h2 className="font-heading text-2xl">Documents</h2>
          {patient.documents.length === 0 ? (
            <p className="text-sm text-muted-foreground">No documents in this file.</p>
          ) : (
            <ul className="grid gap-3">
              {patient.documents.map((document) => (
                <li key={document.id} className="rounded-2xl bg-card p-3 ring-1 ring-foreground/10">
                  <a className="text-lg underline-offset-4 hover:underline" href={`/api/documents/${document.id}`}>
                    {document.title}
                  </a>
                  <p className="text-sm text-muted-foreground">
                    {DOCUMENT_KINDS.find((item) => item.value === document.kind)?.label} · {document.filename}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      <section className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
        <h2 className="font-heading text-2xl">Add this visit</h2>
        <p className="mt-1 mb-3 text-sm text-muted-foreground">
          This writes back to {patient.name.split(" ")[0]}&apos;s file. Refresh the patient screen to see it.
        </p>
        <VisitForm
          values={values}
          onChange={(next) => {
            setValues(next)
            setWarnings([])
          }}
          onSubmit={saveVisit}
          saving={saving}
          warnings={warnings}
          allowMedication
          submitLabel="Save visit"
        />
      </section>
    </div>
  )
}

const kindLabel: Record<EncounterKind, string> = {
  visit: "Visit",
  lab: "Lab",
  immunization: "Immunization",
  pharmacy: "Pharmacy",
}

function groupEncounters(encounters: Encounter[]) {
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
