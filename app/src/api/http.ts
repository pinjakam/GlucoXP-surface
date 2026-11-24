type ErrorBody = {
  error?: {
    message?: string
  }
}

export async function apiRequest<T>(base: string, path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${base}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  })

  let body: unknown = null
  const text = await response.text()
  if (text) {
    try {
      body = JSON.parse(text)
    } catch {
      body = null
    }
  }

  if (!response.ok) {
    const message =
      body && typeof body === "object" && "error" in body
        ? (body as ErrorBody).error?.message
        : undefined
    const error = new Error(message ?? "Request failed.")
    error.name = String(response.status)
    throw error
  }

  return body as T
}

export function bearer(token: string) {
  return { Authorization: `Bearer ${token}` }
}
