export type Allergy = {
  substance: string
  reaction: string
}

export type Condition = {
  id: string
  name: string
  onset: string
  status: "active" | "resolved"
}

export type Frequency =
  | "once_daily"
  | "twice_daily"
  | "three_times"
  | "weekly"
  | "as_needed"

export type Medication = {
  id: string
  name: string
  dose: string
  frequency: Frequency
  status: "active" | "past"
  startDate: string
  endDate?: string
  prescriber: string
  refillDue?: string
  indication?: string
}

export type EncounterKind = "visit" | "lab" | "immunization" | "pharmacy"

export type Encounter = {
  id: string
  date: string
  facility: string
  clinician: string
  diagnosis: string
  note: string
  kind: EncounterKind
  source: "patient" | "clinician"
}

export type VitalKind = "bp" | "glucose" | "weight"

export type Vital = {
  id: string
  date: string
  kind: VitalKind
  systolic?: number
  diastolic?: number
  glucose?: number
  weight?: number
  note?: string
}

export type DocumentKind = "prescription" | "lab" | "discharge" | "other"

export type DocumentRef = {
  id: string
  title: string
  kind: DocumentKind
  filename: string
  mime: string
  storedName: string
  uploadedAt: string
  size: number
}

export type DoseTaken = {
  medicationId: string
  date: string
  slot: string
}

export type Patient = {
  id: string
  name: string
  dob: string
  sex: "female" | "male"
  bloodGroup: string
  phone: string
  place: string
  role: string
  nextOfKin: {
    name: string
    relation: string
    phone: string
  }
  allergies: Allergy[]
  conditions: Condition[]
  medications: Medication[]
  encounters: Encounter[]
  vitals: Vital[]
  documents: DocumentRef[]
  dosesTaken: DoseTaken[]
}

export type ShareScope = "emergency" | "visit"

export type Share = {
  code: string
  patientId: string
  scope: ShareScope
  expiresAt: string
  createdAt: string
}

export type StoreData = {
  patients: Patient[]
  shares: Share[]
}

export const FREQUENCIES: { value: Frequency; label: string }[] = [
  { value: "once_daily", label: "Once a day" },
  { value: "twice_daily", label: "Twice a day" },
  { value: "three_times", label: "Three times a day" },
  { value: "weekly", label: "Once a week" },
  { value: "as_needed", label: "When needed" },
]

export const DOCUMENT_KINDS: { value: DocumentKind; label: string }[] = [
  { value: "prescription", label: "Prescription" },
  { value: "lab", label: "Lab result" },
  { value: "discharge", label: "Discharge summary" },
  { value: "other", label: "Other" },
]

export const SHARE_WINDOWS = [
  { hours: 2, label: "2 hours" },
  { hours: 24, label: "24 hours" },
  { hours: 168, label: "7 days" },
] as const

export function frequencyLabel(frequency: Frequency) {
  return FREQUENCIES.find((item) => item.value === frequency)?.label ?? frequency
}
