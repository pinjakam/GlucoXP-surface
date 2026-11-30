import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { estimateInsulin, glucoseToMmol, HYPO_GLUCOSE_MMOL } from "./insulinEstimate";

const base = {
  carbsGrams: 60,
  glucoseMmol: 10,
  icrGramsPerUnit: 10,
  isfMmolPerUnit: 2,
  targetGlucoseMmol: 6,
};

describe("estimateInsulin", () => {
  it("splits carbohydrate coverage and glucose correction", () => {
    const result = estimateInsulin(base);
    assert.equal(result.educational, true);
    assert.equal(result.carbohydrateCoverage.available, true);
    assert.equal(result.carbohydrateCoverage.educationalUnits, 6);
    assert.equal(result.glucoseCorrection.available, true);
    assert.equal(result.glucoseCorrection.educationalUnits, 2);
    assert.equal("total" in result, false);
    assert.equal("dose" in result, false);
  });

  it("supports decimal inputs", () => {
    const result = estimateInsulin({
      ...base,
      carbsGrams: 37.5,
      icrGramsPerUnit: 12.5,
      glucoseMmol: 8.3,
      isfMmolPerUnit: 1.5,
      targetGlucoseMmol: 5.5,
    });
    assert.equal(result.carbohydrateCoverage.educationalUnits, 3);
    assert.equal(result.glucoseCorrection.educationalUnits, 1.87);
  });

  it("does not invent ICR when it is missing", () => {
    const result = estimateInsulin({ ...base, icrGramsPerUnit: null });
    assert.equal(result.carbohydrateCoverage.available, false);
    assert.equal(result.carbohydrateCoverage.educationalUnits, null);
    assert.match(result.carbohydrateCoverage.blockers.join(" "), /insulin-to-carbohydrate ratio/i);
    assert.equal(result.parameters.icrGramsPerUnit, null);
  });

  it("keeps correction optional when ISF or target is missing", () => {
    const noIsf = estimateInsulin({ ...base, isfMmolPerUnit: null });
    assert.equal(noIsf.glucoseCorrection.available, false);
    assert.equal(noIsf.carbohydrateCoverage.available, true);
    assert.match(noIsf.glucoseCorrection.blockers.join(" "), /sensitivity factor/i);

    const noTarget = estimateInsulin({ ...base, targetGlucoseMmol: null });
    assert.equal(noTarget.glucoseCorrection.available, false);
    assert.match(noTarget.glucoseCorrection.blockers.join(" "), /target blood glucose/i);
  });

  it("rejects zero, negative, and non-finite inputs", () => {
    const zeroIcr = estimateInsulin({ ...base, icrGramsPerUnit: 0 });
    assert.equal(zeroIcr.carbohydrateCoverage.available, false);

    const negativeCarbs = estimateInsulin({ ...base, carbsGrams: -10 });
    assert.equal(negativeCarbs.carbohydrateCoverage.available, false);

    const infiniteGlucose = estimateInsulin({ ...base, glucoseMmol: Number.POSITIVE_INFINITY });
    assert.equal(infiniteGlucose.glucoseCorrection.available, false);

    const nanIsf = estimateInsulin({ ...base, isfMmolPerUnit: Number.NaN });
    assert.equal(nanIsf.glucoseCorrection.available, false);
  });

  it("omits correction for low glucose", () => {
    const result = estimateInsulin({ ...base, glucoseMmol: HYPO_GLUCOSE_MMOL - 0.2 });
    assert.equal(result.glucoseCorrection.available, false);
    assert.match(result.glucoseCorrection.blockers.join(" "), /below/i);
  });

  it("flags stale glucose without inventing a replacement value", () => {
    const result = estimateInsulin({
      ...base,
      glucoseMeasuredAt: "2026-11-30T12:00:00.000Z",
      now: new Date("2026-11-30T13:00:00.000Z"),
    });
    assert.equal(result.glucoseCorrection.available, true);
    assert.equal(result.glucoseMmol, 10);
    assert.ok(result.limitations.some((item) => item.includes("30 minutes")));
  });

  it("explains a negative correction without turning it into treatment advice", () => {
    const result = estimateInsulin({ ...base, glucoseMmol: 4.5, targetGlucoseMmol: 6, isfMmolPerUnit: 2 });
    assert.equal(result.glucoseCorrection.available, true);
    assert.equal(result.glucoseCorrection.educationalUnits, -0.75);
    assert.match(result.glucoseCorrection.explanation, /not advice/i);
  });

  it("does not divide by a zero ISF", () => {
    const result = estimateInsulin({ ...base, isfMmolPerUnit: 0 });
    assert.equal(result.glucoseCorrection.available, false);
    assert.equal(result.glucoseCorrection.educationalUnits, null);
  });
});

describe("glucoseToMmol", () => {
  it("converts mg/dL and rejects invalid values", () => {
    assert.equal(glucoseToMmol(180.182, "mg_dl"), 10);
    assert.equal(glucoseToMmol(6.2, "mmol_l"), 6.2);
    assert.throws(() => glucoseToMmol(0, "mmol_l"));
    assert.throws(() => glucoseToMmol(-1, "mg_dl"));
  });
});
