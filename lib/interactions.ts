import type { Medication } from "@/lib/types"

const ANTI_INFLAMMATORIES = ["ibuprofen", "diclofenac", "aspirin", "naproxen"]
const BLOOD_PRESSURE_MEDICINES = [
  "amlodipine",
  "enalapril",
  "losartan",
  "hydrochlorothiazide",
  "nifedipine",
]

function normalize(name: string) {
  return name.trim().toLowerCase()
}

function matches(name: string, list: string[]) {
  return list.some((item) => name.includes(item))
}

export function medicationWarnings(existing: Medication[], incomingName: string) {
  const name = normalize(incomingName)
  if (!name) return []

  const warnings: string[] = []
  const active = existing.filter((medication) => medication.status === "active")
  const activeNames = active.map((medication) => normalize(medication.name))

  if (activeNames.some((current) => current === name)) {
    warnings.push(
      `${incomingName.trim()} is already on the active list. Saving it again duplicates therapy.`
    )
  }

  const incomingAntiInflammatory = matches(name, ANTI_INFLAMMATORIES)
  const hasBloodPressureMedicine = activeNames.some((current) =>
    matches(current, BLOOD_PRESSURE_MEDICINES)
  )
  if (incomingAntiInflammatory && hasBloodPressureMedicine) {
    warnings.push(
      "This anti-inflammatory can blunt blood pressure control when it is taken with amlodipine or a similar medicine."
    )
  }

  const hasAntiInflammatory = activeNames.some((current) =>
    matches(current, ANTI_INFLAMMATORIES)
  )
  if (incomingAntiInflammatory && hasAntiInflammatory) {
    warnings.push(
      "Another anti-inflammatory is already active. Taking two together raises the chance of stomach bleeding."
    )
  }

  return warnings
}
