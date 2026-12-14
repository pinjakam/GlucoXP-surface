import { apiRequest, bearer } from "./http"
import {
  isPreviewToken,
  previewCreateCarbEntry,
  previewDeleteCarbEntry,
  previewListCarbEntries,
  previewUpdateCarbEntry,
} from "./preview"

const GLUCOSE_BASE = "/api/glucose"

export const MEAL_TYPES = ["breakfast", "lunch", "dinner", "snack", "other"] as const
export type MealType = (typeof MEAL_TYPES)[number]

export type CarbEntry = {
  id: string
  userId: string
  carbsGrams: number
  mealType: string
  description: string | null
  eatenAt: string
  createdAt: string
  updatedAt: string
}

export function listCarbEntries(token: string): Promise<{ entries: CarbEntry[] }> {
  if (isPreviewToken(token)) return previewListCarbEntries()
  return apiRequest<{ entries: CarbEntry[] }>(GLUCOSE_BASE, "/carbs?limit=200", {
    headers: bearer(token),
  })
}

export function createCarbEntry(
  token: string,
  input: {
    carbsGrams: number
    mealType: MealType
    eatenAt: string
    description?: string
  },
): Promise<{ entry: CarbEntry }> {
  if (isPreviewToken(token)) return previewCreateCarbEntry(input)
  return apiRequest<{ entry: CarbEntry }>(GLUCOSE_BASE, "/carbs", {
    method: "POST",
    headers: bearer(token),
    body: JSON.stringify(input),
  })
}

export function updateCarbEntry(
  token: string,
  id: string,
  input: {
    carbsGrams: number
    mealType: MealType
    eatenAt: string
    description?: string
  },
): Promise<{ entry: CarbEntry }> {
  if (isPreviewToken(token)) return previewUpdateCarbEntry(id, input)
  return apiRequest<{ entry: CarbEntry }>(GLUCOSE_BASE, `/carbs/${id}`, {
    method: "PUT",
    headers: bearer(token),
    body: JSON.stringify(input),
  })
}

export function deleteCarbEntry(token: string, id: string): Promise<void> {
  if (isPreviewToken(token)) return previewDeleteCarbEntry(id)
  return apiRequest<void>(GLUCOSE_BASE, `/carbs/${id}`, {
    method: "DELETE",
    headers: bearer(token),
  })
}
