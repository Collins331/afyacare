import type { Patient, ShareScope } from "@/lib/types"

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"

export function normalizeCode(input: string) {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, "")
}

export function formatCode(code: string) {
  const clean = normalizeCode(code)
  if (clean.length !== 8) return clean
  return `${clean.slice(0, 4)}-${clean.slice(4)}`
}

export function createCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(8))
  return Array.from(bytes, (byte) => ALPHABET[byte % ALPHABET.length]).join("")
}

export function presentPatient(patient: Patient, scope: ShareScope): Patient {
  if (scope === "visit") return patient
  return {
    ...patient,
    documents: [],
    encounters: patient.encounters.map((encounter) => ({ ...encounter, note: "" })),
  }
}
