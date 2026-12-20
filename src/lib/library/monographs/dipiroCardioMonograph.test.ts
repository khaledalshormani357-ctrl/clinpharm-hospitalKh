import { describe, expect, it } from 'vitest';
import { dipiroHeartFailureChapter } from './dipiroCardioMonograph';

// Remediation batch 1 regression guard: the DiPiro HF entry must never
// again claim a fabricated chapter/authors/UAN or invented evidence grades.
describe('dipiroHeartFailureChapter provenance (remediation batch 1)', () => {
  it('cites the real DiPiro chapters 39-40, not chapter 15', () => {
    expect(dipiroHeartFailureChapter.chapterNumber).toBe(39);
    expect(dipiroHeartFailureChapter.pageRange).toContain('39');
    expect(dipiroHeartFailureChapter.authors).toContain('Rodgers');
    expect(dipiroHeartFailureChapter.authors).not.toContain('Vardeny');
    expect(dipiroHeartFailureChapter.uan).toBeUndefined();
  });

  it('is honestly labelled project condensation, not verbatim', () => {
    expect(dipiroHeartFailureChapter.isVerbatimSource).toBe(false);
    expect(dipiroHeartFailureChapter.contentProvenance).toBe('project_condensation');
    expect(dipiroHeartFailureChapter.titleAr).toContain('ليس اقتباسًا حرفيًا');
    expect(dipiroHeartFailureChapter.provenanceNoteAr).toContain('مراجعة صيدلانية');
  });

  it('carries no invented evidence grades', () => {
    for (const sec of dipiroHeartFailureChapter.sections) {
      expect(sec.evidenceGrade).toBeUndefined();
    }
  });
});
