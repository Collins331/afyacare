import { NextResponse } from "next/server"

import { jsonError } from "@/lib/api"
import { editsAreEphemeral, listPatients } from "@/lib/store"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const patients = await listPatients()
    return NextResponse.json({ patients, ephemeral: editsAreEphemeral() })
  } catch (error) {
    return jsonError(error)
  }
}
