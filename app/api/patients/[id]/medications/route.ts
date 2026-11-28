import { NextResponse } from "next/server"

import { jsonError } from "@/lib/api"
import { addMedication } from "@/lib/store"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params
    const body = await request.json()
    const result = await addMedication(id, body)
    return NextResponse.json(result)
  } catch (error) {
    return jsonError(error)
  }
}
