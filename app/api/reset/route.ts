import { NextResponse } from "next/server"

import { jsonError } from "@/lib/api"
import { editsAreEphemeral, resetRecords } from "@/lib/store"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST() {
  try {
    const patients = await resetRecords()
    return NextResponse.json({ patients, ephemeral: editsAreEphemeral() })
  } catch (error) {
    return jsonError(error)
  }
}
