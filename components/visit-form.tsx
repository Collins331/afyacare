"use client"

import { useState } from "react"

import { Choice } from "@/components/choice"
import { Field } from "@/components/field"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { nairobiToday } from "@/lib/dates"
import type { EncounterKind, Frequency } from "@/lib/types"
import { FREQUENCIES } from "@/lib/types"

export type VisitValues = {
  date: string
  facility: string
  clinician: string
  diagnosis: string
  note: string
  kind: EncounterKind
  medicationName: string
  medicationDose: string
  medicationFrequency: Frequency | ""
}

export function emptyVisit(kind: EncounterKind = "visit"): VisitValues {
  return {
    date: nairobiToday(),
    facility: "",
    clinician: "",
    diagnosis: "",
    note: "",
    kind,
    medicationName: "",
    medicationDose: "",
    medicationFrequency: "",
  }
}

export function VisitForm({
  values,
  onChange,
  onSubmit,
  saving,
  warnings,
  allowMedication = false,
  allowKind = false,
  submitLabel,
}: {
  values: VisitValues
  onChange: (values: VisitValues) => void
  onSubmit: () => void
  saving: boolean
  warnings?: string[]
  allowMedication?: boolean
  allowKind?: boolean
  submitLabel: string
}) {
  const [showMedication, setShowMedication] = useState(false)

  function update(patch: Partial<VisitValues>) {
    onChange({ ...values, ...patch })
  }

  return (
    <form
      className="grid gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit()
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Date">
          <Input
            type="date"
            className="h-10"
            max={nairobiToday()}
            value={values.date}
            onChange={(event) => update({ date: event.target.value })}
            required
          />
        </Field>
        {allowKind ? (
          <Field label="Kind of record">
            <Choice
              value={values.kind}
              onChange={(kind) => update({ kind })}
              options={[
                { value: "visit", label: "Clinic visit" },
                { value: "lab", label: "Lab result" },
                { value: "immunization", label: "Immunization" },
                { value: "pharmacy", label: "Pharmacy" },
              ]}
            />
          </Field>
        ) : null}
      </div>
      <Field label="Facility">
        <Input
          className="h-10"
          value={values.facility}
          onChange={(event) => update({ facility: event.target.value })}
          placeholder="Mbagathi County Hospital"
          required
        />
      </Field>
      <Field label="Clinician">
        <Input
          className="h-10"
          value={values.clinician}
          onChange={(event) => update({ clinician: event.target.value })}
          placeholder="Dr. Achieng"
          required
        />
      </Field>
      <Field label="Diagnosis">
        <Input
          className="h-10"
          value={values.diagnosis}
          onChange={(event) => update({ diagnosis: event.target.value })}
          placeholder="Hypertension review"
          required
        />
      </Field>
      <Field label="Note">
        <Textarea
          value={values.note}
          onChange={(event) => update({ note: event.target.value })}
          placeholder="What was decided, and what to watch at home."
        />
      </Field>
      {allowMedication ? (
        <div className="grid gap-3 rounded-xl border bg-muted/40 p-3">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={showMedication}
              onChange={(event) => {
                setShowMedication(event.target.checked)
                if (!event.target.checked) {
                  update({ medicationName: "", medicationDose: "", medicationFrequency: "" })
                }
              }}
            />
            Add a medicine from this visit
          </label>
          {showMedication ? (
            <div className="grid gap-3">
              <Field label="Medicine">
                <Input
                  className="h-10"
                  value={values.medicationName}
                  onChange={(event) => update({ medicationName: event.target.value })}
                  placeholder="Amlodipine"
                />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Dose">
                  <Input
                    className="h-10"
                    value={values.medicationDose}
                    onChange={(event) => update({ medicationDose: event.target.value })}
                    placeholder="5 mg"
                  />
                </Field>
                <Field label="Schedule">
                  <Choice
                    value={values.medicationFrequency}
                    onChange={(medicationFrequency) => update({ medicationFrequency })}
                    options={FREQUENCIES}
                    placeholder="How often"
                  />
                </Field>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
      {warnings && warnings.length > 0 ? (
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
        {saving ? "Saving…" : warnings && warnings.length > 0 ? "Save anyway" : submitLabel}
      </Button>
    </form>
  )
}
