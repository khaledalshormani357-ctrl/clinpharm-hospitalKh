import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import {
  extractStockleyInteractions,
  findStockleyInteractions,
} from "./stockleyInteractionIndex";
import { checkDrugInteractions } from "./drugInteractionCheck";

/**
 * The DDI checker must screen against the embedded Stockley's Drug
 * Interactions Pocket Companion 2015 itself — its explicit
 * "Drug A + Drug B" monograph headings — not only the 14-entry seed
 * table. These tests run against the real vault pack shipped in
 * public/books-vault, so extraction is proven on the actual book.
 */
const pack = JSON.parse(
  gunzipSync(
    readFileSync("public/books-vault/stockleys-drug-interactions.pack")
  ).toString("utf-8")
);
const entries = extractStockleyInteractions(pack.chapters);

describe("stockleyInteractionIndex (embedded Pocket Companion 2015)", () => {
  it("extracts thousands of monograph headings from the real book", () => {
    expect(entries.length).toBeGreaterThan(2000);
    for (const entry of entries) {
      expect(entry.printedPage).toBeGreaterThanOrEqual(1);
      expect(entry.printedPage).toBeLessThanOrEqual(602);
    }
  });

  it("finds Amiodarone + Digoxin with its printed page and book excerpt", () => {
    const matches = findStockleyInteractions(entries, "Amiodarone", "Digoxin");
    expect(matches.length).toBeGreaterThanOrEqual(1);
    expect(matches[0].heading).toMatch(/Amiodarone \+ Digoxin/);
    expect(matches[0].printedPage).toBe(51);
    expect(matches[0].excerpt.length).toBeGreaterThan(50);
  });

  it("expands a specific drug to its Stockley class heading", () => {
    const matches = findStockleyInteractions(
      entries,
      "Lisinopril",
      "Potassium chloride"
    );
    expect(
      matches.some((m) => m.heading === "ACE inhibitors + Potassium")
    ).toBe(true);
  });

  it("matches synonyms (rifampin -> Rifampicin heading)", () => {
    const matches = findStockleyInteractions(entries, "Rifampin", "Theophylline");
    expect(matches.length).toBeGreaterThanOrEqual(1);
  });

  it("checker reports a Stockley monograph as Review with source, never invented severity", () => {
    const results = checkDrugInteractions(
      ["Amiodarone", "Digoxin"],
      "en",
      entries
    );
    const stockley = results.filter((r) => r.source === "stockley-2015");
    expect(stockley.length).toBeGreaterThanOrEqual(1);
    expect(stockley[0].severity).toBe("Review");
    expect(stockley[0].rating).toMatch(/printed p\.51/);
    expect(stockley[0].referenceSource).toMatch(/Pocket Companion 2015/);
    // The pair is covered by the book, so no Unknown for it.
    expect(results.some((r) => r.severity === "Unknown")).toBe(false);
  });

  it("a pair absent from the 2015 book stays Unknown, never safe", () => {
    const results = checkDrugInteractions(
      ["Sacubitril", "Metformin"],
      "en",
      entries
    );
    expect(results).toHaveLength(1);
    expect(results[0].severity).toBe("Unknown");
    expect(results[0].mechanism).toMatch(/Absence never means safe/);
    expect(JSON.stringify(results)).not.toMatch(/"Safe"/);
  });

  it("without the synced book the checker keeps its previous behaviour", () => {
    const results = checkDrugInteractions(["Metformin", "Atorvastatin"], "en");
    expect(results).toHaveLength(1);
    expect(results[0].severity).toBe("Unknown");
    expect(JSON.stringify(results)).not.toMatch(/Stockley/i);
  });
});
