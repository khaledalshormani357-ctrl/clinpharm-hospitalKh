import { describe, expect, it } from 'vitest';
import { stockleysDrugInteractionsChapters } from './stockleysDrugInteractionsMonograph';
import { getVerbatimBookById } from '../index';

// Remediation batch 2 regression guard: the drug-interaction entries must
// never again claim a fabricated Stockley edition/pages/editors or
// "Stockley's Action Rating" grades, in either language.
describe('stockleysDrugInteractionsChapters provenance (remediation batch 2)', () => {
  it('has the three legacy entries, honestly labelled project condensation', () => {
    expect(stockleysDrugInteractionsChapters).toHaveLength(3);
    for (const ch of stockleysDrugInteractionsChapters) {
      expect(ch.isVerbatimSource).toBe(false);
      expect(ch.contentProvenance).toBe('project_condensation');
      expect(ch.title).toContain('Project Condensation');
      expect(ch.titleAr).toContain('ليس اقتباسًا حرفيًا');
      expect(ch.provenanceNoteAr).toContain('مراجعة صيدلانية');
      expect(ch.citation).toContain('not a Stockley excerpt');
    }
  });

  it('carries no invented edition, pages, editors or action ratings', () => {
    for (const ch of stockleysDrugInteractionsChapters) {
      expect(ch.edition).not.toContain('13th');
      expect(ch.edition).not.toContain('2026');
      expect(ch.pageRange).not.toMatch(/pp\./);
      expect(ch.authors).not.toContain('Baxter');
      expect(ch.authors).not.toContain('Preston');
      for (const sec of ch.sections) {
        expect(sec.evidenceGrade).toBeUndefined();
        expect(sec.body).not.toContain("Stockley's");
        expect(sec.body).not.toContain('Stockley’s');
      }
    }
  });

  it('book registry does not present the condensation as Stockley', () => {
    const book = getVerbatimBookById('stockleys-drug-interactions');
    expect(book).toBeDefined();
    expect(book!.title).toContain('not Stockley');
    expect(book!.edition).not.toContain('Hospital Reference');
    expect(book!.editors).not.toContain('Baxter');
    expect(book!.publisher).not.toContain('Royal Pharmaceutical Society');
    expect(book!.badge).not.toContain("Stockley's");
  });
});
