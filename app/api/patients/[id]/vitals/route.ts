import { NextResponse } from "next/server"

import { jsonError } from "@/lib/api"
import { addVital } from "@/lib/store"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params
    const body = await request.json()
    const patient = await addVital(id, body)
    return NextResponse.json({ patient })
  } catch (error) {
    return jsonError(error)
  }
}
