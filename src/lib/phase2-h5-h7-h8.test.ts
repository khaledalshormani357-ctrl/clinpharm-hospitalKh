import { describe, expect, it } from "vitest";
import {
  analyzePatientSafety,
  calculateChildPugh,
  detectDrugRelatedProblems,
  patientCrCl,
} from "./clinical-engine";
import { INITIAL_PATIENTS } from "./mockData";
import type { Patient } from "../types/clinical";

const snapshot = (allergies: string[]) => ({
  egfr: 80,
  allergies,
  diagnoses: [] as string[],
});

describe("H5 — no universal hepatic dose-reduction percentage", () => {
  it("Child-Pugh A/B/C outputs carry no blanket % reduction", () => {
    const a = calculateChildPugh(1.0, 4.0, 1.0, "none", "none")!;
    const b = calculateChildPugh(2.8, 2.9, 1.6, "mild", "grade_1_2")!;
    const c = calculateChildPugh(4.0, 2.5, 2.5, "moderate_severe", "grade_3_4")!;
    expect(a.classGrade).toBe("A");
    expect(b.classGrade).toBe("B");
    expect(c.classGrade).toBe("C");
    for (const r of [a, b, c]) {
      expect(r.doseRecommendation).not.toMatch(/\d+\s*%/);
      expect(r.doseRecommendation).toMatch(/drug-specific|drug reference/i);
    }
  });

  it("toxic liver inputs still return null, never a class", () => {
    expect(calculateChildPugh(-1, -1, -1, "none", "none")).toBeNull();
    expect(calculateChildPugh(Number.NaN, 3, 1.2, "none", "none")).toBeNull();
    expect(calculateChildPugh(2, 0, 1.2, "none", "none")).toBeNull();
  });
});

describe("H7 — class-based allergy engine", () => {
  it("penicillin allergy + piperacillin-tazobactam alerts", () => {
    const problems = detectDrugRelatedProblems(
      [{ name: "Piperacillin-Tazobactam" }],
      snapshot(["Penicillin"])
    );
    expect(problems.some((p) => p.rule === "allergy-match")).toBe(true);
  });

  it("sulfa allergy + co-trimoxazole alerts", () => {
    const problems = detectDrugRelatedProblems(
      [{ name: "Co-trimoxazole" }],
      snapshot(["Sulfa"])
    );
    expect(problems.some((p) => p.rule === "allergy-match")).toBe(true);
  });

  it("cephalosporin allergy + ceftriaxone alerts", () => {
    const problems = detectDrugRelatedProblems(
      [{ name: "Ceftriaxone" }],
      snapshot(["Cephalosporin"])
    );
    expect(problems.some((p) => p.rule === "allergy-match")).toBe(true);
  });

  it("'beta-lactam' allergy entry covers penicillin, cephalosporin and carbapenem orders", () => {
    for (const drug of ["Amoxicillin", "Cefepime", "Meropenem"]) {
      const problems = detectDrugRelatedProblems([{ name: drug }], snapshot(["beta-lactam"]));
      expect(
        problems.some((p) => p.rule === "allergy-match"),
        drug
      ).toBe(true);
    }
  });

  it("aspirin allergy + ibuprofen alerts; morphine allergy + oxycodone alerts", () => {
    expect(
      detectDrugRelatedProblems([{ name: "Ibuprofen" }], snapshot(["Aspirin"])).some(
        (p) => p.rule === "allergy-match"
      )
    ).toBe(true);
    expect(
      detectDrugRelatedProblems([{ name: "Oxycodone" }], snapshot(["Morphine"])).some(
        (p) => p.rule === "allergy-match"
      )
    ).toBe(true);
  });

  it("unknown allergen is reported as unknown, never silently safe", () => {
    const problems = detectDrugRelatedProblems(
      [{ name: "Paracetamol" }],
      snapshot(["Latex"])
    );
    expect(problems.some((p) => p.rule === "allergy-unknown")).toBe(true);
    expect(problems.some((p) => p.rule === "allergy-match")).toBe(false);
  });

  it("NKDA stays silent and unrelated drugs do not alert", () => {
    const problems = detectDrugRelatedProblems(
      [{ name: "Paracetamol" }],
      snapshot(["NKDA"])
    );
    expect(problems.filter((p) => p.rule?.startsWith("allergy"))).toHaveLength(0);
    const ok = detectDrugRelatedProblems(
      [{ name: "Paracetamol" }],
      snapshot(["Penicillin"])
    );
    expect(ok.filter((p) => p.rule?.startsWith("allergy"))).toHaveLength(0);
  });

  it("analyzePatientSafety uses the same engine (no contradictory second set)", () => {
    const patient = {
      ...INITIAL_PATIENTS[0],
      allergies: ["Penicillin"],
      activeMedications: [
        {
          id: "m1",
          name: "Piperacillin-Tazobactam",
          genericName: "Piperacillin-Tazobactam",
          dose: "4.5 g",
          route: "IV",
          frequency: "q6h",
          startDate: "2026-01-01",
          indication: "test",
        },
        {
          id: "m2",
          name: "Ceftriaxone",
          genericName: "Ceftriaxone",
          dose: "2 g",
          route: "IV",
          frequency: "q24h",
          startDate: "2026-01-01",
          indication: "test",
        },
      ],
    } as Patient;
    const report = analyzePatientSafety(patient);
    // Direct class match for piperacillin; cross-reactivity notice for ceftriaxone.
    expect(report.allergyWarnings.some((w) => w.includes("piperacillin"))).toBe(true);
    expect(report.warnings.some((w) => w.includes("Cross-Reactivity"))).toBe(true);
    // No duplicate allergy warning for the same drug.
    expect(
      report.allergyWarnings.filter((w) => w.includes("piperacillin"))
    ).toHaveLength(1);
  });
});

describe("H8 — one CrCl value everywhere", () => {
  it("plan acceptance inputs (68y, 78kg, 172cm, male, SCr 2.4) give 33", () => {
    expect(patientCrCl(INITIAL_PATIENTS[0])).toBe(33);
  });

  it("every fixture's stored labs.crcl equals the computed value", () => {
    for (const patient of INITIAL_PATIENTS) {
      expect(patient.labs.crcl, patient.id).toBe(patientCrCl(patient));
    }
  });

  it("conflicting/toxic inputs yield null, never a stored fallback number", () => {
    const toxic = {
      ...INITIAL_PATIENTS[0],
      age: 150,
      labs: { ...INITIAL_PATIENTS[0].labs, serumCreatinine: 0 },
    } as Patient;
    expect(patientCrCl(toxic)).toBeNull();
  });
});
