"use client"

import { useState } from "react"
import { toast } from "sonner"

import { Choice } from "@/components/choice"
import { Field } from "@/components/field"
import { useHousehold } from "@/components/household"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ApiError, request } from "@/lib/client"
import { formatWhen } from "@/lib/dates"
import type { DocumentKind, Patient } from "@/lib/types"
import { DOCUMENT_KINDS } from "@/lib/types"

export default function DocumentsPage() {
  const { patient, reload } = useHousehold()

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="font-heading text-4xl">Documents</h1>
        <p className="mt-1 max-w-xl text-sm text-muted-foreground">
          Keep a photo or PDF of a prescription, lab slip, or discharge note with the file. Up to 2 MB.
        </p>
      </div>
      <UploadForm patientId={patient.id} onSaved={reload} />
      {patient.documents.length === 0 ? (
        <p className="rounded-2xl border border-dashed px-4 py-10 text-center text-muted-foreground">
          Nothing filed yet. A phone photo of the paper slip is enough.
        </p>
      ) : (
        <ul className="grid gap-4">
          {patient.documents.map((document) => (
            <li key={document.id} className="overflow-hidden rounded-2xl bg-card ring-1 ring-foreground/10">
              {document.mime.startsWith("image/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`/api/documents/${document.id}`}
                  alt={document.title}
                  className="max-h-72 w-full object-contain bg-muted"
                />
              ) : null}
              <div className="grid gap-1 px-4 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-lg">{document.title}</p>
                  <Badge variant="secondary">{labelFor(document.kind)}</Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  {document.filename} · {formatWhen(document.uploadedAt)}
                </p>
                <a className="text-sm underline-offset-4 hover:underline" href={`/api/documents/${document.id}`}>
                  Open file
                </a>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function labelFor(kind: DocumentKind) {
  return DOCUMENT_KINDS.find((item) => item.value === kind)?.label ?? kind
}

function UploadForm({ patientId, onSaved }: { patientId: string; onSaved: () => Promise<void> }) {
  const [title, setTitle] = useState("")
  const [kind, setKind] = useState<DocumentKind>("prescription")
  const [file, setFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)

  async function save() {
    if (!file) {
      toast.error("Choose a file first")
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Files need to be 2 MB or smaller")
      return
    }
    const body = new FormData()
    body.set("title", title)
    body.set("kind", kind)
    body.set("file", file)
    setSaving(true)
    try {
      await request<{ patient: Patient }>(`/api/patients/${patientId}/documents`, {
        method: "POST",
        body,
      })
      setTitle("")
      setFile(null)
      toast.success("Document filed")
      await onSaved()
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "The document could not be filed")
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      className="grid gap-3 rounded-2xl bg-card p-4 ring-1 ring-foreground/10"
      onSubmit={(event) => {
        event.preventDefault()
        void save()
      }}
    >
      <Field label="Title">
        <Input className="h-10" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="October HbA1c slip" required />
      </Field>
      <Field label="Type">
        <Choice value={kind} onChange={setKind} options={DOCUMENT_KINDS} />
      </Field>
      <Field label="File" hint="JPEG, PNG, WebP, or PDF.">
        <Input
          className="h-10"
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          required
        />
      </Field>
      <Button type="submit" className="h-10" disabled={saving}>
        {saving ? "Filing…" : "File document"}
      </Button>
    </form>
  )
}
