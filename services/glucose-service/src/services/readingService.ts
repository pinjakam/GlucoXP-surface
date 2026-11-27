import { prisma } from "../db";
import { HttpError } from "../lib/httpError";

const UNITS = ["mmol_l", "mg_dl"] as const;
export type GlucoseUnit = (typeof UNITS)[number];

export type PublicReading = {
  id: string;
  userId: string;
  value: number;
  unit: string;
  measuredAt: string;
  note: string | null;
  createdAt: string;
};

function toPublic(row: {
  id: string;
  userId: string;
  value: { toNumber(): number } | number;
  unit: string;
  measuredAt: Date;
  note: string | null;
  createdAt: Date;
}): PublicReading {
  const value = typeof row.value === "number" ? row.value : row.value.toNumber();
  return {
    id: row.id,
    userId: row.userId,
    value,
    unit: row.unit,
    measuredAt: row.measuredAt.toISOString(),
    note: row.note,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function createReading(input: {
  userId: string;
  value: number;
  unit: GlucoseUnit;
  measuredAt: Date;
  note?: string;
}): Promise<PublicReading> {
  const row = await prisma.glucoseReading.create({
    data: {
      userId: input.userId,
      value: input.value,
      unit: input.unit,
      measuredAt: input.measuredAt,
      note: input.note,
    },
  });
  return toPublic(row);
}

export async function listReadings(input: {
  userId: string;
  from?: Date;
  to?: Date;
  limit: number;
  offset: number;
}): Promise<{ readings: PublicReading[] }> {
  const rows = await prisma.glucoseReading.findMany({
    where: {
      userId: input.userId,
      measuredAt: {
        ...(input.from ? { gte: input.from } : {}),
        ...(input.to ? { lte: input.to } : {}),
      },
    },
    orderBy: { measuredAt: "desc" },
    take: input.limit,
    skip: input.offset,
  });

  return { readings: rows.map(toPublic) };
}

export async function deleteReading(userId: string, id: string): Promise<void> {
  const result = await prisma.glucoseReading.deleteMany({
    where: { id, userId },
  });
  if (result.count === 0) {
    throw new HttpError(404, "not_found", "Reading not found.");
  }
}
