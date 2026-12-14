import type { CarbEntry, MealType } from "./carbs"
import type { GlucoseReading, GlucoseUnit } from "./glucose"
import type { InsulinSettings } from "./insulinSettings"
import type { GlucoseStreak, GlucoseSummary } from "./stats"

/** Not a JWT. API helpers treat this token as an in-memory visit and never call the network. */
export const PREVIEW_TOKEN = "local-preview"

const PREVIEW_USER_ID = "local-preview"
const MEAL_TYPES = ["breakfast", "lunch", "dinner", "snack", "other"] as const

type Store = {
  readings: GlucoseReading[]
  entries: CarbEntry[]
  settings: InsulinSettings | null
}

const store: Store = {
  readings: [],
  entries: [],
  settings: null,
}

export function isPreviewToken(token: string) {
  return token === PREVIEW_TOKEN
}

export function resetPreviewStore() {
  store.readings = []
  store.entries = []
  store.settings = null
}

function reject(status: number, message: string): Promise<never> {
  const error = new Error(message)
  error.name = String(status)
  return Promise.reject(error)
}

function newId() {
  return crypto.randomUUID()
}

export function previewCreateReading(input: {
  value: number
  unit: GlucoseUnit
  measuredAt: string
  note?: string
}): Promise<{ reading: GlucoseReading }> {
  if (!Number.isFinite(input.value) || input.value <= 0) {
    return reject(400, "Glucose value must be greater than 0.")
  }
  if (input.unit !== "mmol_l" && input.unit !== "mg_dl") {
    return reject(400, "Unit must be mmol_l or mg_dl.")
  }
  const measured = new Date(input.measuredAt)
  if (Number.isNaN(measured.getTime())) {
    return reject(400, "measuredAt must be an ISO-8601 timestamp.")
  }
  const now = new Date().toISOString()
  const reading: GlucoseReading = {
    id: newId(),
    userId: PREVIEW_USER_ID,
    value: input.value,
    unit: input.unit,
    measuredAt: measured.toISOString(),
    note: input.note?.trim() ? input.note.trim().slice(0, 280) : null,
    createdAt: now,
  }
  store.readings.push(reading)
  return Promise.resolve({ reading: { ...reading } })
}

export function previewListReadings(): Promise<{ readings: GlucoseReading[] }> {
  const readings = [...store.readings]
    .sort((a, b) => b.measuredAt.localeCompare(a.measuredAt))
    .slice(0, 200)
    .map((reading) => ({ ...reading }))
  return Promise.resolve({ readings })
}

export function previewDeleteReading(id: string): Promise<void> {
  const index = store.readings.findIndex((reading) => reading.id === id)
  if (index < 0) return reject(404, "Reading not found.")
  store.readings.splice(index, 1)
  return Promise.resolve()
}

export function previewListCarbEntries(): Promise<{ entries: CarbEntry[] }> {
  const entries = [...store.entries]
    .sort((a, b) => b.eatenAt.localeCompare(a.eatenAt))
    .slice(0, 200)
    .map((entry) => ({ ...entry }))
  return Promise.resolve({ entries })
}

function isMealType(value: string): value is MealType {
  return (MEAL_TYPES as readonly string[]).includes(value)
}

export function previewCreateCarbEntry(input: {
  carbsGrams: number
  mealType: MealType
  eatenAt: string
  description?: string
}): Promise<{ entry: CarbEntry }> {
  if (!Number.isFinite(input.carbsGrams) || input.carbsGrams <= 0) {
    return reject(400, "Carbohydrate amount must be greater than 0.")
  }
  if (!isMealType(input.mealType)) return reject(400, "Choose a meal type.")
  const eaten = new Date(input.eatenAt)
  if (Number.isNaN(eaten.getTime())) return reject(400, "eatenAt must be an ISO-8601 timestamp.")
  const now = new Date().toISOString()
  const entry: CarbEntry = {
    id: newId(),
    userId: PREVIEW_USER_ID,
    carbsGrams: input.carbsGrams,
    mealType: input.mealType,
    description: input.description?.trim() ? input.description.trim().slice(0, 280) : null,
    eatenAt: eaten.toISOString(),
    createdAt: now,
    updatedAt: now,
  }
  store.entries.push(entry)
  return Promise.resolve({ entry: { ...entry } })
}

export function previewUpdateCarbEntry(
  id: string,
  input: {
    carbsGrams: number
    mealType: MealType
    eatenAt: string
    description?: string
  },
): Promise<{ entry: CarbEntry }> {
  const existing = store.entries.find((entry) => entry.id === id)
  if (!existing) return reject(404, "Carb entry not found.")
  if (!Number.isFinite(input.carbsGrams) || input.carbsGrams <= 0) {
    return reject(400, "Carbohydrate amount must be greater than 0.")
  }
  if (!isMealType(input.mealType)) return reject(400, "Choose a meal type.")
  const eaten = new Date(input.eatenAt)
  if (Number.isNaN(eaten.getTime())) return reject(400, "eatenAt must be an ISO-8601 timestamp.")
  existing.carbsGrams = input.carbsGrams
  existing.mealType = input.mealType
  existing.description = input.description?.trim() ? input.description.trim().slice(0, 280) : null
  existing.eatenAt = eaten.toISOString()
  existing.updatedAt = new Date().toISOString()
  return Promise.resolve({ entry: { ...existing } })
}

export function previewDeleteCarbEntry(id: string): Promise<void> {
  const index = store.entries.findIndex((entry) => entry.id === id)
  if (index < 0) return reject(404, "Carb entry not found.")
  store.entries.splice(index, 1)
  return Promise.resolve()
}

export function previewGetInsulinSettings(): Promise<{ settings: InsulinSettings | null }> {
  return Promise.resolve({ settings: store.settings ? { ...store.settings } : null })
}

export function previewSaveInsulinSettings(input: {
  icrGramsPerUnit: number | null
  isfMmolPerUnit: number | null
  targetGlucoseMmol: number | null
}): Promise<{ settings: InsulinSettings }> {
  for (const [value, message] of [
    [input.icrGramsPerUnit, "Insulin-to-carbohydrate ratio must be greater than 0."],
    [input.isfMmolPerUnit, "Insulin sensitivity factor must be greater than 0."],
    [input.targetGlucoseMmol, "Target blood glucose must be greater than 0."],
  ] as const) {
    if (value != null && (!Number.isFinite(value) || value <= 0)) return reject(400, message)
  }
  const settings: InsulinSettings = {
    userId: PREVIEW_USER_ID,
    icrGramsPerUnit: input.icrGramsPerUnit,
    isfMmolPerUnit: input.isfMmolPerUnit,
    targetGlucoseMmol: input.targetGlucoseMmol,
    updatedAt: new Date().toISOString(),
  }
  store.settings = settings
  return Promise.resolve({ settings: { ...settings } })
}

export function previewDeleteInsulinSettings(): Promise<void> {
  if (!store.settings) return reject(404, "Insulin settings not found.")
  store.settings = null
  return Promise.resolve()
}

function roundOne(value: number) {
  return Math.round(value * 10) / 10
}

export function previewSummary(): Promise<GlucoseSummary> {
  if (store.readings.length === 0) {
    return Promise.resolve({ count: 0, average: 0, min: 0, max: 0 })
  }
  const values = store.readings.map((reading) => reading.value)
  const sum = values.reduce((total, value) => total + value, 0)
  return Promise.resolve({
    count: values.length,
    average: roundOne(sum / values.length),
    min: roundOne(Math.min(...values)),
    max: roundOne(Math.max(...values)),
  })
}

export function previewStreak(): Promise<GlucoseStreak> {
  if (store.readings.length === 0) return Promise.resolve({ streakDays: 0 })
  const days = [...new Set(store.readings.map((reading) => reading.measuredAt.slice(0, 10)))].sort().reverse()
  let count = 1
  for (let i = 1; i < days.length; i += 1) {
    const newer = new Date(`${days[i - 1]}T00:00:00.000Z`).getTime()
    const older = new Date(`${days[i]}T00:00:00.000Z`).getTime()
    if ((newer - older) / 86_400_000 !== 1) break
    count += 1
  }
  return Promise.resolve({ streakDays: count })
}
