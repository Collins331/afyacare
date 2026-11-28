import { NextResponse } from "next/server"

import { jsonError } from "@/lib/api"
import { presentPatient } from "@/lib/share"
import { readShare } from "@/lib/store"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET(_request: Request, context: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await context.params
    const { share, patient } = await readShare(code)
    return NextResponse.json({
      share,
      patient: presentPatient(patient, share.scope),
    })
  } catch (error) {
    return jsonError(error)
  }
}
