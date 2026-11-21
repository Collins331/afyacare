import { NextResponse } from "next/server"

import { HttpError } from "@/lib/http"

export function jsonError(error: unknown) {
  if (error instanceof HttpError) {
    return NextResponse.json(
      { error: error.message, warnings: error.warnings },
      { status: error.status }
    )
  }
  console.error(error)
  return NextResponse.json({ error: "The household file could not be saved" }, { status: 500 })
}
