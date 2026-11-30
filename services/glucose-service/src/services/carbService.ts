import { prisma } from "../db";
import { HttpError } from "../lib/httpError";
import { ownRecordWhere, type MealType } from "../lib/carbSchemas";

export type PublicCarbEntry = {
  id: string;
  userId: string;
  carbsGrams: number;
  mealType: string;
  description: string | null;
  eatenAt: string;
  createdAt: string;
  updatedAt: string;
};

function toPublic(row: {
  id: string;
  userId: string;
  carbsGrams: { toNumber(): number } | number;
  mealType: string;
  description: string | null;
  eatenAt: Date;
  createdAt: Date;
  updatedAt: Date;
}): PublicCarbEntry {
  const carbsGrams = typeof row.carbsGrams === "number" ? row.carbsGrams : row.carbsGrams.toNumber();
  return {
    id: row.id,
    userId: row.userId,
    carbsGrams,
    mealType: row.mealType,
    description: row.description,
    eatenAt: row.eatenAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function createCarbEntry(input: {
  userId: string;
  carbsGrams: number;
  mealType: MealType;
  description?: string;
  eatenAt: Date;
}): Promise<PublicCarbEntry> {
  const row = await prisma.carbEntry.create({
    data: {
      userId: input.userId,
      carbsGrams: input.carbsGrams,
      mealType: input.mealType,
      description: input.description?.trim() ? input.description.trim() : null,
      eatenAt: input.eatenAt,
    },
  });
  return toPublic(row);
}

export async function listCarbEntries(input: {
  userId: string;
  limit: number;
  offset: number;
}): Promise<{ entries: PublicCarbEntry[] }> {
  const rows = await prisma.carbEntry.findMany({
    where: { userId: input.userId },
    orderBy: { eatenAt: "desc" },
    take: input.limit,
    skip: input.offset,
  });
  return { entries: rows.map(toPublic) };
}

export async function updateCarbEntry(
  userId: string,
  id: string,
  input: {
    carbsGrams?: number;
    mealType?: MealType;
    description?: string | null;
    eatenAt?: Date;
  },
): Promise<PublicCarbEntry> {
  const existing = await prisma.carbEntry.findFirst({ where: ownRecordWhere(userId, id) });
  if (!existing) {
    throw new HttpError(404, "not_found", "Carb entry not found.");
  }
  const row = await prisma.carbEntry.update({
    where: { id },
    data: {
      ...(input.carbsGrams !== undefined ? { carbsGrams: input.carbsGrams } : {}),
      ...(input.mealType !== undefined ? { mealType: input.mealType } : {}),
      ...(input.description !== undefined
        ? { description: input.description && input.description.trim() ? input.description.trim() : null }
        : {}),
      ...(input.eatenAt !== undefined ? { eatenAt: input.eatenAt } : {}),
    },
  });
  return toPublic(row);
}

export async function deleteCarbEntry(userId: string, id: string): Promise<void> {
  const result = await prisma.carbEntry.deleteMany({
    where: ownRecordWhere(userId, id),
  });
  if (result.count === 0) {
    throw new HttpError(404, "not_found", "Carb entry not found.");
  }
}
