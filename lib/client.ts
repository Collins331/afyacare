export class ApiError extends Error {
  status: number
  warnings?: string[]

  constructor(status: number, message: string, warnings?: string[]) {
    super(message)
    this.status = status
    this.warnings = warnings
  }
}

export async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init)
  const data = (await response.json().catch(() => ({}))) as {
    error?: string
    warnings?: string[]
  }
  if (!response.ok) {
    throw new ApiError(response.status, data.error || "Something went wrong", data.warnings)
  }
  return data as T
}
