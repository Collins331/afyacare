"use client"

import { useState } from "react"
import { toast } from "sonner"

import { Choice } from "@/components/choice"
import { Field } from "@/components/field"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { ApiError, request } from "@/lib/client"
import { formatCode } from "@/lib/share"
import type { Patient, Share, ShareScope } from "@/lib/types"
import { SHARE_WINDOWS } from "@/lib/types"

export function ShareDialog({
  patient,
  trigger,
  initialScope = "visit",
}: {
  patient: Patient
  trigger: React.ReactElement
  initialScope?: ShareScope
}) {
  const [open, setOpen] = useState(false)
  const [scope, setScope] = useState<ShareScope>(initialScope)
  const [hours, setHours] = useState<string>("24")
  const [share, setShare] = useState<Share | null>(null)
  const [saving, setSaving] = useState(false)

  function reset(nextOpen: boolean) {
    setOpen(nextOpen)
    if (!nextOpen) {
      setShare(null)
      setScope(initialScope)
      setHours("24")
    }
  }

  async function createShare() {
    setSaving(true)
    try {
      const data = await request<{ share: Share }>("/api/shares", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patientId: patient.id, scope, hours: Number(hours) }),
      })
      setShare(data.share)
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "The share could not be created")
    } finally {
      setSaving(false)
    }
  }

  const link =
    share && typeof window !== "undefined"
      ? `${window.location.origin}/clinic/${formatCode(share.code)}`
      : ""

  return (
    <Dialog open={open} onOpenChange={reset}>
      <DialogTrigger render={trigger} />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Share {patient.name.split(" ")[0]}&apos;s file</DialogTitle>
          <DialogDescription>
            The code is the only lock. Anyone with the link can open it until it expires.
          </DialogDescription>
        </DialogHeader>
        {share ? (
          <div className="grid gap-3">
            <p className="font-heading text-4xl tracking-wide">{formatCode(share.code)}</p>
            <p className="text-sm text-muted-foreground">
              {share.scope === "emergency" ? "Emergency card" : "Full visit record"} · open until{" "}
              {new Intl.DateTimeFormat("en-KE", {
                timeZone: "Africa/Nairobi",
                day: "numeric",
                month: "short",
                hour: "numeric",
                minute: "2-digit",
              }).format(new Date(share.expiresAt))}{" "}
              EAT
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                className="h-10"
                onClick={() => {
                  navigator.clipboard.writeText(link).then(
                    () => toast.success("Link copied"),
                    () => toast.error("Copy the link from the address bar instead")
                  )
                }}
              >
                Copy link
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-10"
                onClick={() => {
                  navigator.clipboard.writeText(formatCode(share.code)).then(
                    () => toast.success("Code copied"),
                    () => toast.error("The code is on screen if copy is blocked")
                  )
                }}
              >
                Copy code
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid gap-3">
            <Field label="What to share">
              <Choice
                value={scope}
                onChange={setScope}
                options={[
                  { value: "visit", label: "Full visit record" },
                  { value: "emergency", label: "Emergency card" },
                ]}
              />
            </Field>
            <Field
              label="How long it stays open"
              hint={
                scope === "emergency"
                  ? "Hides visit notes and documents. Allergies, medicines, and readings stay visible."
                  : "Includes notes, readings, and documents. The clinician can add a visit."
              }
            >
              <Choice
                value={hours}
                onChange={setHours}
                options={SHARE_WINDOWS.map((window) => ({
                  value: String(window.hours),
                  label: window.label,
                }))}
              />
            </Field>
          </div>
        )}
        <DialogFooter>
          {share ? (
            <Button type="button" variant="outline" className="h-10" onClick={() => reset(false)}>
              Done
            </Button>
          ) : (
            <Button type="button" className="h-10" disabled={saving} onClick={createShare}>
              {saving ? "Creating…" : "Create share"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
