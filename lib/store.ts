import { randomUUID } from "crypto"
import { promises as fs } from "fs"
import path from "path"

import { isDateOnly, nairobiToday } from "@/lib/dates"
import { HttpError } from "@/lib/http"
import { medicationWarnings } from "@/lib/interactions"
import { clearUploads, readHousehold, readUpload, saveUpload, writeHousehold } from "@/lib/postgres"
import { slotsFor } from "@/lib/schedule"
import { seedStore } from "@/lib/seed"
import { createCode, normalizeCode } from "@/lib/share"
import type {
  DocumentKind,
  DocumentRef,
  Encounter,
  EncounterKind,
  Frequency,
  Medication,
  Patient,
  Share,
  ShareScope,
  StoreData,
  Vital,
  VitalKind,
} from "@/lib/types"
import { FREQUENCIES } from "@/lib/types"

const dataDir = path.join(process.cwd(), "data")
const storeFile = path.join(dataDir, "records.json")
const uploadDir = path.join(dataDir, "uploads")

const ALLOWED_MIME: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "application/pdf": ".pdf",
}

const MAX_UPLOAD = 2 * 1024 * 1024

let queue: Promise<unknown> = Promise.resolve()
let diskDisabled = false
let memoryStore: StoreData | null = null
const memoryFiles = new Map<string, Buffer>()

function usesPostgres() {
  return Boolean(process.env.POSTGRES_URL)
}

function onVercel() {
  return process.env.VERCEL === "1"
}

export function editsAreEphemeral() {
  return onVercel() && !usesPostgres()
}

function locked<T>(task: () => Promise<T>) {
  const run = queue.then(task, task)
  queue = run.then(
    () => undefined,
    () => undefined
  )
  return run
}

async function ensure() {
  if (usesPostgres()) return readHousehold()
  if (diskDisabled && memoryStore) return memoryStore
  if (onVercel()) {
    diskDisabled = true
    if (!memoryStore) memoryStore = seedStore()
    return memoryStore
  }
  try {
    const raw = await fs.readFile(storeFile, "utf8")
    return JSON.parse(raw) as StoreData
  } catch {
    const seeded = memoryStore ?? seedStore()
    memoryStore = seeded
    await write(seeded)
    return memoryStore
  }
}

async function write(data: StoreData) {
  if (usesPostgres()) {
    await writeHousehold(data)
    return
  }
  memoryStore = data
  if (diskDisabled || onVercel()) {
    diskDisabled = true
    return
  }
  try {
    await fs.mkdir(dataDir, { recursive: true })
    const temporary = `${storeFile}.tmp`
    await fs.writeFile(temporary, JSON.stringify(data, null, 2))
    await fs.rename(temporary, storeFile)
  } catch {
    diskDisabled = true
  }
}

async function saveBytes(storedName: string, bytes: Buffer) {
  if (usesPostgres()) {
    await saveUpload(storedName, bytes)
    return
  }
  if (diskDisabled || onVercel()) {
    diskDisabled = true
    memoryFiles.set(storedName, bytes)
    return
  }
  try {
    await fs.mkdir(uploadDir, { recursive: true })
    await fs.writeFile(path.join(uploadDir, storedName), bytes)
  } catch {
    diskDisabled = true
    memoryFiles.set(storedName, bytes)
  }
}

async function loadBytes(storedName: string) {
  if (usesPostgres()) return readUpload(storedName)
  const cached = memoryFiles.get(storedName)
  if (cached) return cached
  try {
    return await fs.readFile(path.join(uploadDir, storedName))
  } catch {
    return null
  }
}

function patientOrThrow(data: StoreData, patientId: string) {
  const patient = data.patients.find((item) => item.id === patientId)
  if (!patient) throw new HttpError(404, "That person is not in the household file")
  return patient
}

function assertDay(value: string, label: string) {
  if (!isDateOnly(value)) throw new HttpError(400, `${label} needs a real date`)
  return value
}

function assertNotFuture(value: string) {
  if (value > nairobiToday()) throw new HttpError(400, "That date is still in the future")
}

function assertFrequency(value: unknown): Frequency {
  if (typeof value !== "string" || !FREQUENCIES.some((item) => item.value === value)) {
    throw new HttpError(400, "Choose how often the medicine is taken")
  }
  return value as Frequency
}

export function listPatients() {
  return locked(async () => {
    const data = await ensure()
    return data.patients
  })
}

export function resetRecords() {
  return locked(async () => {
    const seeded = seedStore()
    memoryFiles.clear()
    if (usesPostgres()) await clearUploads()
    await write(seeded)
    if (!usesPostgres() && !diskDisabled && !onVercel()) {
      const existing = await fs.readdir(uploadDir).catch(() => [] as string[])
      await Promise.all(
        existing
          .filter((name) => name !== ".gitkeep")
          .map((name) => fs.rm(path.join(uploadDir, name), { force: true }))
      )
    }
    return seeded.patients
  })
}

export type EncounterInput = {
  date: string
  facility: string
  clinician: string
  diagnosis: string
  note: string
  kind?: EncounterKind
  source: Encounter["source"]
  medication?: {
    name: string
    dose: string
    frequency: Frequency
  } | null
  acknowledge?: boolean
}

export function addEncounter(patientId: string, input: EncounterInput) {
  return locked(async () => {
    const data = await ensure()
    const patient = patientOrThrow(data, patientId)
    const encounter = buildEncounter(patient, input)
    patient.encounters.unshift(encounter.encounter)
    if (encounter.medication) patient.medications.unshift(encounter.medication)
    await write(data)
    return { patient, warnings: encounter.warnings }
  })
}

function buildEncounter(patient: Patient, input: EncounterInput) {
  const date = assertDay(input.date, "Visit date")
  assertNotFuture(date)
  const facility = input.facility.trim()
  const clinician = input.clinician.trim()
  const diagnosis = input.diagnosis.trim()
  const note = input.note.trim()
  if (!facility || !clinician || !diagnosis) {
    throw new HttpError(400, "Facility, clinician, and diagnosis are required")
  }
  if (facility.length > 160 || clinician.length > 120 || diagnosis.length > 180) {
    throw new HttpError(400, "One of the visit fields is too long")
  }
  if (note.length > 1200) throw new HttpError(400, "The note is too long")
  if (input.source === "clinician" && note.length < 3) {
    throw new HttpError(400, "Add a short note for the patient file")
  }

  let medication: Medication | undefined
  let warnings: string[] = []
  if (input.medication?.name.trim()) {
    const name = input.medication.name.trim()
    const dose = input.medication.dose.trim()
    if (!dose) throw new HttpError(400, "Add a dose for the new medicine")
    if (name.length > 120 || dose.length > 80) {
      throw new HttpError(400, "The medicine name or dose is too long")
    }
    const frequency = assertFrequency(input.medication.frequency)
    warnings = medicationWarnings(patient.medications, name)
    if (warnings.length && !input.acknowledge) {
      throw new HttpError(409, "Review the medicine warning before saving", warnings)
    }
    medication = {
      id: randomUUID(),
      name,
      dose,
      frequency,
      status: "active",
      startDate: date,
      prescriber: clinician,
    }
  }

  const kinds: EncounterKind[] = ["visit", "lab", "immunization", "pharmacy"]
  const kind = input.kind && kinds.includes(input.kind) ? input.kind : "visit"
  const encounter: Encounter = {
    id: randomUUID(),
    date,
    facility,
    clinician,
    diagnosis,
    note,
    kind,
    source: input.source,
  }
  return { encounter, medication, warnings }
}

export function addMedication(
  patientId: string,
  input: {
    name: string
    dose: string
    frequency: unknown
    prescriber: string
    startDate: string
    indication?: string
    acknowledge?: boolean
  }
) {
  return locked(async () => {
    const data = await ensure()
    const patient = patientOrThrow(data, patientId)
    const name = input.name.trim()
    const dose = input.dose.trim()
    const prescriber = input.prescriber.trim()
    const startDate = assertDay(input.startDate, "Start date")
    assertNotFuture(startDate)
    if (!name || !dose || !prescriber) {
      throw new HttpError(400, "Name, dose, and prescriber are required")
    }
    if (name.length > 120 || dose.length > 80 || prescriber.length > 120) {
      throw new HttpError(400, "One of the medicine fields is too long")
    }
    const frequency = assertFrequency(input.frequency)
    const warnings = medicationWarnings(patient.medications, name)
    if (warnings.length && !input.acknowledge) {
      throw new HttpError(409, "Review the medicine warning before saving", warnings)
    }
    const medication: Medication = {
      id: randomUUID(),
      name,
      dose,
      frequency,
      status: "active",
      startDate,
      prescriber,
      indication: input.indication?.trim() || undefined,
    }
    patient.medications.unshift(medication)
    await write(data)
    return { patient, warnings }
  })
}

export function setDose(
  patientId: string,
  input: { medicationId: string; date: string; slot: string; taken: boolean }
) {
  return locked(async () => {
    const data = await ensure()
    const patient = patientOrThrow(data, patientId)
    const medication = patient.medications.find((item) => item.id === input.medicationId)
    if (!medication || medication.status !== "active") {
      throw new HttpError(404, "That medicine is not on the active list")
    }
    const date = assertDay(input.date, "Dose date")
    if (!slotsFor(medication.frequency).includes(input.slot)) {
      throw new HttpError(400, "That dose time is not on the schedule")
    }
    patient.dosesTaken = patient.dosesTaken.filter(
      (dose) =>
        !(
          dose.medicationId === input.medicationId &&
          dose.date === date &&
          dose.slot === input.slot
        )
    )
    if (input.taken) {
      patient.dosesTaken.push({
        medicationId: input.medicationId,
        date,
        slot: input.slot,
      })
    }
    await write(data)
    return patient
  })
}

export function addVital(
  patientId: string,
  input: {
    date: string
    kind: VitalKind
    systolic?: number
    diastolic?: number
    glucose?: number
    weight?: number
    note?: string
  }
) {
  return locked(async () => {
    const data = await ensure()
    const patient = patientOrThrow(data, patientId)
    const date = assertDay(input.date, "Reading date")
    assertNotFuture(date)
    const vital: Vital = { id: randomUUID(), date, kind: input.kind }
    if (input.kind === "bp") {
      vital.systolic = assertNumber(input.systolic, "Systolic", 60, 250)
      vital.diastolic = assertNumber(input.diastolic, "Diastolic", 30, 160)
      if (vital.diastolic >= vital.systolic) {
        throw new HttpError(400, "Diastolic pressure should be lower than systolic")
      }
    } else if (input.kind === "glucose") {
      vital.glucose = assertNumber(input.glucose, "Glucose", 1, 40)
    } else if (input.kind === "weight") {
      vital.weight = assertNumber(input.weight, "Weight", 1, 300)
    } else {
      throw new HttpError(400, "Choose blood pressure, glucose, or weight")
    }
    const note = input.note?.trim() ?? ""
    if (note.length > 200) throw new HttpError(400, "The note is too long")
    if (note) vital.note = note
    patient.vitals.unshift(vital)
    await write(data)
    return patient
  })
}

function assertNumber(value: unknown, label: string, min: number, max: number) {
  const number = typeof value === "number" ? value : Number(value)
  if (!Number.isFinite(number) || number < min || number > max) {
    throw new HttpError(400, `${label} should be between ${min} and ${max}`)
  }
  return Math.round(number * 10) / 10
}

export function addDocument(
  patientId: string,
  input: { title: string; kind: DocumentKind; filename: string; mime: string; bytes: Buffer }
) {
  return locked(async () => {
    const data = await ensure()
    const patient = patientOrThrow(data, patientId)
    const extension = ALLOWED_MIME[input.mime]
    if (!extension) throw new HttpError(400, "Upload a JPEG, PNG, WebP, or PDF")
    if (input.bytes.length === 0) throw new HttpError(400, "That file is empty")
    if (input.bytes.length > MAX_UPLOAD) throw new HttpError(400, "Files need to be 2 MB or smaller")
    const title = input.title.trim()
    if (!title) throw new HttpError(400, "Give the document a title")
    if (title.length > 140) throw new HttpError(400, "The title is too long")
    const kinds: DocumentKind[] = ["prescription", "lab", "discharge", "other"]
    if (!kinds.includes(input.kind)) throw new HttpError(400, "Choose a document type")

    const id = randomUUID()
    const storedName = `${id}${extension}`
    await saveBytes(storedName, input.bytes)
    const document: DocumentRef = {
      id,
      title,
      kind: input.kind,
      filename: path.basename(input.filename).slice(0, 180) || `upload${extension}`,
      mime: input.mime,
      storedName,
      uploadedAt: new Date().toISOString(),
      size: input.bytes.length,
    }
    patient.documents.unshift(document)
    await write(data)
    return patient
  })
}

export function readDocument(id: string) {
  return locked(async () => {
    if (!/^[a-zA-Z0-9-]{16,}$/.test(id)) return null
    const data = await ensure()
    for (const patient of data.patients) {
      const document = patient.documents.find((item) => item.id === id)
      if (!document) continue
      const bytes = await loadBytes(document.storedName)
      if (!bytes) return null
      return { document, bytes }
    }
    return null
  })
}

export function createShare(input: { patientId: string; scope: ShareScope; hours: number }) {
  return locked(async () => {
    const data = await ensure()
    patientOrThrow(data, input.patientId)
    if (input.scope !== "emergency" && input.scope !== "visit") {
      throw new HttpError(400, "Choose an emergency card or a full visit record")
    }
    if (![2, 24, 168].includes(input.hours)) {
      throw new HttpError(400, "Choose 2 hours, 24 hours, or 7 days")
    }
    const share: Share = {
      code: createCode(),
      patientId: input.patientId,
      scope: input.scope,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + input.hours * 60 * 60 * 1000).toISOString(),
    }
    data.shares.push(share)
    await write(data)
    return share
  })
}

export function readShare(code: string) {
  return locked(async () => {
    const data = await ensure()
    const share = findShare(data, code)
    if (!share) throw new HttpError(404, "No share matches that code")
    if (new Date(share.expiresAt).getTime() <= Date.now()) {
      throw new HttpError(410, "This share has ended")
    }
    const patient = patientOrThrow(data, share.patientId)
    return { share, patient }
  })
}

export function addSharedEncounter(code: string, input: Omit<EncounterInput, "source" | "kind">) {
  return locked(async () => {
    const data = await ensure()
    const share = findShare(data, code)
    if (!share) throw new HttpError(404, "No share matches that code")
    if (new Date(share.expiresAt).getTime() <= Date.now()) {
      throw new HttpError(410, "This share has ended")
    }
    const patient = patientOrThrow(data, share.patientId)
    const built = buildEncounter(patient, { ...input, source: "clinician", kind: "visit" })
    patient.encounters.unshift(built.encounter)
    if (built.medication) patient.medications.unshift(built.medication)
    await write(data)
    return { share, patient, warnings: built.warnings }
  })
}

function findShare(data: StoreData, code: string) {
  const clean = normalizeCode(code)
  if (clean.length !== 8) return undefined
  return data.shares.find((share) => share.code === clean)
}
