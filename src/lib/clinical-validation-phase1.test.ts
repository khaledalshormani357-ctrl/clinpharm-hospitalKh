import { describe, expect, it } from "vitest";
import {
  calculateCrCl,
  calculateVancomycinDosing,
  calculateChildPugh,
  calculateIBW,
  calculateDosingWeight,
} from "./clinical-engine";

/**
 * Phase 1 (C1) — validated calculators.
 *
 * The audit's toxic inputs must never again produce a plausible-looking
 * number or dose: invalid input is rejected (null) instead of a value.
 * Valid inputs must still compute exactly as before.
 */
describe("Phase 1 (C1) — calculator input validation", () => {
  it("rejects age 150 for CrCl (never −4.5)", () => {
    expect(calculateCrCl(150, 78, 172, "male", 1.0)).toBeNull();
  });

  it("rejects negative age for CrCl (never 65.5)", () => {
    expect(calculateCrCl(-5, 78, 172, "male", 1.0)).toBeNull();
  });

  it("rejects SCr 0 for CrCl (never crcl 0)", () => {
    expect(calculateCrCl(68, 78, 172, "male", 0)).toBeNull();
  });

  it("rejects negative weight for CrCl (never −20.8)", () => {
    expect(calculateCrCl(68, -50, 172, "male", 1.0)).toBeNull();
  });

  it("rejects pediatric age, excessive weight, and excessive SCr for CrCl", () => {
    expect(calculateCrCl(12, 40, 150, "male", 0.8)).toBeNull();
    expect(calculateCrCl(68, 450, 172, "male", 1.0)).toBeNull();
    expect(calculateCrCl(68, 78, 172, "male", 40)).toBeNull();
    expect(calculateCrCl(68, 78, 172, "male", Number.NaN)).toBeNull();
  });

  it("rejects SCr 0 for vancomycin dosing (never '500 mg IV every 48 hours' with AUC 1041)", () => {
    const result = calculateVancomycinDosing(68, 78, 172, "male", 0, 450);
    expect(result).toBeNull();
  });

  it("rejects implausible age/weight for vancomycin dosing", () => {
    expect(calculateVancomycinDosing(150, 78, 172, "male", 1.0, 450)).toBeNull();
    expect(calculateVancomycinDosing(68, -50, 172, "male", 1.0, 450)).toBeNull();
  });

  it("rejects a non-positive target AUC for vancomycin dosing", () => {
    expect(calculateVancomycinDosing(68, 78, 172, "male", 2.4, 0)).toBeNull();
    expect(calculateVancomycinDosing(68, 78, 172, "male", 2.4, -100)).toBeNull();
  });

  it("rejects Child-Pugh (−1,−1,−1) (never Class B score 7)", () => {
    expect(calculateChildPugh(-1, -1, -1, "none", "none")).toBeNull();
  });

  it("rejects any single negative Child-Pugh lab value", () => {
    expect(calculateChildPugh(-0.5, 2.9, 1.6, "mild", "grade_1_2")).toBeNull();
    expect(calculateChildPugh(2.8, -1, 1.6, "mild", "grade_1_2")).toBeNull();
    expect(calculateChildPugh(2.8, 2.9, 0, "mild", "grade_1_2")).toBeNull();
  });

  it("rejects negative height in IBW and propagates the rejection through dosing weight", () => {
    expect(calculateIBW(-170, "male")).toBeNull();
    expect(calculateIBW(0, "female")).toBeNull();
    expect(calculateDosingWeight(-50, 172, "male")).toBeNull();
    expect(calculateDosingWeight(78, -172, "male")).toBeNull();
    expect(calculateCrCl(68, 78, -172, "male", 1.0)).toBeNull();
  });

  it("still computes CrCl for valid adult inputs", () => {
    const result = calculateCrCl(68, 78, 172, "male", 2.4);
    expect(result).not.toBeNull();
    expect(result!.crcl).toBeGreaterThan(0);
    expect(result!.ibw).toBeGreaterThan(0);
    expect(result!.dosingWeightUsed).toBeGreaterThan(0);
  });

  it("still computes a vancomycin regimen for valid inputs", () => {
    const result = calculateVancomycinDosing(68, 78, 172, "male", 2.4, 450);
    expect(result).not.toBeNull();
    expect(result!.recommendedRegimen).toMatch(/mg IV every \d+ hours/);
    expect(result!.estimatedAUC).toBeGreaterThan(0);
  });

  it("still computes Child-Pugh for valid inputs (score 9, Class B)", () => {
    const result = calculateChildPugh(2.8, 2.9, 1.6, "mild", "grade_1_2");
    expect(result).not.toBeNull();
    expect(result!.score).toBe(9);
    expect(result!.classGrade).toBe("B");
  });

  it("still computes IBW for valid height (Devine)", () => {
    const ibwMale = calculateIBW(172, "male");
    expect(ibwMale).not.toBeNull();
    expect(ibwMale!).toBeGreaterThan(65);
    expect(ibwMale!).toBeLessThan(70);
  });
});
