import { apiRequest, bearer } from "./http"
import { isPreviewToken, previewCreateReading, previewDeleteReading, previewListReadings } from "./preview"

const GLUCOSE_BASE = "/api/glucose"

export type GlucoseUnit = "mmol_l" | "mg_dl"

export type GlucoseReading = {
  id: string
  userId: string
  value: number
  unit: string
  measuredAt: string
  note: string | null
  createdAt: string
}

export function createReading(
  token: string,
  input: {
    value: number
    unit: GlucoseUnit
    measuredAt: string
    note?: string
  },
): Promise<{ reading: GlucoseReading }> {
  if (isPreviewToken(token)) return previewCreateReading(input)
  return apiRequest<{ reading: GlucoseReading }>(GLUCOSE_BASE, "/readings", {
    method: "POST",
    headers: bearer(token),
    body: JSON.stringify(input),
  })
}

export function listReadings(token: string): Promise<{ readings: GlucoseReading[] }> {
  if (isPreviewToken(token)) return previewListReadings()
  return apiRequest<{ readings: GlucoseReading[] }>(GLUCOSE_BASE, "/readings?limit=200", {
    headers: bearer(token),
  })
}

export function deleteReading(token: string, id: string): Promise<void> {
  if (isPreviewToken(token)) return previewDeleteReading(id)
  return apiRequest<void>(GLUCOSE_BASE, `/readings/${id}`, {
    method: "DELETE",
    headers: bearer(token),
  })
}
