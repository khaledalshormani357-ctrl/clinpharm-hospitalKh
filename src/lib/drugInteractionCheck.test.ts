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

  it("reports an unlisted pair as Unknown even when a third drug is present", () => {
    const results = checkDrugInteractions(
      ["Metformin", "Atorvastatin", "Paracetamol"],
      "en"
    );
    expect(results).toHaveLength(1);
    expect(results[0].severity).toBe("Unknown");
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

  it("finds a listed pair among three entered drugs", () => {
    const results = checkDrugInteractions(
      ["Metformin", "Amiodarone", "Warfarin"],
      "en"
    );
    expect(results).toHaveLength(1);
    expect(results[0].source).toBe("local-seed-table");
    expect(results[0].severity).toBe("Major");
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
