import { NextResponse } from "next/server"

import { readDocument } from "@/lib/store"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const found = await readDocument(id)
  if (!found) {
    return NextResponse.json({ error: "That document is not in the file" }, { status: 404 })
  }
  return new NextResponse(new Uint8Array(found.bytes), {
    headers: {
      "Content-Type": found.document.mime,
      "Content-Disposition": `inline; filename="${found.document.filename.replace(/"/g, "")}"`,
      "Cache-Control": "private, max-age=3600",
    },
  })
}
