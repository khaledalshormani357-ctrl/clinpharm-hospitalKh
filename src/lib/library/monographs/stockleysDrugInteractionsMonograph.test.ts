import { describe, expect, it } from 'vitest';
import { stockleysDrugInteractionsChapters } from './stockleysDrugInteractionsMonograph';
import { getVerbatimBookById } from '../index';

// Remediation batch 2 regression guard: the embedded book is the real
// Stockley's Drug Interactions Pocket Companion 2015 (vault pack verified
// against the Drive PDF by SHA-256), while the three static entries remain
// project condensation and must never again claim a fabricated
// 13th/2026 edition, invented pages or action-rating grades.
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
      expect(ch.citation).toContain('Pocket Companion');
      expect(ch.citation).toContain('2015');
      expect(ch.citation).toContain('printed p.');
    }
  });

  it('carries no invented edition, pages, editors or action ratings', () => {
    for (const ch of stockleysDrugInteractionsChapters) {
      expect(ch.edition).not.toContain('13th');
      expect(ch.edition).not.toContain('2026');
      expect(ch.pageRange).toContain('locator only');
      expect(ch.pageRange).not.toMatch(/210|388|412|640|710|945/);
      expect(ch.authors).not.toContain('Baxter');
      expect(ch.authors).not.toContain('Preston');
      for (const sec of ch.sections) {
        expect(sec.evidenceGrade).toBeUndefined();
        expect(sec.body).not.toContain("Stockley's");
        expect(sec.body).not.toContain('Stockley’s');
      }
    }
  });

  it('book registry identifies the real embedded Pocket Companion 2015', () => {
    const book = getVerbatimBookById('stockleys-drug-interactions');
    expect(book).toBeDefined();
    expect(book!.title).toContain('Pocket Companion (2015)');
    expect(book!.edition).toContain('2015');
    expect(book!.edition).not.toContain('13th');
    expect(book!.editors).toContain('Preston');
    expect(book!.publisher).toContain('Pharmaceutical Press');
    expect(book!.isbnOrUan).toContain('978-0-85711-167-8');
    expect(book!.description).toContain('717 PDF pages');
    expect(book!.description).toContain('project condensation, not Stockley text');
  });
});
