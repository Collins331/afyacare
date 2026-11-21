"use client"

import Link from "next/link"
import { Share2 } from "lucide-react"

import { ShareDialog } from "@/components/share-dialog"
import { useHousehold } from "@/components/household"
import { Button } from "@/components/ui/button"
import { ageFromDob, formatDay } from "@/lib/dates"
import { frequencyLabel } from "@/lib/types"

export default function EmergencyPage() {
  const { patient } = useHousehold()
  const activeMeds = patient.medications.filter((medication) => medication.status === "active")
  const activeConditions = patient.conditions.filter((condition) => condition.status === "active")

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="font-heading text-4xl">Emergency card</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          The short version to show a clinician before the full file is open.
        </p>
      </div>

      <section className="rounded-3xl bg-sidebar px-5 py-6 text-sidebar-foreground shadow-lg">
        <p className="text-xs tracking-[0.18em] uppercase text-sidebar-foreground/70">AfyaFile</p>
        <div className="mt-3 flex items-end justify-between gap-4">
          <div>
            <h2 className="font-heading text-4xl leading-none">{patient.name}</h2>
            <p className="mt-2 text-sm text-sidebar-foreground/80">
              {ageFromDob(patient.dob)} years · {patient.sex} · born {formatDay(patient.dob)}
            </p>
            <p className="text-sm text-sidebar-foreground/80">{patient.place}</p>
          </div>
          <p className="font-heading text-5xl leading-none">{patient.bloodGroup}</p>
        </div>
        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs tracking-wide text-sidebar-foreground/60 uppercase">Allergies</dt>
            <dd className="mt-1 text-lg">
              {patient.allergies.length === 0
                ? "None recorded"
                : patient.allergies.map((allergy) => `${allergy.substance} (${allergy.reaction})`).join(", ")}
            </dd>
          </div>
          <div>
            <dt className="text-xs tracking-wide text-sidebar-foreground/60 uppercase">Active conditions</dt>
            <dd className="mt-1 text-lg">
              {activeConditions.length === 0
                ? "None recorded"
                : activeConditions.map((condition) => condition.name).join(", ")}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs tracking-wide text-sidebar-foreground/60 uppercase">Current medicines</dt>
            <dd className="mt-1">
              {activeMeds.length === 0 ? (
                <p className="text-lg">None recorded</p>
              ) : (
                <ul className="grid gap-1">
                  {activeMeds.map((medication) => (
                    <li key={medication.id}>
                      {medication.name} {medication.dose} · {frequencyLabel(medication.frequency)}
                    </li>
                  ))}
                </ul>
              )}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs tracking-wide text-sidebar-foreground/60 uppercase">Next of kin</dt>
            <dd className="mt-1">
              {patient.nextOfKin.name}, {patient.nextOfKin.relation}
              <span className="block text-sidebar-foreground/80">{patient.nextOfKin.phone}</span>
            </dd>
          </div>
        </dl>
      </section>

      <div className="flex flex-wrap gap-2">
        <ShareDialog
          patient={patient}
          initialScope="emergency"
          trigger={
            <Button className="h-10">
              <Share2 />
              Share emergency card
            </Button>
          }
        />
        <ShareDialog
          patient={patient}
          initialScope="visit"
          trigger={
            <Button variant="outline" className="h-10">
              Share full record
            </Button>
          }
        />
        <Button variant="ghost" className="h-10" nativeButton={false} render={<Link href="/documents" />}>
          Filed documents
        </Button>
      </div>
    </div>
  )
}
