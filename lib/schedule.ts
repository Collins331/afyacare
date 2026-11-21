import { nairobiToday, parseDay } from "@/lib/dates"
import type { Frequency, Medication } from "@/lib/types"

export function slotsFor(frequency: Frequency) {
  switch (frequency) {
    case "once_daily":
      return ["08:00"]
    case "twice_daily":
      return ["08:00", "20:00"]
    case "three_times":
      return ["08:00", "14:00", "20:00"]
    case "weekly":
      return ["08:00"]
    case "as_needed":
      return []
  }
}

export function isScheduledToday(medication: Medication, today = nairobiToday()) {
  if (medication.status !== "active" || medication.frequency === "as_needed") return false
  if (medication.startDate > today) return false
  if (medication.frequency !== "weekly") return true
  return parseDay(medication.startDate).getDay() === parseDay(today).getDay()
}

export function slotToMinutes(slot: string) {
  const [hour, minute] = slot.split(":").map(Number)
  return hour * 60 + minute
}

export function formatSlot(slot: string) {
  const [hourText, minute] = slot.split(":")
  const hour = Number(hourText)
  const suffix = hour >= 12 ? "pm" : "am"
  const hour12 = hour % 12 || 12
  return `${hour12}:${minute} ${suffix}`
}

export function refillState(medication: Medication, today = nairobiToday()) {
  if (!medication.refillDue || medication.status !== "active") return null
  if (medication.refillDue < today) return "overdue" as const
  const due = parseDay(medication.refillDue).getTime()
  const now = parseDay(today).getTime()
  const days = Math.round((due - now) / 86_400_000)
  if (days <= 14) return "soon" as const
  return null
}
