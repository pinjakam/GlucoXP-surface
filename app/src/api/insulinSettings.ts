import { apiRequest, bearer } from "./http"

const GLUCOSE_BASE = "/api/glucose"

export type InsulinSettings = {
  userId: string
  icrGramsPerUnit: number | null
  isfMmolPerUnit: number | null
  targetGlucoseMmol: number | null
  updatedAt: string
}

export function getInsulinSettings(token: string): Promise<{ settings: InsulinSettings | null }> {
  return apiRequest<{ settings: InsulinSettings | null }>(GLUCOSE_BASE, "/insulin-settings", {
    headers: bearer(token),
  })
}

export function saveInsulinSettings(
  token: string,
  input: {
    icrGramsPerUnit: number | null
    isfMmolPerUnit: number | null
    targetGlucoseMmol: number | null
  },
): Promise<{ settings: InsulinSettings }> {
  return apiRequest<{ settings: InsulinSettings }>(GLUCOSE_BASE, "/insulin-settings", {
    method: "PUT",
    headers: bearer(token),
    body: JSON.stringify(input),
  })
}

export function deleteInsulinSettings(token: string): Promise<void> {
  return apiRequest<void>(GLUCOSE_BASE, "/insulin-settings", {
    method: "DELETE",
    headers: bearer(token),
  })
}
