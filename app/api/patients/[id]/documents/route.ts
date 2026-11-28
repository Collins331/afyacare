import { NextResponse } from "next/server"

import { jsonError } from "@/lib/api"
import { HttpError } from "@/lib/http"
import { addDocument } from "@/lib/store"
import type { DocumentKind } from "@/lib/types"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params
    const form = await request.formData().catch(() => null)
    if (!form) {
      return NextResponse.json({ error: "The document could not be read" }, { status: 400 })
    }
    const file = form.get("file")
    if (!(file instanceof File)) throw new HttpError(400, "Choose a file to upload")
    const bytes = Buffer.from(await file.arrayBuffer())
    const patient = await addDocument(id, {
      title: String(form.get("title") ?? ""),
      kind: String(form.get("kind") ?? "other") as DocumentKind,
      filename: file.name,
      mime: file.type,
      bytes,
    })
    return NextResponse.json({ patient })
  } catch (error) {
    return jsonError(error)
  }
}
