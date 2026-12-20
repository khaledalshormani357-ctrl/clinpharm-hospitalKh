import { DRUG_INTERACTIONS_DB } from "./mockData";
import {
  findStockleyInteractions,
  type StockleyInteractionEntry,
} from "./stockleyInteractionIndex";
import type { Language } from "../types/clinical";

/**
 * Verdict logic for the multi-drug interaction checker (AlertsPanel).
 *
 * The checker screens against DRUG_INTERACTIONS_DB, a local preliminary
 * seed table of 14 educational entries. It is NOT a licensed interaction
 * database and must never be presented as Stockley's Drug Interactions.
 *
 * Safety rule (audit finding C2): a pair that matches nothing in the
 * table is reported as "Unknown — not in database". "No alert" never
 * means "no interaction" (see clinical-engine.ts), so an unlisted pair
 * must never be labelled "Safe".
 *
 * Per-pair verdicts (PR #7 review fixes, items 1–4):
 * - The five hardcoded rules ALWAYS run — they are no longer gated on
 *   `results.length === 0`, so a table match can no longer hide a rule
 *   alert for another pair.
 * - A rule matches only TWO DIFFERENT input drugs (different list
 *   entries). A single combination-product string such as
 *   "sacubitril/valsartan" can never satisfy both sides of a rule.
 * - Matching is whole-token after normalization (lowercase, split on
 *   non-letters/non-digits), with a minimum token length of 3 on BOTH
 *   sides. Substring `includes` matching is gone: inputs like "a"/"b"
 *   can no longer produce phantom alerts.
 * - Verdicts are per unordered pair: every pair with no table match
 *   AND no hardcoded-rule coverage gets its own Unknown result, so a
 *   matching pair can no longer silently hide the other pairs.
 * - Dedupe: when the table and a hardcoded rule flag the SAME pair at
 *   the SAME severity, only the table result is emitted (the table is
 *   the primary source). A rule is dropped only when EVERY pair it
 *   covers is already flagged by the table at the rule's severity;
 *   otherwise its result is emitted once and covers all its pairs.
 *
 * Clinical content of the five hardcoded rules is UNCHANGED here
 * except for review item 8: valsartan (an ARB, not an ACEi) was removed
 * from the ACEi side of the ACEi+ARNI rule, and the uniform 30–50%
 * warfarin reduction claim was removed from the CYP2C9 rule's
 * management text (reduction is now individualized, pharmacist review;
 * mechanism and rating unchanged). No drug data, doses, or guideline
 * claims were invented.
 */
export type InteractionCheckSource =
  | "stockley-2015"
  | "local-seed-table"
  | "hardcoded-rule"
  | "unknown";

export interface InteractionCheckResult {
  severity: "Contraindicated" | "Major" | "Moderate" | "Review" | "Unknown";
  pair: string;
  mechanism: string;
  management: string;
  /** Rating text from the local seed table entry, when the pair matched it. */
  rating?: string;
  referenceSource?: string;
  /**
   * Clear warning shown with the verdict. Set on every Unknown result:
   * "unknown" must never read as "safe" (Khaled, 2026-12-20).
   */
  warning?: string;
  source: InteractionCheckSource;
}

/** Minimum token length on BOTH sides of a match (review item 3). */
const MIN_TOKEN_LENGTH = 3;

/**
 * Normalize a drug string into whole tokens: lowercase, split on any
 * non-letter/non-digit run (Unicode-aware, so Arabic names work too),
 * drop tokens shorter than MIN_TOKEN_LENGTH.
 */
function tokenize(value: string): string[] {
  return value
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((t) => t.length >= MIN_TOKEN_LENGTH);
}

type DrugPair = [number, number];

function allPairs(count: number): DrugPair[] {
  const pairs: DrugPair[] = [];
  for (let i = 0; i < count; i++) {
    for (let j = i + 1; j < count; j++) {
      pairs.push([i, j]);
    }
  }
  return pairs;
}

interface HardcodedRule {
  /** Keyword pairs; a rule covers a drug pair when one keyword matches
   *  one drug's tokens and the other keyword matches the OTHER drug's
   *  tokens (two different list entries — review item 2). */
  keywordPairs: Array<[string, string]>;
  severity: "Contraindicated" | "Major" | "Moderate";
  pair: string;
  rating: string;
  referenceSource: string;
  mechanism: string;
  management: string;
}

/**
 * The five hardcoded rules — matching/dedupe logic changed per PR #9
 * (review items 1–4); clinical content changed only per review item 8
 * (valsartan removed from the ACEi+ARNI rule's ACEi side; uniform
 * 30–50% claim removed from the warfarin CYP2C9 rule's management text
 * and rating).
 */
function buildHardcodedRules(lang: Language): HardcodedRule[] {
  return [
    {
      keywordPairs: [
        ["warfarin", "aspirin"],
        ["warfarin", "ibuprofen"],
        ["warfarin", "naproxen"],
        ["warfarin", "ketorolac"],
      ],
      severity: "Major",
      pair: "Warfarin + NSAID / Aspirin",
      rating: "Avoid / Use Only with Gastroprotection & INR Monitoring",
      referenceSource:
        "Local preliminary rule (Anticoagulant Section) — educational summary",
      mechanism:
        lang === "ar"
          ? "Additive antiplatelet effect بالإضافة إلى GI mucosal irritation وتثبيط تصنيع Prostaglandins، مما يضاعف خطر Major GI Bleeding مع Anticoagulation."
          : "Additive antiplatelet effects and GI mucosal irritation significantly increase risk of major gastrointestinal bleeding.",
      management:
        lang === "ar"
          ? "تجنب الجمع (Avoid Concurrent Use) إن أمكن. إذا كان Aspirin مستطباً قلبياً، استخدم جرعة منخفضة (81 mg) مع إضافة PPI (مثل Pantoprazole) ومراقبة INR وعلامات النزيف."
          : "Avoid concurrent use if possible. If aspirin is clinically indicated, use lowest effective dose (81 mg) and add a PPI for GI protection. Monitor INR and signs of bleeding closely.",
    },
    {
      keywordPairs: [
        ["warfarin", "amiodarone"],
        ["warfarin", "fluconazole"],
        ["warfarin", "metronidazole"],
      ],
      severity: "Major",
      pair: "Warfarin + CYP2C9 Inhibitor (Amiodarone / Fluconazole)",
      rating: "Adjust Dose & Monitor INR",
      referenceSource:
        "Local preliminary rule (Coumarins + CYP2C9) — educational summary",
      mechanism:
        lang === "ar"
          ? "تثبيط قوي لإنزيم CYP2C9 المسؤول عن استقلاب S-Warfarin (الأكثر فعالية)، مما يؤدي إلى ارتفاع حاد في INR وخطر Supratherapeutic Anticoagulation."
          : "Potent inhibition of CYP2C9 metabolism of the active S-warfarin enantiomer, leading to supratherapeutic INR and severe bleeding risk.",
      management:
        lang === "ar"
          ? "يُحدَّد تخفيض جرعة Warfarin لكل مريض ولكل دواء مرافق على حدة، مع مراجعة الصيدلي، ومراقبة INR كل 3-5 أيام."
          : "Apply an individualized Warfarin dose reduction, decided with pharmacist review; monitor INR closely within 3–5 days.",
    },
    {
      keywordPairs: [
        ["lisinopril", "spironolactone"],
        ["valsartan", "spironolactone"],
        ["sacubitril", "spironolactone"],
      ],
      severity: "Major",
      pair: "RAAS Inhibitor (ACEi/ARB/ARNI) + Spironolactone (MRA)",
      rating: "Monitor Closely (Mandatory Serum K+ & SCr Checks)",
      referenceSource:
        "Local preliminary rule (RAAS + Potassium-Sparing) — educational summary",
      mechanism:
        lang === "ar"
          ? "تثبيط مزدوج لنظام Aldosterone يقلل طرح البوتاسيوم الكلوي ويرفع خطر Severe Hyperkalemia (K+ > 5.5 mEq/L) وتدهور eGFR."
          : "Additive reduction in aldosterone activity impairs renal potassium excretion, increasing the risk of life-threatening hyperkalemia.",
      management:
        lang === "ar"
          ? "تأكد أن K+ الأساسي < 5.0 mEq/L و eGFR > 30 mL/min. راقب Serum Potassium و SCr خلال 3-7 أيام من البدء أو تعديل الجرعة."
          : "Ensure baseline K+ < 5.0 mEq/L and eGFR > 30 mL/min. Monitor serum potassium and creatinine within 3–7 days of initiation or titration.",
    },
    {
      keywordPairs: [
        ["vancomycin", "piperacillin"],
        ["vancomycin", "gentamicin"],
        ["vancomycin", "amikacin"],
        ["vancomycin", "furosemide"],
      ],
      severity: "Major",
      pair: "Vancomycin + Nephrotoxic Agent (Pip/Tazo, Aminoglycoside, or Loop Diuretic)",
      rating: "Avoid Combination if Alternative Exists / Strict AUC24 TDM",
      referenceSource:
        "Local preliminary rule (Antimicrobial Nephrotoxins) — educational summary",
      mechanism:
        lang === "ar"
          ? "تأثير Synergistic Nephrotoxicity يزيد بشكل ملحوظ من احتمالية حدوث Acute Kidney Injury (AKI) مقارنة باستخدام Vancomycin بمفرده."
          : "Synergistic nephrotoxicity significantly increases the incidence of Acute Kidney Injury (AKI) compared to Vancomycin monotherapy.",
      management:
        lang === "ar"
          ? "قيّم إمكانية استبدال Piperacillin/Tazobactam بـ Cefepime أو Meropenem. طبّق بروتوكول AUC24/MIC TDM (الهدف 400–600) وراقب SCr يومياً."
          : "Consider alternative beta-lactam (e.g., Cefepime or Meropenem instead of Pip/Tazo). Perform strict AUC-guided TDM and monitor SCr daily.",
    },
    {
      keywordPairs: [
        ["lisinopril", "sacubitril"],
        ["ramipril", "sacubitril"],
      ],
      severity: "Contraindicated",
      pair: "ACEi + Sacubitril/Valsartan (ARNI)",
      rating: "Contraindicated (Do NOT Co-Administer — 36h Washout Required)",
      referenceSource:
        "Local preliminary rule (CV Section) — educational summary",
      mechanism:
        lang === "ar"
          ? "تثبيط مزدوج لإنزيم Neprilysin و ACE يؤدي إلى تراكم خطير لـ Bradykinin وخطر مرتفع جداً لحدوث Angioedema مهدد للحياة."
          : "Dual inhibition of neprilysin and ACE causes severe bradykinin accumulation and life-threatening angioedema.",
      management:
        lang === "ar"
          ? "مضاد استطباب مطلق (Absolute Contraindication). يجب الالتزام بفترة غسيل (36-hour Washout Period) على الأقل عند التحويل بين ACEi و ARNI."
          : "Strictly contraindicated. Enforce a mandatory 36-hour washout period between stopping an ACE inhibitor and starting Sacubitril/Valsartan.",
    },
  ];
}

function unknownResult(
  pair: string,
  lang: Language,
  stockleySearched = false
): InteractionCheckResult {
  // Unlisted pair: explicitly UNKNOWN — never "Safe", never Stockley's.
  // The pair was not found in the 14-entry local preliminary seed table;
  // that says nothing about whether the pair interacts.
  return {
    severity: "Unknown",
    pair,
    referenceSource: stockleySearched
      ? "Stockley's Drug Interactions Pocket Companion 2015 — no monograph heading for this pair"
      : "Local preliminary seed table — pair not listed (14 entries only)",
    mechanism:
      lang === "ar"
        ? stockleySearched
          ? "لا يوجد عنوان مونوغراف لهذا الزوج في Stockley Pocket Companion 2015 ولا في جدول البذور المحلي. عدم الوجود لا يعني الأمان — الطبعة الجيبية 2015 لا تغطي الأدوية الأحدث، وقد يرد التداخل تحت اسم فئة دوائية."
          : "لم يتم العثور على هذا الزوج في جدول البذور المحلي الأولي (14 سجلاً فقط). عدم ظهور تنبيه لا يعني عدم وجود تداخل — فالزوج غير المدرج لم يُفحص مقابل قاعدة بيانات مرخّصة للتداخلات الدوائية."
        : stockleySearched
          ? "No monograph heading for this pair exists in Stockley's Pocket Companion 2015 or the local seed table. Absence never means safe — the 2015 pocket edition cannot cover newer drugs, and an interaction may be listed under a drug-class heading."
          : "This pair was not found in the local preliminary seed table (14 entries only). 'No alert' never means 'no interaction' — an unlisted pair has not been checked against a licensed drug-interaction database.",
    management:
      lang === "ar"
        ? "تحقق من هذا الزوج في مرجع مرخّص للتداخلات الدوائية واستمر بالمراقبة السريرية؛ لا تعتبر «غير مدرج» بمعنى «آمن»."
        : "Verify this pair in a licensed drug-interaction reference and continue clinical monitoring; do not treat 'not listed' as safe.",
    warning:
      lang === "ar"
        ? "تحذير: «غير معروف» لا يعني «آمن». لم يُعثر على هذا الزوج في المرجع المفحوص، فقد يوجد تداخل لم يظهر هنا. لا تعتمد على هذه النتيجة وحدها — تحقق في مرجع تداخلات حديث ومرخّص أو راجع الصيدلي قبل القرار السريري."
        : "Warning: “Unknown” does not mean “safe”. This pair was not found in the reference searched, so an interaction may exist that is not shown here. Do not rely on this result alone — Verify in a current licensed interaction reference or ask the pharmacist before any clinical decision.",
    source: "unknown",
  };
}

export function checkDrugInteractions(
  rawDrugs: string[],
  lang: Language,
  stockleyEntries?: StockleyInteractionEntry[]
): InteractionCheckResult[] {
  const displayNames = rawDrugs.map((d) => d.trim()).filter(Boolean);
  const drugs = displayNames.map((d) => d.toLowerCase());
  if (drugs.length < 2) return [];

  const tokenSets = drugs.map((d) => new Set(tokenize(d)));
  const pairs = allPairs(drugs.length);
  const pairKey = ([i, j]: DrugPair) => `${i},${j}`;

  const results: InteractionCheckResult[] = [];

  // 1. Seed-table matches, tracked per unordered pair so a match can no
  //    longer hide other pairs, and so hardcoded rules can dedupe against it.
  //    tableSeverities: pair key -> severities the table flagged it with.
  const tableSeverities = new Map<string, Set<string>>();
  for (const dbItem of DRUG_INTERACTIONS_DB) {
    const aTokens = tokenize(dbItem.drugA);
    const bTokens = tokenize(dbItem.drugB);
    const matchedPairs = pairs.filter(
      ([i, j]) =>
        (aTokens.some((t) => tokenSets[i].has(t)) &&
          bTokens.some((t) => tokenSets[j].has(t))) ||
        (aTokens.some((t) => tokenSets[j].has(t)) &&
          bTokens.some((t) => tokenSets[i].has(t)))
    );
    if (matchedPairs.length === 0) continue;
    results.push({
      severity: dbItem.severity,
      pair: `${dbItem.drugA} + ${dbItem.drugB}`,
      mechanism: dbItem.mechanism,
      management: `${dbItem.clinicalEffect} — ${dbItem.actionRequired}`,
      rating: dbItem.stockleyRating,
      referenceSource: dbItem.referenceSource,
      source: "local-seed-table",
    });
    for (const pair of matchedPairs) {
      const key = pairKey(pair);
      if (!tableSeverities.has(key)) tableSeverities.set(key, new Set());
      tableSeverities.get(key)!.add(dbItem.severity);
    }
  }

  // 2. Hardcoded rules ALWAYS run (review item 1). Each rule is emitted
  //    once; it covers every pair its keywords match across two different
  //    list entries (review item 2). Dedupe: a rule is dropped only when
  //    EVERY pair it covers is already flagged by the table at the same
  //    severity — the table entry is the primary source for that pair.
  const ruleCovered = new Set<string>();
  for (const rule of buildHardcodedRules(lang)) {
    const coveredKeys = new Set<string>();
    for (const [kw1, kw2] of rule.keywordPairs) {
      for (const pair of pairs) {
        const [i, j] = pair;
        if (
          (tokenSets[i].has(kw1) && tokenSets[j].has(kw2)) ||
          (tokenSets[i].has(kw2) && tokenSets[j].has(kw1))
        ) {
          coveredKeys.add(pairKey(pair));
        }
      }
    }
    if (coveredKeys.size === 0) continue;
    const fullyCoveredByTable = [...coveredKeys].every((key) =>
      tableSeverities.get(key)?.has(rule.severity)
    );
    if (fullyCoveredByTable) continue;
    results.push({
      severity: rule.severity,
      pair: rule.pair,
      mechanism: rule.mechanism,
      management: rule.management,
      rating: rule.rating,
      referenceSource: rule.referenceSource,
      source: "hardcoded-rule",
    });
    for (const key of coveredKeys) ruleCovered.add(key);
  }

  // 2b. Embedded Stockley Pocket Companion 2015 monograph headings.
  //     A match means the book has a monograph for this pair; its own
  //     text and printed page are shown for pharmacist review. No
  //     severity is derived (rating symbols are images, lost in text
  //     extraction), so matched pairs are "Review", never an invented
  //     Major/Moderate.
  const stockleyCovered = new Set<string>();
  if (stockleyEntries && stockleyEntries.length > 0) {
    for (const pair of pairs) {
      const [i, j] = pair;
      const matches = findStockleyInteractions(
        stockleyEntries,
        displayNames[i],
        displayNames[j]
      );
      for (const entry of matches.slice(0, 3)) {
        results.push({
          severity: "Review",
          pair: entry.heading,
          mechanism: entry.excerpt,
          management:
            lang === "ar"
              ? "راجع نص المونوغراف كاملًا في الكتاب المضمّن قبل القرار السريري؛ لم تُستخرج درجة خطورة لأن رموز التقييم في الكتاب صور."
              : "Review the full monograph in the embedded book before any clinical decision; no severity was derived because the book's rating symbols are images.",
          rating: `Stockley Pocket Companion 2015, printed p.${entry.printedPage}`,
          referenceSource:
            "Stockley's Drug Interactions Pocket Companion 2015 (Preston, Pharmaceutical Press) — embedded vault book",
          source: "stockley-2015",
        });
      }
      if (matches.length > 0) stockleyCovered.add(pairKey(pair));
    }
  }

  // 3. Per-pair Unknown (review item 4): every pair with no table match
  //    AND no hardcoded-rule coverage gets its own Unknown result.
  for (const pair of pairs) {
    const key = pairKey(pair);
    if (tableSeverities.has(key) || ruleCovered.has(key) || stockleyCovered.has(key)) continue;
    const [i, j] = pair;
    results.push(
      unknownResult(
        `${displayNames[i]} + ${displayNames[j]}`,
        lang,
        Boolean(stockleyEntries && stockleyEntries.length > 0)
      )
    );
  }

  return results;
}
