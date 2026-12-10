import { describe, expect, it } from "vitest";
import { calculateCrCl as validatedCrCl } from "./clinical";
import {
  RENAL_NOT_ASSESSED_WARNING,
  analyzePatientSafety,
  calculateCrCl as engineCrCl,
  calculateVancomycinDosing,
} from "./clinical-engine";
import { INITIAL_PATIENTS } from "./mockData";

/**
 * Items 6 + 7 — CrCl alignment and silent renal dosing.
 *
 * Item 7: the engine's CrCl is the validated `clinical.ts` value (actual
 * body weight, integer-rounded). The calculator and the alerts therefore
 * show one identical number, including where the old engine disagreed:
 * rounding (1 decimal vs integer) and dosing weight (IBW/adjusted weight
 * vs actual weight) in obese patients.
 * Item 6: when CrCl is null, renal dosing was never assessed — the report
 * must say so explicitly instead of returning an empty adjustments list
 * that reads as "no adjustment needed".
 */
describe("Item 7 — engine CrCl equals the validated calculator CrCl", () => {
  it("matches on the standard non-obese case (rounding: 32.5 -> 33)", () => {
    expect(validatedCrCl(68, 78, 2.4, "male")).toBe(33);
    expect(engineCrCl(68, 78, 172, "male", 2.4)?.crcl).toBe(33);
    expect(engineCrCl(68, 78, 172, "male", 2.4)?.crcl).toBe(
      validatedCrCl(68, 78, 2.4, "male")
    );
  });

  it("matches on rounding cases for male and female", () => {
    // (140-65)*70/(72*1.2) = 60.76 -> 61 male, 51.65 -> 52 female.
    expect(engineCrCl(65, 70, 170, "male", 1.2)?.crcl).toBe(
      validatedCrCl(65, 70, 1.2, "male")
    );
    expect(engineCrCl(65, 70, 170, "male", 1.2)?.crcl).toBe(61);
    expect(engineCrCl(65, 70, 170, "female", 1.2)?.crcl).toBe(
      validatedCrCl(65, 70, 1.2, "female")
    );
    expect(engineCrCl(65, 70, 170, "female", 1.2)?.crcl).toBe(52);
  });

  it("matches for obese patients where dosing weight differs from actual weight", () => {
    // 60 y, 120 kg, SCr 1.0: actual weight gives 133; the old engine
    // used adjusted weight (~87.6 kg) and returned 97.3.
    expect(validatedCrCl(60, 120, 1.0, "male")).toBe(133);
    const obese = engineCrCl(60, 120, 170, "male", 1.0);
    expect(obese?.crcl).toBe(133);
    // The CrCl value is computed from the actual weight, not the dosing weight.
    expect(obese?.dosingWeightUsed).toBe(120);
    expect(obese?.weightType).toBe("Actual");

    // Obese female: (140-55)*110/(72*1.1)*0.85 = 100.35 -> 100.
    expect(validatedCrCl(55, 110, 1.1, "female")).toBe(100);
    expect(engineCrCl(55, 110, 160, "female", 1.1)?.crcl).toBe(100);
  });

  it("returns null exactly where the validated calculator returns null", () => {
    expect(engineCrCl(12, 40, 150, "male", 0.8)).toBeNull();
    expect(validatedCrCl(12, 40, 0.8, "male")).toBeNull();
    expect(engineCrCl(68, 78, 172, "male", 0)).toBeNull();
    expect(engineCrCl(150, 78, 172, "male", 1.0)).toBeNull();
    expect(engineCrCl(68, 450, 172, "male", 1.0)).toBeNull();
  });

  it("still returns null for an implausible height and IBW for valid input", () => {
    expect(engineCrCl(68, 78, -172, "male", 1.0)).toBeNull();
    const result = engineCrCl(68, 78, 172, "male", 2.4);
    expect(result).not.toBeNull();
    expect(result!.ibw).toBeGreaterThan(0);
    expect(result!.dosingWeightUsed).toBeGreaterThan(0);
  });
});

describe("Item 7 — no band regressions from the alignment", () => {
  it("vancomycin interval follows the validated CrCl bands", () => {
    // CrCl 139 -> q8h; 78 -> q12h; 33 -> q24h; 16 -> q36h; 13 -> q48h.
    expect(
      calculateVancomycinDosing(40, 80, 175, "male", 0.8, 450)?.recommendedRegimen
    ).toMatch(/every 8 hours/);
    expect(
      calculateVancomycinDosing(68, 78, 172, "male", 1.0, 450)?.recommendedRegimen
    ).toMatch(/every 12 hours/);
    const impaired = calculateVancomycinDosing(68, 78, 172, "male", 2.4, 450)!;
    expect(impaired.crcl).toBe(33);
    expect(impaired.recommendedRegimen).toMatch(/every 24 hours/);
    expect(impaired.halfLife).toBeGreaterThan(15);
    expect(
      calculateVancomycinDosing(68, 78, 172, "male", 5.0, 450)?.recommendedRegimen
    ).toMatch(/every 36 hours/);
    expect(
      calculateVancomycinDosing(85, 60, 165, "male", 3.5, 450)?.recommendedRegimen
    ).toMatch(/every 48 hours/);
  });

  it("keeps the 30–50 renal band for the reference ICU patient (CrCl 33)", () => {
    const report = analyzePatientSafety(INITIAL_PATIENTS[0]);
    expect(report.renalAdjustments.length).toBeGreaterThan(0);
    const vanco = report.renalAdjustments.find((r) =>
      r.drug.toLowerCase().includes("vancomycin")
    );
    expect(vanco).toBeDefined();
    expect(vanco!.recommendedAdjustment).toContain("30–50");
    expect(vanco!.recommendedAdjustment).not.toContain("CrCl < 30");
  });

  it("uses the <30 renal band when the validated CrCl drops below 30", () => {
    const severe = {
      ...INITIAL_PATIENTS[0],
      labs: { ...INITIAL_PATIENTS[0].labs, serumCreatinine: 5.0 },
    };
    const report = analyzePatientSafety(severe);
    const vanco = report.renalAdjustments.find((r) =>
      r.drug.toLowerCase().includes("vancomycin")
    );
    expect(vanco).toBeDefined();
    expect(vanco!.recommendedAdjustment).toContain("CrCl < 30");
  });
});

describe("Item 6 — CrCl null must warn that renal doses were not assessed", () => {
  it("flags a pediatric patient (CrCl null) with the bilingual warning", () => {
    const pediatric = { ...INITIAL_PATIENTS[0], age: 12 };
    const report = analyzePatientSafety(pediatric);
    expect(report.renalAdjustments).toHaveLength(0);
    expect(report.renalNotAssessed).toBe(true);
    expect(report.warnings).toContain(RENAL_NOT_ASSESSED_WARNING);
    const joined = report.warnings.join(" ");
    expect(joined.toLowerCase()).toContain("renal doses not assessed");
    expect(joined).toContain("لم تُقيَّم الجرعات الكلوية");
  });

  it("flags CrCl null from implausible SCr and from implausible height", () => {
    const noScr = {
      ...INITIAL_PATIENTS[0],
      labs: { ...INITIAL_PATIENTS[0].labs, serumCreatinine: 0 },
    };
    expect(analyzePatientSafety(noScr).renalNotAssessed).toBe(true);
    expect(analyzePatientSafety(noScr).warnings).toContain(
      RENAL_NOT_ASSESSED_WARNING
    );
    const noHeight = { ...INITIAL_PATIENTS[0], height: -172 };
    expect(analyzePatientSafety(noHeight).renalNotAssessed).toBe(true);
  });

  it("warns instead of silently skipping the metformin check when CrCl is null", () => {
    const metforminMed = {
      ...INITIAL_PATIENTS[0].activeMedications[0],
      id: "med-metformin",
      name: "Metformin",
      genericName: "Metformin",
      dose: "1000 mg",
      frequency: "Twice daily (BID)",
    };
    const patient = {
      ...INITIAL_PATIENTS[0],
      age: 12,
      activeMedications: [
        ...INITIAL_PATIENTS[0].activeMedications,
        metforminMed,
      ],
    };
    const report = analyzePatientSafety(patient);
    // The metformin contraindication cannot be evaluated without a CrCl,
    // so no critical alert is (or may be) raised — but the gap must be visible.
    expect(report.renalNotAssessed).toBe(true);
    expect(report.warnings).toContain(RENAL_NOT_ASSESSED_WARNING);
  });

  it("does not warn when CrCl is valid and adjustments were assessed", () => {
    const report = analyzePatientSafety(INITIAL_PATIENTS[0]);
    expect(report.renalNotAssessed).toBe(false);
    expect(report.renalAdjustments.length).toBeGreaterThan(0);
    expect(report.warnings).not.toContain(RENAL_NOT_ASSESSED_WARNING);
  });

  it("does not warn when CrCl is valid and no adjustment is needed (assessed, not missing)", () => {
    // Second mock patient: 54 y female, 64 kg, SCr 0.9 -> CrCl 85 (>= 50).
    const report = analyzePatientSafety(INITIAL_PATIENTS[1]);
    expect(report.renalNotAssessed).toBe(false);
    expect(report.renalAdjustments).toHaveLength(0);
    expect(report.warnings).not.toContain(RENAL_NOT_ASSESSED_WARNING);
  });
});
