import { NextResponse } from "next/server"

import { jsonError } from "@/lib/api"
import { listPatients } from "@/lib/store"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const patients = await listPatients()
    return NextResponse.json({ patients })
  } catch (error) {
    return jsonError(error)
  }
}
