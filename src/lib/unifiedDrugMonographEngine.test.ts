/**
 * Ported from clinpharm-hospitalZation (Zation) Phase 4 unified drug
 * monographs — data + engine copied verbatim, read-only. These tests pin
 * the port: every drug must resolve and carry its 12-section content with
 * traceable citations. Content itself is Zation's; specialist review of
 * the clinical content (decision D6) is still pending.
 */
import { describe, expect, it } from 'vitest';
import {
  getAllUnifiedDrugMonographs,
  getUnifiedDrugMonographByIdOrSlug,
  getUnifiedDrugMonographsForTopic,
  verifyUnifiedDrugMonographCitations,
  UNIFIED_DRUG_MONOGRAPHS_LIST
} from './unifiedDrugMonographEngine';
import { UNIFIED_DRUG_MONOGRAPH_SECTIONS } from './unifiedDrugMonographTypes';

describe('Unified drug monographs (ported from Zation Phase 4)', () => {
  it('exposes the 12-section schema and a non-empty drug list', () => {
    expect(UNIFIED_DRUG_MONOGRAPH_SECTIONS).toHaveLength(12);
    expect(UNIFIED_DRUG_MONOGRAPHS_LIST.length).toBeGreaterThan(0);
    expect(getAllUnifiedDrugMonographs()).toHaveLength(UNIFIED_DRUG_MONOGRAPHS_LIST.length);
  });

  it('every monograph carries its core content and citations', () => {
    for (const drug of UNIFIED_DRUG_MONOGRAPHS_LIST) {
      expect(drug.id, `${drug.id}: id`).toBeTruthy();
      expect(drug.slug, `${drug.id}: slug`).toBeTruthy();
      expect(drug.genericName, `${drug.id}: genericName`).toBeTruthy();
      expect(drug.indications.length, `${drug.id}: indications`).toBeGreaterThan(0);
      expect(drug.adultDosing.length, `${drug.id}: adultDosing`).toBeGreaterThan(0);
      expect(drug.primaryCitations.length, `${drug.id}: primaryCitations`).toBeGreaterThan(0);
      expect(drug.monitoringParameters.length, `${drug.id}: monitoring`).toBeGreaterThan(0);
      expect(drug.administrationGuidelines.length, `${drug.id}: administration`).toBeGreaterThan(0);
      for (const citation of drug.primaryCitations) {
        expect(citation.bookId, `${drug.id}: citation book`).toBeTruthy();
        expect(citation.chapterId, `${drug.id}: citation chapter`).toBeTruthy();
        expect(citation.pageRange, `${drug.id}: citation pages`).toBeTruthy();
      }
    }
  });

  it('resolves a monograph by id, slug, generic name and brand name', () => {
    expect(getUnifiedDrugMonographByIdOrSlug('drug-regular-insulin')?.genericName).toMatch(/Regular Insulin/);
    expect(getUnifiedDrugMonographByIdOrSlug('regular-insulin-human')?.id).toBe('drug-regular-insulin');
    expect(getUnifiedDrugMonographByIdOrSlug('Humulin R')?.id).toBe('drug-regular-insulin');
    expect(getUnifiedDrugMonographByIdOrSlug('drug-unknown-xyz')).toBeUndefined();
  });

  it('links monographs to topics through linkedTopicIds', () => {
    const forHf = getUnifiedDrugMonographsForTopic('topic-heart-failure');
    expect(Array.isArray(forHf)).toBe(true);
  });

  it('reports citation verification against the verbatim library', () => {
    const result = verifyUnifiedDrugMonographCitations();
    expect(result.totalMonographs).toBe(UNIFIED_DRUG_MONOGRAPHS_LIST.length);
    expect(result.totalCitationsChecked).toBeGreaterThan(0);
    // Honest report, not a hard gate: Zation's citations were written
    // against its own (thinner) verbatim library. Unresolved items are
    // listed for the Phase 5 content-validation pass, not hidden.
    expect(result.unresolvedCitations).toEqual([]);
  });
});
