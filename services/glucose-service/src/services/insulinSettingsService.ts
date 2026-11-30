import { prisma } from "../db";
import { HttpError } from "../lib/httpError";

export type PublicInsulinSettings = {
  userId: string;
  icrGramsPerUnit: number | null;
  isfMmolPerUnit: number | null;
  targetGlucoseMmol: number | null;
  updatedAt: string;
};

function toNumber(value: { toNumber(): number } | number | null): number | null {
  if (value == null) return null;
  return typeof value === "number" ? value : value.toNumber();
}

function toPublic(row: {
  userId: string;
  icrGramsPerUnit: { toNumber(): number } | number | null;
  isfMmolPerUnit: { toNumber(): number } | number | null;
  targetGlucoseMmol: { toNumber(): number } | number | null;
  updatedAt: Date;
}): PublicInsulinSettings {
  return {
    userId: row.userId,
    icrGramsPerUnit: toNumber(row.icrGramsPerUnit),
    isfMmolPerUnit: toNumber(row.isfMmolPerUnit),
    targetGlucoseMmol: toNumber(row.targetGlucoseMmol),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function getInsulinSettings(userId: string): Promise<PublicInsulinSettings | null> {
  const row = await prisma.insulinSettings.findUnique({ where: { userId } });
  return row ? toPublic(row) : null;
}

export async function saveInsulinSettings(
  userId: string,
  input: {
    icrGramsPerUnit?: number | null;
    isfMmolPerUnit?: number | null;
    targetGlucoseMmol?: number | null;
  },
): Promise<PublicInsulinSettings> {
  const data = {
    icrGramsPerUnit: input.icrGramsPerUnit === undefined ? undefined : input.icrGramsPerUnit,
    isfMmolPerUnit: input.isfMmolPerUnit === undefined ? undefined : input.isfMmolPerUnit,
    targetGlucoseMmol: input.targetGlucoseMmol === undefined ? undefined : input.targetGlucoseMmol,
  };
  const row = await prisma.insulinSettings.upsert({
    where: { userId },
    create: {
      userId,
      icrGramsPerUnit: data.icrGramsPerUnit ?? null,
      isfMmolPerUnit: data.isfMmolPerUnit ?? null,
      targetGlucoseMmol: data.targetGlucoseMmol ?? null,
    },
    update: data,
  });
  return toPublic(row);
}

export async function deleteInsulinSettings(userId: string): Promise<void> {
  const result = await prisma.insulinSettings.deleteMany({ where: { userId } });
  if (result.count === 0) {
    throw new HttpError(404, "not_found", "Insulin settings not found.");
  }
}
