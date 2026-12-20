import { describe, expect, it } from "vitest";
import { checkDrugInteractions } from "./drugInteractionCheck";
import { DRUG_INTERACTIONS_DB } from "./mockData";

/**
 * Audit finding C2: an unlisted drug pair must be reported as
 * "unknown / not in database" — never "Safe", never under Stockley's name —
 * and listed pairs must be shown as matches from the local preliminary
 * seed table, without Stockley's branding.
 */
describe("drugInteractionCheck (C2: unknown drug pairs)", () => {
  it("keeps the seed table at 14 entries (no expansion)", () => {
    expect(DRUG_INTERACTIONS_DB).toHaveLength(14);
  });

  it("reports an unlisted pair as Unknown, with no Safe and no Stockley anywhere in the result (en)", () => {
    const results = checkDrugInteractions(["Metformin", "Atorvastatin"], "en");
    expect(results).toHaveLength(1);
    const [res] = results;
    expect(res.severity).toBe("Unknown");
    expect(res.source).toBe("unknown");
    expect(res.pair).toContain("Metformin");
    expect(res.pair).toContain("Atorvastatin");
    expect(res.rating).toBeUndefined();
    const text = JSON.stringify(results);
    expect(text).not.toMatch(/Safe/);
    expect(text).not.toMatch(/Stockley/i);
    expect(res.referenceSource).toMatch(/not listed/);
    expect(res.mechanism).toMatch(/not been checked against a licensed/i);
  });

  it("reports an unlisted pair as Unknown in Arabic too, with no Safe and no Stockley", () => {
    const results = checkDrugInteractions(["Metformin", "Atorvastatin"], "ar");
    expect(results).toHaveLength(1);
    expect(results[0].severity).toBe("Unknown");
    expect(results[0].source).toBe("unknown");
    const text = JSON.stringify(results);
    expect(text).not.toMatch(/Safe/);
    expect(text).not.toMatch(/Stockley/i);
  });

  it("reports every unlisted pair as its own Unknown when three drugs are present (per-pair verdicts, review item 4)", () => {
    const results = checkDrugInteractions(
      ["Metformin", "Atorvastatin", "Paracetamol"],
      "en"
    );
    // Three unordered pairs, none listed: one Unknown per pair.
    expect(results).toHaveLength(3);
    expect(results.every((r) => r.severity === "Unknown")).toBe(true);
    expect(results.every((r) => r.source === "unknown")).toBe(true);
    const pairs = results.map((r) => r.pair);
    expect(pairs).toContain("Metformin + Atorvastatin");
    expect(pairs).toContain("Metformin + Paracetamol");
    expect(pairs).toContain("Atorvastatin + Paracetamol");
    expect(JSON.stringify(results)).not.toMatch(/Stockley/i);
  });

  it("returns no result for fewer than two drugs", () => {
    expect(checkDrugInteractions(["Warfarin"], "en")).toEqual([]);
    expect(checkDrugInteractions([], "en")).toEqual([]);
  });

  it("still shows a listed pair with its entry, labelled as the local seed table, without Stockley's branding", () => {
    const results = checkDrugInteractions(["Amiodarone", "Warfarin"], "en");
    expect(results).toHaveLength(1);
    const [res] = results;
    expect(res.severity).toBe("Major");
    expect(res.source).toBe("local-seed-table");
    expect(res.pair).toBe("Amiodarone + Warfarin");
    expect(res.rating).toBe("Severe — Adjust Dose & Monitor INR");
    expect(res.referenceSource).toBe(
      "Local preliminary seed table (14 entries) — educational summary"
    );
    expect(JSON.stringify(results)).not.toMatch(/Stockley/i);
  });

  it("still finds a listed contraindicated pair (Meropenem + Valproic Acid) without Stockley's branding", () => {
    const results = checkDrugInteractions(
      ["Meropenem", "Valproic Acid"],
      "en"
    );
    expect(results).toHaveLength(1);
    expect(results[0].severity).toBe("Contraindicated");
    expect(results[0].source).toBe("local-seed-table");
    expect(results[0].rating).toBe(
      "Contraindicated — Do Not Co-Administer"
    );
    expect(JSON.stringify(results)).not.toMatch(/Stockley/i);
  });

  it("finds a listed pair among three entered drugs, with the other two pairs each Unknown (review item 4)", () => {
    const results = checkDrugInteractions(
      ["Metformin", "Amiodarone", "Warfarin"],
      "en"
    );
    expect(results).toHaveLength(3);
    const table = results.filter((r) => r.source === "local-seed-table");
    expect(table).toHaveLength(1);
    expect(table[0].severity).toBe("Major");
    const unknowns = results.filter((r) => r.severity === "Unknown");
    expect(unknowns).toHaveLength(2);
    expect(unknowns.map((r) => r.pair).sort()).toEqual([
      "Metformin + Amiodarone",
      "Metformin + Warfarin",
    ]);
  });

  it("no seed-table entry's displayed rating or source attributes itself to Stockley's", () => {
    for (const entry of DRUG_INTERACTIONS_DB) {
      // Displayed values only: the internal field name `stockleyRating` and
      // the library-chapter `referenceUrl` are identifiers, not claims.
      expect(entry.stockleyRating ?? "").not.toMatch(/Stockley/i);
      expect(entry.referenceSource ?? "").not.toMatch(/Stockley/i);
    }
  });

  it("keeps the hardcoded warfarin+aspirin rule returning Major (separate path, unchanged)", () => {
    const results = checkDrugInteractions(["Warfarin", "Aspirin"], "en");
    expect(results).toHaveLength(1);
    expect(results[0].severity).toBe("Major");
    expect(results[0].source).toBe("hardcoded-rule");
  });

  it("hardcoded-rule results carry no Stockley's attribution anywhere in the result", () => {
    // The 5 hardcoded rules previously cited "Stockley's Drug Interactions"
    // with the real book's Drive ID as their source. They are local rules;
    // their referenceSource must say so and contain no Stockley string.
    const results = checkDrugInteractions(["Warfarin", "Aspirin"], "en");
    expect(results).toHaveLength(1);
    expect(results[0].source).toBe("hardcoded-rule");
    expect(results[0].referenceSource).toMatch(/Local preliminary rule/);
    expect(JSON.stringify(results)).not.toMatch(/Stockley/i);
  });
});

/**
 * PR #7 review fixes, items 1–4 (DDI checker safety):
 * 1. hardcoded rules always run (not gated on an empty table result);
 * 2. a rule needs two DIFFERENT input drugs;
 * 3. whole-token matching with minimum length 3 on both sides;
 * 4. Unknown verdicts are per pair, not per list.
 */
describe("drugInteractionCheck (PR #7 review items 1-4)", () => {
  it("item 1: hardcoded rules run alongside table matches (4-drug example)", () => {
    const results = checkDrugInteractions(
      ["warfarin", "aspirin", "lisinopril", "sacubitril"],
      "en"
    );
    // 6 unordered pairs: 2 covered, 4 Unknown.
    expect(results).toHaveLength(6);
    const major = results.filter(
      (r) => r.source === "hardcoded-rule" && r.severity === "Major"
    );
    expect(major).toHaveLength(1);
    expect(major[0].pair).toMatch(/Warfarin/);
    const table = results.filter((r) => r.source === "local-seed-table");
    expect(table).toHaveLength(1);
    expect(table[0].severity).toBe("Contraindicated"); // ACEi + ARNI
    expect(results.filter((r) => r.severity === "Unknown")).toHaveLength(4);
    // No duplicate of the same pair at the same severity.
    const keys = results.map((r) => `${r.pair}|${r.severity}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("item 1: the table entry wins the dedupe when it flags the same pair at the same severity", () => {
    // Warfarin + Ibuprofen: table entry 13 (Major) and the hardcoded
    // warfarin+NSAID rule (Major) flag the same pair — one table result.
    const nsaid = checkDrugInteractions(["Warfarin", "Ibuprofen"], "en");
    expect(nsaid).toHaveLength(1);
    expect(nsaid[0].source).toBe("local-seed-table");
    expect(nsaid[0].severity).toBe("Major");
    // Vancomycin + Pip/Tazo: table entry 4 (Major) and the hardcoded
    // vancomycin+nephrotoxin rule (Major) — same, one table result.
    const vanco = checkDrugInteractions(
      ["Vancomycin", "Piperacillin/Tazobactam"],
      "en"
    );
    expect(vanco).toHaveLength(1);
    expect(vanco[0].source).toBe("local-seed-table");
    expect(vanco[0].severity).toBe("Major");
  });

  it("item 1: a rule still fires when the table matches a different pair", () => {
    const results = checkDrugInteractions(
      ["warfarin", "aspirin", "metformin"],
      "en"
    );
    expect(results).toHaveLength(3);
    expect(
      results.filter(
        (r) => r.source === "hardcoded-rule" && r.severity === "Major"
      )
    ).toHaveLength(1);
    expect(results.filter((r) => r.severity === "Unknown")).toHaveLength(2);
  });

  it("item 2: a single Entresto string never satisfies both sides of the ACEi+ARNI rule", () => {
    const results = checkDrugInteractions(
      ["sacubitril/valsartan", "metformin"],
      "en"
    );
    expect(results).toHaveLength(1);
    expect(results[0].severity).toBe("Unknown");
    expect(
      results.filter((r) => r.severity === "Contraindicated")
    ).toHaveLength(0);
  });

  it("item 2: two separate entries still trigger ACEi+ARNI, and one drug alone never triggers a two-drug rule", () => {
    const twoDrug = checkDrugInteractions(
      ["lisinopril", "sacubitril/valsartan"],
      "en"
    );
    expect(
      twoDrug.filter((r) => r.severity === "Contraindicated")
    ).toHaveLength(1);
    expect(checkDrugInteractions(["sacubitril/valsartan"], "en")).toEqual([]);
    expect(checkDrugInteractions(["lisinopril"], "en")).toEqual([]);
  });

  it("item 3: short inputs produce no phantom Major/Contraindicated alerts", () => {
    for (const input of [
      ["a", "b"],
      ["x", "yz"],
      ["a", "b", "c"],
    ]) {
      const results = checkDrugInteractions(input, "en");
      expect(
        results.filter(
          (r) => r.severity === "Major" || r.severity === "Contraindicated"
        )
      ).toHaveLength(0);
      // Whatever remains must be Unknown (unlisted), never a false alert.
      expect(
        results.every((r) => r.severity === "Unknown")
      ).toBe(true);
    }
  });

  it("item 3: legitimate dosed inputs still match (whole tokens, min length 3)", () => {
    const warfarin = checkDrugInteractions(
      ["Warfarin 5mg", "Aspirin 81mg"],
      "en"
    );
    expect(warfarin).toHaveLength(1);
    expect(warfarin[0].severity).toBe("Major");
    expect(warfarin[0].source).toBe("hardcoded-rule");
    const mero = checkDrugInteractions(
      ["Meropenem 1g", "Valproic Acid 500mg"],
      "en"
    );
    expect(mero).toHaveLength(1);
    expect(mero[0].severity).toBe("Contraindicated");
    expect(mero[0].source).toBe("local-seed-table");
  });
});

/**
 * Review item 8 — simplified clinical classification:
 * (a) valsartan is an ARB, not an ACEi: it must not sit on the ACEi side
 *     of the ACEi+ARNI rule, so standalone valsartan + sacubitril/valsartan
 *     as two entries must not fire the rule, while a true ACEi still does;
 * (b) the uniform "reduce warfarin by 30–50%" management text must go:
 *     the reduction is individualized and requires pharmacist review.
 *     Mechanism unchanged; the rating no longer carries the uniform
 *     "30–50%" label either.
 */
describe("drugInteractionCheck (review item 8)", () => {
  it("item 8a: standalone valsartan + sacubitril/valsartan as two entries does NOT fire ACEi+ARNI", () => {
    const results = checkDrugInteractions(
      ["sacubitril/valsartan", "valsartan"],
      "en"
    );
    expect(results).toHaveLength(1);
    expect(results[0].severity).toBe("Unknown");
    expect(results[0].source).toBe("unknown");
    expect(
      results.filter((r) => r.severity === "Contraindicated")
    ).toHaveLength(0);
  });

  it("item 8a: a true ACEi + sacubitril/valsartan as two entries still fires ACEi+ARNI", () => {
    for (const acei of ["lisinopril", "ramipril"]) {
      const results = checkDrugInteractions(
        [acei, "sacubitril/valsartan"],
        "en"
      );
      expect(results).toHaveLength(1);
      expect(results[0].severity).toBe("Contraindicated");
    }
  });

  it("item 8a: a single Entresto entry still does not fire the rule (PR #9 item-2 behaviour)", () => {
    const results = checkDrugInteractions(
      ["sacubitril/valsartan", "metformin"],
      "en"
    );
    expect(results).toHaveLength(1);
    expect(results[0].severity).toBe("Unknown");
    expect(
      results.filter((r) => r.severity === "Contraindicated")
    ).toHaveLength(0);
  });

  it("item 8b: warfarin + fluconazole (en) has no uniform 30–50% claim in management; reduction is individualized with pharmacist review", () => {
    const results = checkDrugInteractions(
      ["Warfarin", "Fluconazole"],
      "en"
    );
    expect(results).toHaveLength(1);
    const [res] = results;
    expect(res.severity).toBe("Major");
    expect(res.source).toBe("hardcoded-rule");
    expect(res.pair).toBe(
      "Warfarin + CYP2C9 Inhibitor (Amiodarone / Fluconazole)"
    );
    // No uniform percentage claim in the management text.
    expect(res.management).not.toMatch(/30\s?%/);
    expect(res.management).not.toMatch(/50\s?%/);
    expect(res.management).not.toMatch(/30\s?[–-]\s?50/);
    // Individualized reduction, pharmacist review, INR monitoring kept.
    expect(res.management).toMatch(/individuali[sz]ed/i);
    expect(res.management).toMatch(/pharmacist/i);
    expect(res.management).toMatch(/INR/);
    // Mechanism unchanged; rating no longer carries the uniform claim.
    expect(res.mechanism).toMatch(/CYP2C9/);
    expect(res.rating).toBe("Adjust Dose & Monitor INR");
    expect(res.rating).not.toMatch(/30\s?%/);
    expect(res.rating).not.toMatch(/50\s?%/);
  });

  it("item 8b: warfarin + metronidazole (en) has no uniform 30–50% claim in management either", () => {
    const results = checkDrugInteractions(
      ["Warfarin", "Metronidazole"],
      "en"
    );
    expect(results).toHaveLength(1);
    const [res] = results;
    expect(res.severity).toBe("Major");
    expect(res.source).toBe("hardcoded-rule");
    expect(res.management).not.toMatch(/30\s?%/);
    expect(res.management).not.toMatch(/50\s?%/);
    expect(res.management).not.toMatch(/30\s?[–-]\s?50/);
    expect(res.management).toMatch(/individuali[sz]ed/i);
    expect(res.management).toMatch(/pharmacist/i);
  });

  it("item 8b: warfarin + fluconazole (ar) has no uniform 30–50% claim in management and requires pharmacist review", () => {
    const results = checkDrugInteractions(
      ["Warfarin", "Fluconazole"],
      "ar"
    );
    expect(results).toHaveLength(1);
    const [res] = results;
    expect(res.severity).toBe("Major");
    expect(res.source).toBe("hardcoded-rule");
    expect(res.management).not.toMatch(/30\s?%/);
    expect(res.management).not.toMatch(/50\s?%/);
    expect(res.management).not.toMatch(/30\s?[–-]\s?50/);
    expect(res.management).toMatch(/صيدلي/);
    expect(res.management).toMatch(/INR/);
    expect(res.mechanism).toMatch(/CYP2C9/);
  });
});

/**
 * Khaled 2026-12-20: an Unknown verdict must carry a clear warning
 * message at the moment it is shown — "unknown" must never read as
 * "safe", in either language and whether or not Stockley was searched.
 */
describe("drugInteractionCheck (Unknown warning message)", () => {
  it("Arabic Unknown carries an explicit not-safe warning with a verify action", () => {
    const [res] = checkDrugInteractions(["Metformin", "Atorvastatin"], "ar");
    expect(res.severity).toBe("Unknown");
    expect(res.warning).toMatch(/تحذير/);
    expect(res.warning).toMatch(/لا يعني.*آمن/);
    expect(res.warning).toMatch(/تحقق/);
  });

  it("English Unknown carries an explicit not-safe warning with a verify action", () => {
    const [res] = checkDrugInteractions(["Metformin", "Atorvastatin"], "en");
    expect(res.severity).toBe("Unknown");
    expect(res.warning).toMatch(/Warning/);
    expect(res.warning).toMatch(/does not mean.*safe/i);
    expect(res.warning).toMatch(/Verify/);
  });

  it("Unknown after a Stockley search still carries the warning (absence in 2015 is not safety)", () => {
    const entries = [
      {
        heading: "Amiodarone + Digoxin",
        left: "Amiodarone",
        right: "Digoxin",
        printedPage: 51,
        excerpt: "fixture",
      },
    ];
    const [res] = checkDrugInteractions(
      ["Sacubitril", "Metformin"],
      "ar",
      entries
    );
    expect(res.severity).toBe("Unknown");
    expect(res.warning).toMatch(/لا يعني.*آمن/);
    expect(res.mechanism).toMatch(/2015/);
  });

  it("matched results carry no Unknown warning", () => {
    const [res] = checkDrugInteractions(["Amiodarone", "Warfarin"], "ar");
    expect(res.severity).toBe("Major");
    expect(res.warning).toBeUndefined();
  });
});
