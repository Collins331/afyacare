import { NextResponse } from "next/server"

import { jsonError } from "@/lib/api"
import { createShare } from "@/lib/store"
import type { ShareScope } from "@/lib/types"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const share = await createShare({
      patientId: String(body.patientId ?? ""),
      scope: body.scope as ShareScope,
      hours: Number(body.hours),
    })
    return NextResponse.json({ share })
  } catch (error) {
    return jsonError(error)
  }
}
