/**
 * Educational insulin estimate
 * --------------------------------
 * Teaching model commonly shown in diabetes education (not a clinical bolus calculator):
 *
 *   carbohydrate coverage (U) = carbohydrates (g) / ICR (g per unit)
 *   glucose correction (U)    = (current glucose − target) / ISF
 *
 * Units used throughout: grams, mmol/L, and a dimensionless “educational units” quantity.
 *
 * Assumptions
 * - ICR, ISF, and target come only from the user. Missing values are never inferred,
 *   defaulted, or copied from population averages.
 * - The two components are independent. They must not be added into an injection amount.
 * - Glucose is mmol/L. Callers must convert mg/dL before invoking this function.
 * - Active insulin (IOB), exercise, illness, absorption, meal composition, and glucose
 *   trends are intentionally ignored.
 *
 * Limitations
 * - Not a medical device and not a recommended dose.
 * - Low glucose (< 3.9 mmol/L) suppresses the correction component.
 * - Stale glucose (older than 30 minutes) is still computed if provided, but flagged.
 * - A negative correction only means current glucose is below target; it is not advice
 *   to withhold or reduce insulin.
 *
 * Keep this file in sync with services/glucose-service/src/lib/insulinEstimate.ts
 */

export const HYPO_GLUCOSE_MMOL = 3.9
export const STALE_GLUCOSE_MS = 30 * 60 * 1000
export const MGDL_PER_MMOL = 18.0182

export type InsulinEstimateInput = {
  carbsGrams: number | null
  glucoseMmol: number | null
  icrGramsPerUnit: number | null
  isfMmolPerUnit: number | null
  targetGlucoseMmol: number | null
  glucoseMeasuredAt?: string | null
  now?: Date
}

export type EstimateComponent = {
  available: boolean
  educationalUnits: number | null
  formula: string | null
  explanation: string
  blockers: string[]
}

export type InsulinEstimate = {
  educational: true
  carbsGrams: number | null
  glucoseMmol: number | null
  parameters: {
    icrGramsPerUnit: number | null
    isfMmolPerUnit: number | null
    targetGlucoseMmol: number | null
  }
  carbohydrateCoverage: EstimateComponent
  glucoseCorrection: EstimateComponent
  limitations: string[]
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value)
}

function isPositive(value: unknown): value is number {
  return isFiniteNumber(value) && value > 0
}

function roundUnits(value: number): number {
  return Math.round(value * 100) / 100
}

export function glucoseToMmol(value: number, unit: string): number {
  if (!isFiniteNumber(value) || value <= 0) {
    throw new Error("Glucose value must be a finite number greater than 0.")
  }
  if (unit === "mg_dl") {
    return roundUnits(value / MGDL_PER_MMOL)
  }
  return value
}

export function estimateInsulin(input: InsulinEstimateInput): InsulinEstimate {
  const carbs = isPositive(input.carbsGrams) ? input.carbsGrams : isFiniteNumber(input.carbsGrams) ? input.carbsGrams : null
  const glucose = isFiniteNumber(input.glucoseMmol) ? input.glucoseMmol : null
  const icr = isPositive(input.icrGramsPerUnit) ? input.icrGramsPerUnit : null
  const isf = isPositive(input.isfMmolPerUnit) ? input.isfMmolPerUnit : null
  const target = isPositive(input.targetGlucoseMmol) ? input.targetGlucoseMmol : null
  const now = input.now ?? new Date()
  const limitations: string[] = [
    "This is an educational calculation, not a recommended injection dose.",
    "The simplified model does not account for active insulin, exercise, illness, glucose trends, or other factors that affect insulin requirements.",
  ]

  if (input.icrGramsPerUnit != null && !isPositive(input.icrGramsPerUnit)) {
    limitations.push("Insulin-to-carbohydrate ratio must be a finite number greater than 0.")
  }
  if (input.isfMmolPerUnit != null && !isPositive(input.isfMmolPerUnit)) {
    limitations.push("Insulin sensitivity factor must be a finite number greater than 0.")
  }
  if (input.targetGlucoseMmol != null && !isPositive(input.targetGlucoseMmol)) {
    limitations.push("Target blood glucose must be a finite number greater than 0.")
  }
  if (input.carbsGrams != null && (!isFiniteNumber(input.carbsGrams) || input.carbsGrams <= 0)) {
    limitations.push("Carbohydrate amount must be a finite number greater than 0.")
  }
  if (input.glucoseMmol != null && (!isFiniteNumber(input.glucoseMmol) || input.glucoseMmol <= 0)) {
    limitations.push("Blood glucose must be a finite number greater than 0.")
  }

  const measuredAt = input.glucoseMeasuredAt ? new Date(input.glucoseMeasuredAt) : null
  if (measuredAt && !Number.isNaN(measuredAt.getTime()) && now.getTime() - measuredAt.getTime() > STALE_GLUCOSE_MS) {
    limitations.push("The glucose value is more than 30 minutes old, so it may not reflect the current situation.")
  }

  const carbBlockers: string[] = []
  if (carbs == null || carbs <= 0) {
    carbBlockers.push("Enter a carbohydrate amount greater than 0 g.")
  }
  if (icr == null) {
    carbBlockers.push(
      "Carbohydrate coverage needs your insulin-to-carbohydrate ratio (grams covered by one unit). Save it in Edit profile. It is not estimated for you.",
    )
  }

  let carbohydrateCoverage: EstimateComponent
  if (carbBlockers.length === 0 && carbs != null && icr != null) {
    const units = roundUnits(carbs / icr)
    carbohydrateCoverage = {
      available: true,
      educationalUnits: units,
      formula: `${carbs} g ÷ ${icr} g/U = ${units} educational units`,
      explanation: `Using your ICR, ${carbs} g of carbohydrate is covered by ${icr} g per unit, which gives ${units} educational units of carbohydrate coverage.`,
      blockers: [],
    }
  } else {
    carbohydrateCoverage = {
      available: false,
      educationalUnits: null,
      formula: null,
      explanation: "Carbohydrate coverage cannot be completed until the missing inputs are provided by you.",
      blockers: carbBlockers,
    }
  }

  const correctionBlockers: string[] = []
  if (glucose == null || glucose <= 0) {
    correctionBlockers.push("Enter a current blood glucose greater than 0 mmol/L.")
  }
  if (isf == null) {
    correctionBlockers.push(
      "Glucose correction needs your insulin sensitivity factor (mmol/L one unit is expected to lower glucose). It stays optional and is not estimated for you.",
    )
  }
  if (target == null) {
    correctionBlockers.push(
      "Glucose correction needs your target blood glucose in mmol/L. It stays optional and is not estimated for you.",
    )
  }
  if (glucose != null && glucose > 0 && glucose < HYPO_GLUCOSE_MMOL) {
    correctionBlockers.push(
      `Glucose is below ${HYPO_GLUCOSE_MMOL} mmol/L. Correction is omitted because low glucose is not handled by this educational model.`,
    )
  }

  let glucoseCorrection: EstimateComponent
  if (correctionBlockers.length === 0 && glucose != null && isf != null && target != null) {
    const units = roundUnits((glucose - target) / isf)
    const direction =
      units > 0
        ? "above target, so the correction component is positive"
        : units < 0
          ? "below target, so the correction component is negative — this is not advice to withhold insulin"
          : "at target, so the correction component is zero"
    glucoseCorrection = {
      available: true,
      educationalUnits: units,
      formula: `(${glucose} − ${target}) ÷ ${isf} = ${units} educational units`,
      explanation: `Using your ISF and target, ${glucose} mmol/L is ${direction}.`,
      blockers: [],
    }
  } else {
    glucoseCorrection = {
      available: false,
      educationalUnits: null,
      formula: null,
      explanation: "Glucose correction is unavailable until every required parameter is present and valid.",
      blockers: correctionBlockers,
    }
  }

  return {
    educational: true,
    carbsGrams: carbs != null && carbs > 0 ? carbs : null,
    glucoseMmol: glucose != null && glucose > 0 ? glucose : null,
    parameters: {
      icrGramsPerUnit: icr,
      isfMmolPerUnit: isf,
      targetGlucoseMmol: target,
    },
    carbohydrateCoverage,
    glucoseCorrection,
    limitations,
  }
}
