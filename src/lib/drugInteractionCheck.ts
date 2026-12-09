import { DRUG_INTERACTIONS_DB } from "./mockData";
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
 */
export type InteractionCheckSource =
  | "local-seed-table"
  | "hardcoded-rule"
  | "unknown";

export interface InteractionCheckResult {
  severity: "Contraindicated" | "Major" | "Moderate" | "Unknown";
  pair: string;
  mechanism: string;
  management: string;
  /** Rating text from the local seed table entry, when the pair matched it. */
  rating?: string;
  referenceSource?: string;
  source: InteractionCheckSource;
}

export function checkDrugInteractions(
  rawDrugs: string[],
  lang: Language
): InteractionCheckResult[] {
  const drugs = rawDrugs.map((d) => d.trim().toLowerCase()).filter(Boolean);
  if (drugs.length < 2) return [];

  const results: InteractionCheckResult[] = [];

  const has = (kw1: string, kw2: string) =>
    drugs.some((d) => d.includes(kw1)) && drugs.some((d) => d.includes(kw2));

  // Match against the local preliminary seed table (DRUG_INTERACTIONS_DB).
  DRUG_INTERACTIONS_DB.forEach((dbItem) => {
    const aTokens = dbItem.drugA
      .toLowerCase()
      .split(/[()/,\s]+/)
      .filter((t) => t.length >= 3);
    const bTokens = dbItem.drugB
      .toLowerCase()
      .split(/[()/,\s]+/)
      .filter((t) => t.length >= 3);

    const matchedDrugIdxA = drugs.findIndex((d) =>
      aTokens.some((tok) => d.includes(tok) || tok.includes(d))
    );
    const matchedDrugIdxB = drugs.findIndex(
      (d, idx) =>
        idx !== matchedDrugIdxA &&
        bTokens.some((tok) => d.includes(tok) || tok.includes(d))
    );

    if (matchedDrugIdxA !== -1 && matchedDrugIdxB !== -1) {
      results.push({
        severity: dbItem.severity,
        pair: `${dbItem.drugA} + ${dbItem.drugB}`,
        mechanism: dbItem.mechanism,
        management: `${dbItem.clinicalEffect} — ${dbItem.actionRequired}`,
        rating: dbItem.stockleyRating,
        referenceSource: dbItem.referenceSource,
        source: "local-seed-table",
      });
    }
  });

  if (results.length === 0) {
    if (
      has("warfarin", "aspirin") ||
      has("warfarin", "ibuprofen") ||
      has("warfarin", "naproxen") ||
      has("warfarin", "ketorolac")
    ) {
      results.push({
        severity: "Major",
        pair: "Warfarin + NSAID / Aspirin",
        rating:
          "Avoid / Use Only with Gastroprotection & INR Monitoring",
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
        source: "hardcoded-rule",
      });
    }
    if (
      has("warfarin", "amiodarone") ||
      has("warfarin", "fluconazole") ||
      has("warfarin", "metronidazole")
    ) {
      results.push({
        severity: "Major",
        pair: "Warfarin + CYP2C9 Inhibitor (Amiodarone / Fluconazole)",
        rating: "Adjust Dose (Empiric 30–50% Warfarin Reduction) & Monitor INR",
        referenceSource:
          "Local preliminary rule (Coumarins + CYP2C9) — educational summary",
        mechanism:
          lang === "ar"
            ? "تثبيط قوي لإنزيم CYP2C9 المسؤول عن استقلاب S-Warfarin (الأكثر فعالية)، مما يؤدي إلى ارتفاع حاد في INR وخطر Supratherapeutic Anticoagulation."
            : "Potent inhibition of CYP2C9 metabolism of the active S-warfarin enantiomer, leading to supratherapeutic INR and severe bleeding risk.",
        management:
          lang === "ar"
            ? "قم بتخفيض جرعة Warfarin بنسبة 30% إلى 50% استباقياً عند بدء العلاج المرافق، مع مراقبة INR كل 3-5 أيام."
            : "Empirically reduce Warfarin dose by 30% to 50% upon initiation of the interacting agent and monitor INR closely within 3–5 days.",
        source: "hardcoded-rule",
      });
    }
    if (
      has("lisinopril", "spironolactone") ||
      has("valsartan", "spironolactone") ||
      has("sacubitril", "spironolactone")
    ) {
      results.push({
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
        source: "hardcoded-rule",
      });
    }
    if (
      has("vancomycin", "piperacillin") ||
      has("vancomycin", "gentamicin") ||
      has("vancomycin", "amikacin") ||
      has("vancomycin", "furosemide")
    ) {
      results.push({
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
        source: "hardcoded-rule",
      });
    }
    if (
      has("lisinopril", "sacubitril") ||
      has("valsartan", "sacubitril") ||
      has("ramipril", "sacubitril")
    ) {
      results.push({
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
        source: "hardcoded-rule",
      });
    }
  }

  if (results.length === 0) {
    // Unlisted pair: explicitly UNKNOWN — never "Safe", never Stockley's.
    // The pair was not found in the 14-entry local preliminary seed table;
    // that says nothing about whether the pair interacts.
    results.push({
      severity: "Unknown",
      pair: rawDrugs.filter(Boolean).join(" + "),
      referenceSource:
        "Local preliminary seed table — pair not listed (14 entries only)",
      mechanism:
        lang === "ar"
          ? "لم يتم العثور على هذا الزوج في جدول البذور المحلي الأولي (14 سجلاً فقط). عدم ظهور تنبيه لا يعني عدم وجود تداخل — فالزوج غير المدرج لم يُفحص مقابل قاعدة بيانات مرخّصة للتداخلات الدوائية."
          : "This pair was not found in the local preliminary seed table (14 entries only). 'No alert' never means 'no interaction' — an unlisted pair has not been checked against a licensed drug-interaction database.",
      management:
        lang === "ar"
          ? "تحقق من هذا الزوج في مرجع مرخّص للتداخلات الدوائية واستمر بالمراقبة السريرية؛ لا تعتبر «غير مدرج» بمعنى «آمن»."
          : "Verify this pair in a licensed drug-interaction reference and continue clinical monitoring; do not treat 'not listed' as safe.",
      source: "unknown",
    });
  }

  return results;
}
