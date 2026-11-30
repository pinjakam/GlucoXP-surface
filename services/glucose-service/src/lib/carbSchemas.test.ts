import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createCarbSchema, insulinSettingsSchema, ownRecordWhere, updateCarbSchema } from "./carbSchemas";

describe("createCarbSchema", () => {
  it("accepts decimal carbohydrate amounts", () => {
    const parsed = createCarbSchema.parse({
      carbsGrams: 12.5,
      mealType: "lunch",
      eatenAt: "2026-11-30T12:00:00.000Z",
    });
    assert.equal(parsed.carbsGrams, 12.5);
  });

  it("rejects zero, negative, and non-finite carbs", () => {
    assert.throws(() =>
      createCarbSchema.parse({
        carbsGrams: 0,
        mealType: "snack",
        eatenAt: "2026-11-30T12:00:00.000Z",
      }),
    );
    assert.throws(() =>
      createCarbSchema.parse({
        carbsGrams: -4,
        mealType: "snack",
        eatenAt: "2026-11-30T12:00:00.000Z",
      }),
    );
    assert.throws(() =>
      createCarbSchema.parse({
        carbsGrams: Number.NaN,
        mealType: "snack",
        eatenAt: "2026-11-30T12:00:00.000Z",
      }),
    );
  });
});

describe("insulinSettingsSchema", () => {
  it("allows saving any subset of settings, including clearing with null", () => {
    const parsed = insulinSettingsSchema.parse({
      icrGramsPerUnit: 10,
      isfMmolPerUnit: null,
      targetGlucoseMmol: 5.5,
    });
    assert.equal(parsed.icrGramsPerUnit, 10);
    assert.equal(parsed.isfMmolPerUnit, null);
  });

  it("rejects zero or negative ICR and ISF", () => {
    assert.throws(() => insulinSettingsSchema.parse({ icrGramsPerUnit: 0 }));
    assert.throws(() => insulinSettingsSchema.parse({ isfMmolPerUnit: -1 }));
    assert.throws(() => insulinSettingsSchema.parse({ targetGlucoseMmol: 0 }));
  });

  it("does not invent missing medical parameters", () => {
    const parsed = insulinSettingsSchema.parse({});
    assert.equal(parsed.icrGramsPerUnit, undefined);
    assert.equal(parsed.isfMmolPerUnit, undefined);
    assert.equal(parsed.targetGlucoseMmol, undefined);
  });
});

describe("updateCarbSchema", () => {
  it("requires at least one field", () => {
    assert.throws(() => updateCarbSchema.parse({}));
  });
});

describe("ownRecordWhere", () => {
  it("always scopes mutations to both id and userId", () => {
    assert.deepEqual(ownRecordWhere("user-a", "entry-1"), { id: "entry-1", userId: "user-a" });
  });
});
