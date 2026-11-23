const AUTH_BASE = "/api/auth"

export type AuthUser = {
  id: string
  email: string
  displayName: string
  createdAt?: string
}

export type AuthResult = {
  accessToken: string
  expiresIn: string
  user: AuthUser
}

type ErrorBody = {
  error?: {
    message?: string
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${AUTH_BASE}${path}`, {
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
    throw new Error(message ?? "Request failed.")
  }

  return body as T
}

export function registerAccount(input: {
  email: string
  password: string
  displayName: string
}): Promise<AuthResult> {
  return request<AuthResult>("/register", {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export function loginAccount(input: { email: string; password: string }): Promise<AuthResult> {
  return request<AuthResult>("/login", {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export function fetchCurrentUser(token: string): Promise<{ user: AuthUser }> {
  return request<{ user: AuthUser }>("/me", {
    headers: { Authorization: `Bearer ${token}` },
  })
}
