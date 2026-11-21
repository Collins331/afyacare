export class HttpError extends Error {
  status: number
  warnings?: string[]

  constructor(status: number, message: string, warnings?: string[]) {
    super(message)
    this.status = status
    this.warnings = warnings
  }
}

export function requireText(value: unknown, label: string, max = 180) {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new HttpError(400, `${label} is required`)
  }
  const text = value.trim()
  if (text.length > max) throw new HttpError(400, `${label} is too long`)
  return text
}

export function optionalText(value: unknown, label: string, max = 800) {
  if (value == null || value === "") return ""
  return requireText(value, label, max)
}
