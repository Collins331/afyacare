import { NextResponse } from "next/server"

import { jsonError } from "@/lib/api"
import { presentPatient } from "@/lib/share"
import { addSharedEncounter } from "@/lib/store"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(request: Request, context: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await context.params
    const body = await request.json().catch(() => null)
    if (!body) {
      return NextResponse.json({ error: "The visit could not be read" }, { status: 400 })
    }
    const result = await addSharedEncounter(code, body)
    return NextResponse.json({
      share: result.share,
      patient: presentPatient(result.patient, result.share.scope),
      warnings: result.warnings,
    })
  } catch (error) {
    return jsonError(error)
  }
}
