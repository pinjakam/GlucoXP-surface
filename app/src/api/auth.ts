import { apiRequest, bearer } from "./http"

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

export function registerAccount(input: {
  email: string
  password: string
  displayName: string
}): Promise<AuthResult> {
  return apiRequest<AuthResult>(AUTH_BASE, "/register", {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export function loginAccount(input: { email: string; password: string }): Promise<AuthResult> {
  return apiRequest<AuthResult>(AUTH_BASE, "/login", {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export function fetchCurrentUser(token: string): Promise<{ user: AuthUser }> {
  return apiRequest<{ user: AuthUser }>(AUTH_BASE, "/me", {
    headers: bearer(token),
  })
}
