import type { Vital, VitalKind } from "@/lib/types"

export function vitalFlag(vital: Vital) {
  if (
    vital.kind === "bp" &&
    vital.systolic != null &&
    vital.diastolic != null &&
    (vital.systolic >= 140 || vital.diastolic >= 90)
  ) {
    return "High"
  }
  if (vital.kind === "glucose" && vital.glucose != null && vital.glucose >= 11) {
    return "High"
  }
  return null
}

export function vitalValue(vital: Vital) {
  if (vital.kind === "bp") return `${vital.systolic}/${vital.diastolic}`
  if (vital.kind === "glucose") return `${vital.glucose}`
  return `${vital.weight}`
}

export function vitalUnit(kind: VitalKind) {
  if (kind === "bp") return "mmHg"
  if (kind === "glucose") return "mmol/L"
  return "kg"
}

export function vitalTitle(kind: VitalKind) {
  if (kind === "bp") return "Blood pressure"
  if (kind === "glucose") return "Glucose"
  return "Weight"
}

export function latestVital(vitals: Vital[], kind: VitalKind) {
  return vitals
    .filter((vital) => vital.kind === kind)
    .sort((a, b) => b.date.localeCompare(a.date))[0]
}
