"use client"

import { toast } from "sonner"

import { useHousehold } from "@/components/household"
import { Button } from "@/components/ui/button"
import { ApiError, request } from "@/lib/client"
import { formatLongDay, nairobiMinutes, nairobiToday } from "@/lib/dates"
import { formatSlot, isScheduledToday, slotToMinutes, slotsFor } from "@/lib/schedule"
import type { Medication } from "@/lib/types"

export default function TodayPage() {
  const { patient, reload } = useHousehold()
  const today = nairobiToday()
  const now = nairobiMinutes()
  const due = patient.medications.filter((medication) => isScheduledToday(medication, today))
  const whenNeeded = patient.medications.filter(
    (medication) => medication.status === "active" && medication.frequency === "as_needed"
  )

  async function mark(medication: Medication, slot: string, taken: boolean) {
    try {
      await request(`/api/patients/${patient.id}/doses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ medicationId: medication.id, date: today, slot, taken }),
      })
      await reload()
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "That dose could not be updated")
    }
  }

  return (
    <div className="grid gap-6">
      <div>
        <p className="text-sm text-muted-foreground">{formatLongDay(today)}</p>
        <h1 className="font-heading text-4xl">Today</h1>
        <p className="mt-2 max-w-xl text-sm text-muted-foreground">
          Doses due from the schedule, kept inside AfyaFile. This prototype does not send SMS or
          phone alerts.
        </p>
      </div>

      {due.length === 0 ? (
        <p className="rounded-2xl border border-dashed px-4 py-10 text-center text-muted-foreground">
          {patient.name.split(" ")[0]} has no scheduled doses today.
        </p>
      ) : (
        <ul className="grid gap-3">
          {due.map((medication) =>
            slotsFor(medication.frequency).map((slot) => {
              const taken = patient.dosesTaken.some(
                (dose) =>
                  dose.medicationId === medication.id && dose.date === today && dose.slot === slot
              )
              const overdue = !taken && slotToMinutes(slot) + 30 < now
              return (
                <li
                  key={`${medication.id}-${slot}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-card px-4 py-3 ring-1 ring-foreground/10"
                >
                  <div>
                    <p className="text-lg">
                      {medication.name} <span className="text-base text-muted-foreground">{medication.dose}</span>
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {formatSlot(slot)}
                      {taken ? " · Taken" : overdue ? " · Still open" : " · Coming up"}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant={taken ? "outline" : "default"}
                    className="h-10"
                    onClick={() => mark(medication, slot, !taken)}
                  >
                    {taken ? "Undo" : "Taken"}
                  </Button>
                </li>
              )
            })
          )}
        </ul>
      )}

      {whenNeeded.length > 0 ? (
        <section className="grid gap-2">
          <h2 className="font-heading text-2xl">When needed</h2>
          <ul className="grid gap-2">
            {whenNeeded.map((medication) => (
              <li key={medication.id} className="text-sm">
                {medication.name}, {medication.dose}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}
