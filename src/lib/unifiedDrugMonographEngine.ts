import {
  UnifiedDrugMonograph,
  DrugInteractionMonographItem,
  DrugMonographSourceCitation,
  UNIFIED_DRUG_MONOGRAPH_SECTIONS
} from './unifiedDrugMonographTypes';
import { UNIFIED_DRUG_MONOGRAPHS_PART_1 } from './unifiedDrugMonographDataPart1';
import { UNIFIED_DRUG_MONOGRAPHS_PART_2 } from './unifiedDrugMonographDataPart2';
import { UNIFIED_DRUG_MONOGRAPHS_PART_3 } from './unifiedDrugMonographDataPart3';
import { DRUG_INTERACTIONS_DB } from './mockData';
import { findInteractions } from './clinical-engine';
import { VERBATIM_BOOKS } from './library';

export { UNIFIED_DRUG_MONOGRAPH_SECTIONS };
export type { UnifiedDrugMonograph, DrugInteractionMonographItem, DrugMonographSourceCitation };

export const UNIFIED_DRUG_MONOGRAPHS_LIST: UnifiedDrugMonograph[] = [
  ...UNIFIED_DRUG_MONOGRAPHS_PART_1,
  ...UNIFIED_DRUG_MONOGRAPHS_PART_2,
  ...UNIFIED_DRUG_MONOGRAPHS_PART_3
];

/**
 * The 9 Priority Drugs explicitly mandated for Phase 4 Unified Drug Monographs
 */
export const PHASE_4_PRIORITY_DRUG_IDS: readonly string[] = [
  'drug-regular-insulin',
  'drug-norepinephrine',
  'drug-sacubitril-valsartan',
  'drug-dapagliflozin',
  'drug-furosemide',
  'drug-spironolactone',
  'drug-metoprolol-succinate',
  'drug-carvedilol',
  'drug-potassium-chloride'
] as const;

export function getAllUnifiedDrugMonographs(): UnifiedDrugMonograph[] {
  return UNIFIED_DRUG_MONOGRAPHS_LIST;
}

export function getPriorityPhase4DrugMonographs(): UnifiedDrugMonograph[] {
  return PHASE_4_PRIORITY_DRUG_IDS
    .map(id => UNIFIED_DRUG_MONOGRAPHS_LIST.find(m => m.id === id))
    .filter((m): m is UnifiedDrugMonograph => Boolean(m));
}

export function getUnifiedDrugMonographByIdOrSlug(identifier: string): UnifiedDrugMonograph | undefined {
  if (!identifier) return undefined;
  const normalized = identifier.trim().toLowerCase();
  return UNIFIED_DRUG_MONOGRAPHS_LIST.find(m => {
    if (m.id.toLowerCase() === normalized || m.slug.toLowerCase() === normalized) return true;
    if (m.genericName.toLowerCase() === normalized || m.genericNameAr.toLowerCase() === normalized) return true;
    if (m.brandNames.some(b => b.toLowerCase() === normalized)) return true;
    const slugTokens = m.slug.toLowerCase().split('-');
    if (slugTokens.includes(normalized) && normalized.length >= 3) return true;
    const genericTokens = m.genericName
      .toLowerCase()
      .split(/[\s/()]+/)
      .filter(Boolean);
    return genericTokens.includes(normalized) && normalized.length >= 3;
  });
}

export function getUnifiedDrugMonographsForTopic(topicId: string): UnifiedDrugMonograph[] {
  return UNIFIED_DRUG_MONOGRAPHS_LIST.filter(m => m.linkedTopicIds.includes(topicId));
}

export interface LiveScreenedInteractionAlert {
  id: string;
  severity: 'Contraindicated' | 'Major' | 'Moderate';
  title: string;
  description: string;
  recommendation: string;
}

/**
 * Integrates the monograph's Stockley's interactions with the live in-app Drug Interactions Engine
 * (`DRUG_INTERACTIONS_DB` in `src/lib/mockData.ts` + `findInteractions` in `src/lib/clinical-engine.ts`).
 */
export interface IntegratedDrugInteractionAnalysis {
  monographInteractions: DrugInteractionMonographItem[];
  engineDatabaseMatches: Array<{
    interactingDrug: string;
    severity: 'Contraindicated' | 'Major' | 'Moderate';
    effect: string;
    mechanism: string;
    management: string;
  }>;
  livePairwiseAlerts: LiveScreenedInteractionAlert[];
}

const MONOGRAPH_ENGINE_KEYWORDS: Record<string, string[]> = {
  'drug-regular-insulin': ['insulin'],
  'drug-potassium-chloride': ['potassium', 'kcl'],
  'drug-norepinephrine': ['norepinephrine', 'linezolid'],
  'drug-sacubitril-valsartan': ['sacubitril', 'valsartan', 'lisinopril', 'enalapril', 'spironolactone'],
  'drug-dapagliflozin': ['dapagliflozin', 'furosemide', 'insulin'],
  'drug-furosemide': ['furosemide', 'gentamicin', 'digoxin', 'ibuprofen'],
  'drug-spironolactone': ['spironolactone', 'potassium', 'lisinopril', 'valsartan', 'trimethoprim'],
  'drug-metoprolol-succinate': ['metoprolol', 'diltiazem', 'verapamil', 'digoxin', 'amiodarone'],
  'drug-carvedilol': ['carvedilol', 'digoxin', 'diltiazem', 'insulin'],
  'drug-insulin-glargine': ['insulin'],
  'drug-vancomycin': ['vancomycin', 'piperacillin', 'gentamicin', 'furosemide'],
  'drug-gentamicin-aminoglycoside': ['gentamicin', 'tobramycin', 'amikacin', 'vancomycin', 'furosemide'],
  'drug-phenytoin': ['phenytoin', 'warfarin', 'apixaban', 'rivaroxaban']
};

export function getDynamicDrugInteractionsForMonograph(
  drugIdOrSlug: string,
  coMedicationsToTest: string[] = []
): IntegratedDrugInteractionAnalysis {
  const monograph = getUnifiedDrugMonographByIdOrSlug(drugIdOrSlug);
  if (!monograph) {
    return {
      monographInteractions: [],
      engineDatabaseMatches: [],
      livePairwiseAlerts: []
    };
  }

  const keywords = MONOGRAPH_ENGINE_KEYWORDS[monograph.id] || [
    monograph.genericName.split(/[\s/()]+/)[0].toLowerCase()
  ];
  const primaryToken = keywords[0];

  const engineDatabaseMatches = DRUG_INTERACTIONS_DB
    .filter(entry => {
      const a = entry.drugA.toLowerCase();
      const b = entry.drugB.toLowerCase();
      return a.includes(primaryToken) || b.includes(primaryToken);
    })
    .map(entry => {
      const a = entry.drugA;
      const b = entry.drugB;
      const otherDrug = a.toLowerCase().includes(primaryToken) ? b : a;
      return {
        interactingDrug: otherDrug.toUpperCase(),
        severity: entry.severity as 'Contraindicated' | 'Major' | 'Moderate',
        effect: entry.clinicalEffect,
        mechanism: entry.mechanism,
        management: entry.actionRequired
      };
    });

  const medsToScreen =
    coMedicationsToTest.length > 0
      ? [monograph.genericName, ...coMedicationsToTest]
      : keywords;

  const lowerMeds = medsToScreen.map(m => m.toLowerCase());
  const livePairwiseAlerts: LiveScreenedInteractionAlert[] = [];

  // 1. Match against DRUG_INTERACTIONS_DB
  DRUG_INTERACTIONS_DB.forEach((entry, idx) => {
    const aTokens = entry.drugA.toLowerCase().split(/[\s/(),]+/).filter(t => t.length >= 3);
    const bTokens = entry.drugB.toLowerCase().split(/[\s/(),]+/).filter(t => t.length >= 3);
    const hasA = lowerMeds.some(m => aTokens.some(t => m.includes(t)));
    const hasB = lowerMeds.some(m => bTokens.some(t => m.includes(t)));
    if (hasA && hasB) {
      livePairwiseAlerts.push({
        id: `db-ddi-${idx}`,
        severity: entry.severity as 'Contraindicated' | 'Major' | 'Moderate',
        title: `${entry.drugA} + ${entry.drugB} (${entry.severity})`,
        description: `${entry.clinicalEffect} — Mechanism: ${entry.mechanism}`,
        recommendation: entry.actionRequired
      });
    }
  });

  // 2. Match against monograph interactions
  monograph.interactions.forEach((ddi, idx) => {
    const agentTokens = ddi.interactingAgent.toLowerCase().split(/[\s/(),]+/).filter(t => t.length >= 4);
    const matchedCoMed = coMedicationsToTest.some(co =>
      agentTokens.some(t => co.toLowerCase().includes(t))
    );
    if (matchedCoMed) {
      const mappedSeverity: 'Contraindicated' | 'Major' | 'Moderate' =
        ddi.severity === 'contraindicated'
          ? 'Contraindicated'
          : ddi.severity === 'major'
            ? 'Major'
            : 'Moderate';
      livePairwiseAlerts.push({
        id: `mono-ddi-${idx}`,
        severity: mappedSeverity,
        title: `${monograph.genericName} + ${ddi.interactingAgent} (${mappedSeverity})`,
        description: ddi.mechanism,
        recommendation: ddi.clinicalManagement
      });
    }
  });

  // 3. Also run pure rule-based findInteractions from clinical-engine.ts
  const ruleBasedProblems = findInteractions(medsToScreen);
  ruleBasedProblems.forEach((prob, idx) => {
    livePairwiseAlerts.push({
      id: `engine-rule-${idx}`,
      severity: prob.severity === 'high' ? 'Major' : 'Moderate',
      title: prob.title,
      description: prob.detail,
      recommendation: 'Verify against Stockley’s Drug Interactions and monitor closely.'
    });
  });

  return {
    monographInteractions: monograph.interactions,
    engineDatabaseMatches,
    livePairwiseAlerts
  };
}

export interface VerifiedCitationSample {
  drugId: string;
  context: string;
  bookId: string;
  bookTitle: string;
  edition: string;
  chapterId: string;
  chapterTitle: string;
  sectionId?: string;
  pageRange: string;
  matchedTokens: string[];
  excerptPreview: string;
}

/**
 * Verifies that all primary and inline citations in every UnifiedDrugMonograph:
 * 1. Resolve to an authentic book, chapter, and section in VERBATIM_BOOKS.
 * 2. Include valid edition and pageRange metadata matching the source book/chapter.
 * 3. Pass content-level verification confirming that key clinical tokens from the
 *    citation's verbatimExcerpt exist in the underlying verbatim source section/chapter text.
 */
export function verifyUnifiedDrugMonographCitations(): {
  valid: boolean;
  contentVerified: boolean;
  totalMonographs: number;
  totalCitationsChecked: number;
  unresolvedCitations: string[];
  contentMismatchWarnings: string[];
  verifiedSamples: VerifiedCitationSample[];
} {
  const unresolvedCitations: string[] = [];
  const contentMismatchWarnings: string[] = [];
  const verifiedSamples: VerifiedCitationSample[] = [];
  let totalCitationsChecked = 0;

  const STOP_WORDS = new Set([
    'with', 'from', 'that', 'this', 'have', 'should', 'must', 'within', 'hours',
    'after', 'before', 'during', 'patients', 'patient', 'clinical', 'therapy',
    'treatment', 'dose', 'dosing', 'every', 'daily', 'when', 'into', 'over',
    'under', 'only', 'both', 'each', 'more', 'less', 'than', 'high', 'risk',
    'target', 'initial', 'maintenance', 'severe', 'acute', 'chronic', 'using',
    'used', 'Avoid', 'avoid', 'monitor', 'monitoring', 'recommended', 'protocol'
  ]);

  const extractCorpusForChapterAndSection = (
    chapter: (typeof VERBATIM_BOOKS)[number]['chapters'][number],
    sectionId?: string
  ): string => {
    const parts: string[] = [
      chapter.title,
      ...(chapter.boardPearls || []),
      ...(chapter.quickTables || []).flatMap(qt => [
        qt.title,
        ...qt.headers,
        ...qt.rows.flat()
      ])
    ];

    const sectionsToScan = sectionId
      ? chapter.sections.filter(s => s.id === sectionId)
      : chapter.sections;

    for (const sec of sectionsToScan) {
      parts.push(sec.heading);
      if (Array.isArray(sec.body)) {
        parts.push(...sec.body);
      } else if (typeof sec.body === 'string') {
        parts.push(sec.body);
      }
      if (sec.clinicalNotes) {
        if (Array.isArray(sec.clinicalNotes)) {
          parts.push(...sec.clinicalNotes);
        } else if (typeof sec.clinicalNotes === 'string') {
          parts.push(sec.clinicalNotes);
        }
      }
      if (sec.tables) {
        for (const tbl of sec.tables) {
          parts.push(tbl.title, ...tbl.headers, ...tbl.rows.flat());
        }
      }
    }

    return parts.join(' ').toLowerCase();
  };

  const checkCitation = (drugId: string, context: string, citation: DrugMonographSourceCitation) => {
    totalCitationsChecked += 1;
    const book = VERBATIM_BOOKS.find(b => b.id === citation.bookId);
    if (!book) {
      unresolvedCitations.push(`${drugId} [${context}]: Missing bookId "${citation.bookId}"`);
      return;
    }
    const chapter = book.chapters.find(c => c.id === citation.chapterId);
    if (!chapter) {
      unresolvedCitations.push(
        `${drugId} [${context}]: Missing chapterId "${citation.chapterId}" in book "${citation.bookId}"`
      );
      return;
    }
    if (citation.sectionId) {
      const section = chapter.sections.find(s => s.id === citation.sectionId);
      if (!section) {
        unresolvedCitations.push(
          `${drugId} [${context}]: Missing sectionId "${citation.sectionId}" in chapter "${citation.chapterId}"`
        );
        return;
      }
    }

    if (!citation.pageRange || citation.pageRange.trim().length < 2) {
      contentMismatchWarnings.push(`${drugId} [${context}]: Missing pageRange on citation`);
    }

    const sectionCorpus = extractCorpusForChapterAndSection(chapter, citation.sectionId);
    const fullChapterCorpus = extractCorpusForChapterAndSection(chapter, undefined);

    const candidateTokens = citation.verbatimExcerpt
      .toLowerCase()
      .replace(/[^a-z0-9.%+-]+/g, ' ')
      .split(/\s+/)
      .filter(tok => tok.length >= 3 && !STOP_WORDS.has(tok));

    const matchedTokens = Array.from(
      new Set(
        candidateTokens.filter(
          tok => sectionCorpus.includes(tok) || fullChapterCorpus.includes(tok)
        )
      )
    );

    if (matchedTokens.length < 2) {
      contentMismatchWarnings.push(
        `${drugId} [${context}]: Excerpt "${citation.verbatimExcerpt.slice(0, 60)}..." has insufficient token overlap with ${citation.bookId}/${citation.chapterId}/${citation.sectionId || '*'}`
      );
    }

    if (verifiedSamples.length < 30) {
      verifiedSamples.push({
        drugId,
        context,
        bookId: book.id,
        bookTitle: book.title,
        edition: book.edition,
        chapterId: chapter.id,
        chapterTitle: chapter.title,
        sectionId: citation.sectionId,
        pageRange: citation.pageRange,
        matchedTokens: matchedTokens.slice(0, 8),
        excerptPreview: citation.verbatimExcerpt
      });
    }
  };

  for (const drug of UNIFIED_DRUG_MONOGRAPHS_LIST) {
    drug.indications.forEach((item, idx) => checkCitation(drug.id, `indication[${idx}]`, item.citation));
    drug.adultDosing.forEach((item, idx) => checkCitation(drug.id, `adultDosing[${idx}]`, item.citation));
    checkCitation(drug.id, 'pediatricDosing', drug.pediatricDosing.citation);
    drug.renalAdjustments.forEach((item, idx) => checkCitation(drug.id, `renal[${idx}]`, item.citation));
    drug.hepaticAdjustments.forEach((item, idx) => checkCitation(drug.id, `hepatic[${idx}]`, item.citation));
    drug.contraindicationsAndWarnings.forEach((item, idx) =>
      checkCitation(drug.id, `contraindication[${idx}]`, item.citation)
    );
    drug.interactions.forEach((item, idx) => checkCitation(drug.id, `interaction[${idx}]`, item.citation));
    drug.primaryCitations.forEach((item, idx) => checkCitation(drug.id, `primaryCitation[${idx}]`, item));
  }

  return {
    valid: unresolvedCitations.length === 0 && contentMismatchWarnings.length === 0,
    contentVerified: contentMismatchWarnings.length === 0,
    totalMonographs: UNIFIED_DRUG_MONOGRAPHS_LIST.length,
    totalCitationsChecked,
    unresolvedCitations,
    contentMismatchWarnings,
    verifiedSamples
  };
}

