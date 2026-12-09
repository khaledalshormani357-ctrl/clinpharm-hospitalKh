import { describe, expect, it } from "vitest";
import {
  buildNotebookLmGrounding,
  matchLocalSeedInteractions,
  synthesizeGroundedNotebookAnswer
} from "./notebookLmEngine";
import { DRUG_INTERACTIONS_DB } from "./mockData";

/**
 * C2 follow-up: the seed-table DDI matcher was renamed so matched seed
 * entries are never presented as Stockley's. The matcher still matches
 * against DRUG_INTERACTIONS_DB (the 14-entry local preliminary seed
 * table); only the attribution changed. The real Stockley's book
 * (book id 'stockleys-drug-interactions') is a separate source and is
 * untouched by this rename.
 *
 * NOTE: the field name `stockleyRating` is kept intentionally — it is
 * defined on the seed entries in mockData.ts and read by
 * drugInteractionCheck.ts, both outside this fix's scope. Only its
 * *rendered* value matters, and the values contain no Stockley wording.
 */
describe("notebookLmEngine seed-table labelling (C2)", () => {
  const seedEntry = DRUG_INTERACTIONS_DB.find(
    e => e.drugA === "Amiodarone" && e.drugB === "Warfarin"
  )!;

  it("renamed matcher returns the known Amiodarone + Warfarin pair with clinical content exactly unchanged", () => {
    const matches = matchLocalSeedInteractions(
      "amiodarone warfarin interaction",
      ["amiodarone", "warfarin", "interaction"]
    );
    expect(matches.length).toBeGreaterThan(0);
    const [first] = matches;
    expect(first.drugA).toBe(seedEntry.drugA);
    expect(first.drugB).toBe(seedEntry.drugB);
    expect(first.severity).toBe(seedEntry.severity);
    expect(first.mechanism).toBe(seedEntry.mechanism);
    expect(first.clinicalEffect).toBe(seedEntry.clinicalEffect);
    expect(first.actionRequired).toBe(seedEntry.actionRequired);
    expect(first.stockleyRating).toBe(seedEntry.stockleyRating);
    expect(first.isPatientActivePair).toBe(false);
  });

  it("returns the same entries as the seed table for a known pair (deterministic order, no extra/missing matches)", () => {
    const matches = matchLocalSeedInteractions(
      "amiodarone warfarin interaction",
      ["amiodarone", "warfarin", "interaction"]
    );
    // Matching logic is unchanged: the both-drug match scores highest,
    // then every other seed entry naming either drug (single-drug DDI
    // match). Order is score-descending, ties in seed-table order.
    expect(matches.map(m => `${m.drugA} + ${m.drugB}`)).toEqual([
      "Amiodarone + Warfarin",
      "Digoxin + Amiodarone / Verapamil / Clarithromycin",
      "Ciprofloxacin / Levofloxacin / Azithromycin + Amiodarone / Sotalol / Haloperidol / Ondansetron",
      "Simvastatin / Atorvastatin + Clarithromycin / Amiodarone / Amlodipine / Diltiazem",
      "Warfarin / Apixaban / Rivaroxaban + Ibuprofen / Ketorolac / Naproxen / Diclofenac (NSAIDs)"
    ]);
    // Every returned entry is a verbatim seed-table entry.
    for (const m of matches) {
      const seed = DRUG_INTERACTIONS_DB.find(
        e => e.drugA === m.drugA && e.drugB === m.drugB
      );
      expect(seed).toBeDefined();
      expect(m.mechanism).toBe(seed!.mechanism);
      expect(m.actionRequired).toBe(seed!.actionRequired);
    }
  });

  it("returns no matches for an unrelated query", () => {
    expect(
      matchLocalSeedInteractions("paracetamol dose for headache", [
        "paracetamol",
        "dose",
        "headache"
      ])
    ).toHaveLength(0);
  });

  it("grounding bundle labels the seed DDI block as local and never as Stockley's", () => {
    const bundle = buildNotebookLmGrounding(
      "amiodarone warfarin interaction",
      "en"
    );
    expect(bundle.matchedInteractions.length).toBeGreaterThan(0);
    // referenceContext is exactly the seed DDI block.
    expect(bundle.referenceContext).toMatch(/LOCAL SEED-TABLE/i);
    expect(bundle.referenceContext).toMatch(/Local preliminary seed table/);
    expect(bundle.referenceContext).not.toMatch(/Stockley/i);
    expect(bundle.referenceContext).not.toMatch(/MONOGRAPHS/i);
    // The rendered rating value itself carries no Stockley wording.
    expect(bundle.matchedInteractions[0].stockleyRating).not.toMatch(
      /Stockley/i
    );
    // The seed entries' own referenceSource already says local.
    expect(bundle.matchedInteractions[0].referenceSource).toMatch(
      /Local preliminary seed table/
    );
  });

  it("English synthesis presents seed matches as local seed-table entries, with no Stockley in the DDI section", () => {
    const bundle = buildNotebookLmGrounding(
      "amiodarone warfarin interaction",
      "en"
    );
    const answer = synthesizeGroundedNotebookAnswer(
      "amiodarone warfarin interaction",
      "en",
      undefined,
      bundle
    );
    expect(answer).toMatch(/Local Seed-Table Drug Interaction Screening/);
    expect(answer).toMatch(/local seed-table drug interaction entries/);
    expect(answer).toMatch(/Local table action required:/);
    expect(answer).toMatch(/Amiodarone \+ Warfarin/);
    // Everything before the verbatim-evidence section must not mention
    // Stockley (the numbered sources below may legitimately cite the
    // real Stockley's book, which is a separate source).
    const ddiSection = answer.split("#### 📖 Verbatim Evidence")[0];
    expect(ddiSection).not.toMatch(/Stockley/i);
  });

  it("Arabic synthesis presents seed matches as local seed-table entries, with no Stockley in the DDI section", () => {
    const bundle = buildNotebookLmGrounding(
      "amiodarone warfarin interaction",
      "ar"
    );
    const answer = synthesizeGroundedNotebookAnswer(
      "amiodarone warfarin interaction",
      "ar",
      undefined,
      bundle
    );
    expect(answer).toMatch(/الجدول المحلي الأولي/);
    expect(answer).toMatch(/الإجراء الصيدلاني المعتمد \(الجدول المحلي الأولي\)/);
    expect(answer).toMatch(/Amiodarone \+ Warfarin/);
    const ddiSection = answer.split(
      "#### 📖 الأدلة والنصوص المرجعية المباشرة"
    )[0];
    expect(ddiSection).not.toMatch(/Stockley/i);
  });
});
