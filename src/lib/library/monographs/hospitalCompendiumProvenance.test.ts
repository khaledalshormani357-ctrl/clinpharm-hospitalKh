import { describe, expect, it } from 'vitest';
import { hospitalDosingChapter } from './hospitalDosingMonograph';
import { hospitalCompendiumAdditionalChapters } from './casebookAndHospitalAllChaptersMonograph';
import { getVerbatimBookById } from '../index';

// Remediation batch 3 regression guard: the five legacy
// "Hospital Dosing Compendium" entries are project condensation, not a
// verbatim excerpt of any real book. They must never again claim an
// invented 2026 edition, page ranges, editors, publisher, UAN or
// evidence grades. Legacy ids/bookId are kept only for link stability.
const chapters = [hospitalDosingChapter, ...hospitalCompendiumAdditionalChapters];

describe('hospital compendium provenance (remediation batch 3)', () => {
  it('has the five legacy entries, honestly labelled project condensation', () => {
    expect(chapters).toHaveLength(5);
    for (const ch of chapters) {
      expect(ch.bookId).toBe('hospital-compendium');
      expect(ch.isVerbatimSource).toBe(false);
      expect(ch.contentProvenance).toBe('project_condensation');
      expect(ch.title).toContain('Project Condensation');
      expect(ch.titleAr).toContain('ليس اقتباسًا حرفيًا');
      expect(ch.provenanceNote).toContain('awaiting pharmacist review');
      expect(ch.provenanceNoteAr).toContain('مراجعة صيدلانية');
      expect(ch.citation).toContain('Project condensation');
      expect(ch.citation).toContain('not a verbatim excerpt');
    }
  });

  it('carries no invented edition, pages, editors, UAN or evidence grades', () => {
    for (const ch of chapters) {
      expect(ch.edition).not.toContain('2026');
      expect(ch.pageRange).not.toMatch(/pp\.|1–92|29–58|59–92|93–124|125–160/);
      expect(ch.authors).not.toMatch(/Editorial Board|Committee|Subcommittee/);
      expect(ch.uan).toBeUndefined();
      expect(ch.citation).not.toMatch(/2026:|Inpatient Pharmacy Service|Inpatient Clinical Dosing Compendium/);
      for (const sec of ch.sections) {
        expect(sec.evidenceGrade).toBeUndefined();
      }
    }
  });

  it('book registry is a project condensation, not an invented compendium', () => {
    const book = getVerbatimBookById('hospital-compendium');
    expect(book).toBeDefined();
    expect(book!.title).toContain('Project Condensation');
    expect(book!.edition).not.toContain('2026');
    expect(book!.editors).not.toContain('Editorial Board');
    expect(book!.publisher).not.toContain('Hospital Clinical Pharmacy Compendium');
    expect(book!.isbnOrUan).not.toContain('HOSP-DOSING-2026');
    expect(book!.badge).toContain('Project Condensation');
    expect(book!.description).toContain('project condensation');
    expect(book!.description).toContain('awaiting pharmacist review');
  });
});
