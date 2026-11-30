import { z } from "zod";

export const MEAL_TYPES = ["breakfast", "lunch", "dinner", "snack", "other"] as const;
export type MealType = (typeof MEAL_TYPES)[number];

const finitePositive = (message: string) => z.number({ message }).finite().positive(message);

const optionalPositive = (message: string) =>
  z.number({ message }).finite().positive(message).nullable().optional();

export const createCarbSchema = z.object({
  carbsGrams: finitePositive("Carbohydrate amount must be greater than 0."),
  mealType: z.enum(MEAL_TYPES, { message: "Choose a meal type." }),
  description: z.string().trim().max(280).optional(),
  eatenAt: z.iso.datetime({ message: "eatenAt must be an ISO-8601 timestamp." }),
});

export const updateCarbSchema = createCarbSchema.partial().refine((value) => Object.keys(value).length > 0, {
  message: "Provide at least one field to update.",
});

export const insulinSettingsSchema = z.object({
  icrGramsPerUnit: optionalPositive("Insulin-to-carbohydrate ratio must be greater than 0."),
  isfMmolPerUnit: optionalPositive("Insulin sensitivity factor must be greater than 0."),
  targetGlucoseMmol: optionalPositive("Target blood glucose must be greater than 0."),
});

export const listQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

export function ownRecordWhere(userId: string, id: string) {
  return { id, userId };
}
