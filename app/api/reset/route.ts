import { NextResponse } from "next/server"

import { jsonError } from "@/lib/api"
import { resetRecords } from "@/lib/store"

export const dynamic = "force-dynamic"

export async function POST() {
  try {
    const patients = await resetRecords()
    return NextResponse.json({ patients })
  } catch (error) {
    return jsonError(error)
  }
}
