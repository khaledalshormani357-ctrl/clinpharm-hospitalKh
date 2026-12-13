/**
 * Rule-based medication-safety screening & clinical pharmacokinetic calculations (pure functions).
 *
 * IMPORTANT — scope & limits
 *  - The rule tables below are a small, EDUCATIONAL seed set. They are NOT a
 *    substitute for a licensed interaction database (Lexicomp, Micromedex, BNF...).
 *  - "No alert" never means "no interaction". Every alert requires verification
 *    against the original source and the local protocol.
 *  - Extend the tables under pharmacist/supervisor review only.
 */
import {
  isValidEvidenceReference,
  calculateCrCl as validatedCalculateCrCl,
  childPugh as validatedChildPugh,
} from "./clinical";
import { Patient, DrugInteractionAlert } from "../types/clinical";
import { DRUG_INTERACTIONS_DB } from "./mockData";

export type Medication = {
  name: string;
  doseMg?: number;
  frequency?: string;
  route?: string;
  indication?: string;
  highAlert?: boolean;
  /** CrCl/eGFR (mL/min) below which this drug needs renal review (from your reference). */
  renalThreshold?: number;
  raw?: string;
};

export type PatientSnapshot = {
  egfr: number | null;
  allergies: string[];
  diagnoses: string[];
};

export type DrugRelatedProblem = {
  code: "INTERACTION" | "CONTRAINDICATION" | "DOSE" | "DUPLICATION" | "OMISSION" | "MONITORING";
  severity: "high" | "medium" | "low";
  title: string;
  detail: string;
  rule?: string;
};

export const VERIFY_NOTE =
  "Verify in a licensed drug reference and the local protocol before acting.";

/**
 * Shown whenever CrCl is null, so that "no renal dose adjustments" is never
 * silently read as "renal dosing is safe". Bilingual: the English phrase
 * and the Arabic phrase are both part of the warning string.
 */
export const RENAL_NOT_ASSESSED_WARNING =
  "⚠️ renal doses not assessed — CrCl could not be calculated (check age, weight, height and serum creatinine). لم تُقيَّم الجرعات الكلوية — تعذّر حساب CrCl. Check renal function before prescribing or continuing renally cleared drugs.";

// ---------------------------------------------------------------- name helpers
export function normalizeDrugName(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06ff\s/-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// ---------------------------------------------------------------- drug classes
const DRUG_CLASSES: Record<string, string[]> = {
  nsaid: [
    "ibuprofen",
    "naproxen",
    "diclofenac",
    "ketorolac",
    "indomethacin",
    "meloxicam",
    "celecoxib",
    "etoricoxib",
  ],
  vka: ["warfarin", "acenocoumarol"],
  doac: ["rivaroxaban", "apixaban", "dabigatran", "edoxaban"],
  antiplatelet: ["aspirin", "clopidogrel", "ticagrelor", "prasugrel"],
  ace_inhibitor: [
    "captopril",
    "enalapril",
    "lisinopril",
    "ramipril",
    "perindopril",
    "benazepril",
  ],
  arb: [
    "losartan",
    "valsartan",
    "candesartan",
    "irbesartan",
    "telmisartan",
    "olmesartan",
  ],
  k_sparing: ["spironolactone", "eplerenone", "amiloride", "triamterene"],
  potassium: ["potassium chloride"],
  nitrate: [
    "isosorbide mononitrate",
    "isosorbide dinitrate",
    "glyceryl trinitrate",
    "nitroglycerin",
  ],
  pde5: ["sildenafil", "tadalafil", "vardenafil"],
  ssri: [
    "fluoxetine",
    "sertraline",
    "paroxetine",
    "citalopram",
    "escitalopram",
    "fluvoxamine",
  ],
  statin: [
    "atorvastatin",
    "rosuvastatin",
    "simvastatin",
    "pravastatin",
    "lovastatin",
    "fluvastatin",
    "pitavastatin",
  ],
  glucose_lowering: [
    "metformin",
    "insulin",
    "gliclazide",
    "glimepiride",
    "glibenclamide",
    "glyburide",
    "sitagliptin",
    "linagliptin",
    "empagliflozin",
    "dapagliflozin",
    "canagliflozin",
    "liraglutide",
    "semaglutide",
    "dulaglutide",
    "pioglitazone",
  ],
  penicillin: [
    "penicillin",
    "amoxicillin",
    "ampicillin",
    "piperacillin",
    "flucloxacillin",
    "amoxicillin-clavulanate",
    "co-amoxiclav",
  ],
  sulfonamide_antibiotic: [
    "sulfamethoxazole",
    "trimethoprim-sulfamethoxazole",
    "co-trimoxazole",
    "cotrimoxazole",
  ],
  // H7: classes the allergy engine needs so class-based matching covers
  // cephalosporins, carbapenems, opioids and aspirin/NSAID sensitivity
  // instead of the old hard-coded substring checks in analyzePatientSafety.
  cephalosporin: [
    "cefazolin",
    "cephalexin",
    "cefuroxime",
    "ceftriaxone",
    "cefotaxime",
    "ceftazidime",
    "cefepime",
    "ceftaroline",
    "cefiderocol",
  ],
  carbapenem: ["meropenem", "imipenem", "ertapenem", "doripenem"],
  opioid: [
    "morphine",
    "oxycodone",
    "hydromorphone",
    "fentanyl",
    "codeine",
    "tramadol",
    "pethidine",
    "meperidine",
  ],
  nsaid_aspirin: [
    "aspirin",
    "ibuprofen",
    "naproxen",
    "diclofenac",
    "ketorolac",
    "indomethacin",
    "meloxicam",
    "celecoxib",
    "etoricoxib",
  ],
};

const DUPLICATION_CLASSES = [
  "nsaid",
  "ace_inhibitor",
  "arb",
  "ssri",
  "statin",
  "doac",
  "vka",
  "nitrate",
  "pde5",
];

const HIGH_ALERT_DEFAULT = [
  "insulin",
  "heparin",
  "enoxaparin",
  "warfarin",
  "apixaban",
  "rivaroxaban",
  "dabigatran",
  "methotrexate",
  "morphine",
  "fentanyl",
  "hydromorphone",
  "oxycodone",
  "potassium chloride",
];

const ALLERGY_ALIASES: Record<string, string[]> = {
  penicillin: ["penicillin"],
  penicillins: ["penicillin"],
  // "beta-lactam" as an allergy entry covers every beta-lactam class the
  // engine knows — previously it silently mapped to penicillins only, so a
  // cephalosporin or carbapenem order raised no alert.
  "beta-lactam": ["penicillin", "cephalosporin", "carbapenem"],
  "beta lactam": ["penicillin", "cephalosporin", "carbapenem"],
  cephalosporin: ["cephalosporin"],
  cephalosporins: ["cephalosporin"],
  carbapenem: ["carbapenem"],
  carbapenems: ["carbapenem"],
  sulfa: ["sulfonamide_antibiotic"],
  sulfonamide: ["sulfonamide_antibiotic"],
  sulfonamides: ["sulfonamide_antibiotic"],
  aspirin: ["nsaid_aspirin"],
  nsaid: ["nsaid_aspirin"],
  nsaids: ["nsaid_aspirin"],
  morphine: ["opioid"],
  opioid: ["opioid"],
  opioids: ["opioid"],
};

/** Name-boundary match: "piperacillin" must match "piperacillin-tazobactam". */
function nameMatches(normalizedName: string, member: string): boolean {
  return (
    normalizedName === member ||
    normalizedName.startsWith(`${member} `) ||
    normalizedName.startsWith(`${member}-`) ||
    normalizedName.startsWith(`${member}/`)
  );
}

export function drugClassesOf(name: string): string[] {
  const n = normalizeDrugName(name);
  return Object.entries(DRUG_CLASSES)
    .filter(([, members]) => members.some((m) => nameMatches(n, m)))
    .map(([cls]) => cls);
}

type InteractionRule = {
  id: string;
  a: string; // drug name or class:<class>
  b: string;
  severity: "high" | "medium";
  title: string;
  detail: string;
};

const INTERACTION_RULES: InteractionRule[] = [
  {
    id: "vka-nsaid",
    a: "class:vka",
    b: "class:nsaid",
    severity: "high",
    title: "Bleeding-risk interaction",
    detail: "Warfarin-type anticoagulant combined with an NSAID increases bleeding risk.",
  },
  {
    id: "doac-nsaid",
    a: "class:doac",
    b: "class:nsaid",
    severity: "high",
    title: "Bleeding-risk interaction",
    detail: "Direct oral anticoagulant combined with an NSAID increases bleeding risk.",
  },
  {
    id: "vka-antiplatelet",
    a: "class:vka",
    b: "class:antiplatelet",
    severity: "medium",
    title: "Additive bleeding risk",
    detail: "Anticoagulant plus antiplatelet therapy: confirm the indication and monitoring plan.",
  },
  {
    id: "vka-inr-up",
    a: "class:vka",
    b: "metronidazole",
    severity: "high",
    title: "INR elevation risk",
    detail: "Metronidazole can markedly increase the effect of warfarin.",
  },
  {
    id: "vka-fluconazole",
    a: "class:vka",
    b: "fluconazole",
    severity: "high",
    title: "INR elevation risk",
    detail: "Fluconazole can markedly increase the effect of warfarin.",
  },
  {
    id: "vka-cotrimoxazole",
    a: "class:vka",
    b: "class:sulfonamide_antibiotic",
    severity: "high",
    title: "INR elevation risk",
    detail: "Sulfamethoxazole-containing antibiotics can markedly increase the effect of warfarin.",
  },
  {
    id: "vka-amiodarone",
    a: "class:vka",
    b: "amiodarone",
    severity: "high",
    title: "INR elevation risk",
    detail: "Amiodarone can increase the effect of warfarin; close INR monitoring is needed.",
  },
  {
    id: "ace-arb",
    a: "class:ace_inhibitor",
    b: "class:arb",
    severity: "high",
    title: "Dual RAS blockade",
    detail: "ACE inhibitor plus ARB: risk of hyperkalaemia, hypotension and acute kidney injury.",
  },
  {
    id: "raas-ksparing",
    a: "class:ace_inhibitor",
    b: "class:k_sparing",
    severity: "medium",
    title: "Hyperkalaemia risk",
    detail: "ACE inhibitor with a potassium-sparing agent: monitor potassium and renal function.",
  },
  {
    id: "arb-ksparing",
    a: "class:arb",
    b: "class:k_sparing",
    severity: "medium",
    title: "Hyperkalaemia risk",
    detail: "ARB with a potassium-sparing agent: monitor potassium and renal function.",
  },
  {
    id: "raas-potassium",
    a: "class:ace_inhibitor",
    b: "class:potassium",
    severity: "medium",
    title: "Hyperkalaemia risk",
    detail: "ACE inhibitor with potassium supplements: monitor potassium.",
  },
  {
    id: "arb-potassium",
    a: "class:arb",
    b: "class:potassium",
    severity: "medium",
    title: "Hyperkalaemia risk",
    detail: "ARB with potassium supplements: monitor potassium.",
  },
  {
    id: "ace-nsaid",
    a: "class:ace_inhibitor",
    b: "class:nsaid",
    severity: "medium",
    title: "Renal-function risk",
    detail: "ACE inhibitor with an NSAID can reduce renal function and blunt the antihypertensive effect.",
  },
  {
    id: "arb-nsaid",
    a: "class:arb",
    b: "class:nsaid",
    severity: "medium",
    title: "Renal-function risk",
    detail: "ARB with an NSAID can reduce renal function and blunt the antihypertensive effect.",
  },
  {
    id: "nitrate-pde5",
    a: "class:nitrate",
    b: "class:pde5",
    severity: "high",
    title: "Severe hypotension (contraindicated)",
    detail: "Nitrate with a PDE-5 inhibitor is contraindicated.",
  },
  {
    id: "simva-clarithro",
    a: "simvastatin",
    b: "clarithromycin",
    severity: "high",
    title: "Rhabdomyolysis risk",
    detail: "Clarithromycin markedly raises simvastatin exposure.",
  },
  {
    id: "simva-itraconazole",
    a: "simvastatin",
    b: "itraconazole",
    severity: "high",
    title: "Rhabdomyolysis risk",
    detail: "Itraconazole markedly raises simvastatin exposure.",
  },
  {
    id: "mtx-tmp",
    a: "methotrexate",
    b: "class:sulfonamide_antibiotic",
    severity: "high",
    title: "Myelosuppression risk",
    detail: "Methotrexate with trimethoprim/sulfamethoxazole can cause severe bone-marrow suppression.",
  },
  {
    id: "linezolid-ssri",
    a: "linezolid",
    b: "class:ssri",
    severity: "high",
    title: "Serotonin syndrome risk",
    detail: "Linezolid is a weak MAO inhibitor; combining with SSRIs risks serotonin syndrome.",
  },
];

function matches(drugNames: string[], key: string): string[] {
  if (key.startsWith("class:")) {
    const members = DRUG_CLASSES[key.slice(6)] ?? [];
    return drugNames.filter((n) => members.some((m) => nameMatches(n, m)));
  }
  return drugNames.filter((n) => nameMatches(n, key));
}

export function findInteractions(medicationNames: string[]): DrugRelatedProblem[] {
  const names = Array.from(new Set(medicationNames.map(normalizeDrugName).filter(Boolean)));
  const out: DrugRelatedProblem[] = [];
  for (const rule of INTERACTION_RULES) {
    const left = matches(names, rule.a);
    const right = matches(names, rule.b);
    if (left.length && right.length) {
      out.push({
        code: "INTERACTION",
        severity: rule.severity,
        title: rule.title,
        detail: `${left[0]} + ${right[0]}: ${rule.detail} ${VERIFY_NOTE}`,
        rule: rule.id,
      });
    }
  }
  return out;
}

const severityRank = { high: 0, medium: 1, low: 2 } as const;

export function detectDrugRelatedProblems(
  medications: Medication[],
  patient: PatientSnapshot
): DrugRelatedProblem[] {
  const problems: DrugRelatedProblem[] = [];
  const named = medications.filter((m) => normalizeDrugName(m.name));
  const names = named.map((m) => normalizeDrugName(m.name));

  problems.push(...findInteractions(names));

  // Exact duplicates (reported once per drug) and same-class duplication.
  const counts = new Map<string, number>();
  names.forEach((n) => counts.set(n, (counts.get(n) ?? 0) + 1));
  counts.forEach((count, name) => {
    if (count > 1) {
      problems.push({
        code: "DUPLICATION",
        severity: "medium",
        title: "Therapeutic duplication",
        detail: `${name} is listed ${count} times. Confirm whether this is intended.`,
        rule: "duplicate-drug",
      });
    }
  });

  for (const cls of DUPLICATION_CLASSES) {
    const members = Array.from(new Set(matches(names, `class:${cls}`)));
    if (members.length > 1) {
      problems.push({
        code: "DUPLICATION",
        severity: "medium",
        title: "Same-class duplication",
        detail: `Multiple agents from the same class (${cls.replace("_", " ")}): ${members.join(", ")}.`,
        rule: `class-duplication-${cls}`,
      });
    }
  }

  // Renal review — only for drugs that carry an explicit threshold from the user's reference.
  const withThreshold = named.filter((m) => m.renalThreshold !== undefined);
  if (withThreshold.length > 0 && patient.egfr === null) {
    problems.push({
      code: "MONITORING",
      severity: "medium",
      title: "Renal function unknown",
      detail: `Renal function is needed to review: ${withThreshold.map((m) => m.name).join(", ")}.`,
      rule: "renal-unknown",
    });
  } else if (patient.egfr !== null) {
    withThreshold
      .filter((m) => patient.egfr! < (m.renalThreshold ?? 0))
      .forEach((m) =>
        problems.push({
          code: "DOSE",
          severity: "high",
          title: "Renal dose review",
          detail: `${m.name}: kidney function (${patient.egfr} mL/min) is below the review threshold (${m.renalThreshold}). Check the drug-specific dosing reference.`,
          rule: "renal-threshold",
        })
      );
  }

  // High-alert medications.
  named
    .filter(
      (m) =>
        m.highAlert ||
        HIGH_ALERT_DEFAULT.some(
          (h) =>
            normalizeDrugName(m.name) === h || normalizeDrugName(m.name).startsWith(`${h} `)
        )
    )
    .forEach((m) =>
      problems.push({
        code: "MONITORING",
        severity: "high",
        title: "High-alert medication",
        detail: `${m.name} requires independent verification and explicit monitoring parameters.`,
        rule: "high-alert",
      })
    );

  // Allergies: exact name or class (cross-reactivity is NOT evaluated here;
  // analyzePatientSafety adds the penicillin/cephalosporin notice).
  for (const rawAllergy of patient.allergies) {
    const allergy = normalizeDrugName(rawAllergy);
    if (!allergy || ["nkda", "none", "no known allergies", "nka"].includes(allergy)) continue;
    const classes =
      ALLERGY_ALIASES[allergy] ?? (DRUG_CLASSES[allergy] ? [allergy] : undefined);
    const hits = names.filter(
      (n) =>
        nameMatches(n, allergy) ||
        (classes?.some((cls) => matches([n], `class:${cls}`).length > 0) ?? false)
    );
    if (hits.length > 0) {
      for (const hit of hits) {
        problems.push({
          code: "CONTRAINDICATION",
          severity: "high",
          title: "Allergy conflict",
          detail: `${hit} matches the documented allergy "${rawAllergy.trim()}". Reconcile before dispensing/administration.`,
          rule: "allergy-match",
        });
      }
    } else if (!classes) {
      // Unknown allergen: the engine cannot classify it, so it must say so
      // instead of silently reporting no allergy problem (unknown ≠ safe).
      problems.push({
        code: "MONITORING",
        severity: "medium",
        title: "Allergy not recognised by class engine",
        detail: `Documented allergy "${rawAllergy.trim()}" is not in the allergy class table and matched no prescribed drug by name. Verify manually against every order — absence of an alert here is not evidence of safety.`,
        rule: "allergy-unknown",
      });
    }
  }

  // Omission: diabetes without any glucose-lowering therapy.
  const hasDiabetes = patient.diagnoses.some((d) => /diabet|سكري|سكر/i.test(d));
  if (hasDiabetes && matches(names, "class:glucose_lowering").length === 0) {
    problems.push({
      code: "OMISSION",
      severity: "medium",
      title: "Untreated indication",
      detail:
        "Diabetes is documented without an obvious glucose-lowering therapy; verify intent and contraindications.",
      rule: "diabetes-omission",
    });
  }

  return problems.sort((a, b) => severityRank[a.severity] - severityRank[b.severity]);
}

// ---------------------------------------------------------------- evidence & documentation
export function evidenceGate(
  sourceUrl: string | undefined,
  evidenceLevel: string | undefined
) {
  return isValidEvidenceReference(sourceUrl, evidenceLevel);
}

export const EVIDENCE_LEVELS = [
  "Guideline / consensus statement",
  "Systematic review / meta-analysis",
  "Randomised controlled trial",
  "Cohort / case-control study",
  "Case series / expert opinion",
  "Regulatory label / safety communication",
] as const;

export type SoapInput = {
  subjective: string;
  objective: string;
  assessment: string;
  plan: string;
  source?: string;
};

export function missingSoapSections(input: SoapInput): string[] {
  const missing: string[] = [];
  if (!input.subjective.trim()) missing.push("Subjective");
  if (!input.objective.trim()) missing.push("Objective");
  if (!input.assessment.trim()) missing.push("Assessment");
  if (!input.plan.trim()) missing.push("Plan");
  return missing;
}

export function buildSoapNote(input: SoapInput) {
  return [
    `S: ${input.subjective.trim()}`,
    `O: ${input.objective.trim()}`,
    `A: ${input.assessment.trim()}`,
    `P: ${input.plan.trim()}`,
    input.source?.trim()
      ? `Evidence: ${input.source.trim()}`
      : "Evidence: Insufficient evidence / source not available.",
  ].join("\n\n");
}

// ---------------------------------------------------------------- medication lists
const FREQUENCY =
  /\b(q\d{1,2}h|qd|od|bid|bd|tid|tds|qid|qds|prn|stat|daily|nightly|weekly|once daily|twice daily|every \d+ hours?)\b/i;
const ROUTES = new Set(["po", "iv", "im", "sc", "sq", "sl", "pr", "inh", "top"]);

/** Parses free text such as "metformin 500 mg BID" (one drug per line or ';'). */
export function parseMedicationList(text: string): Medication[] {
  return text
    .split(/[\n;]+/)
    .map((line) => line.replace(/^[\s\-•*\d.)]+(?=[A-Za-z\u0600-\u06ff])/, "").trim())
    .filter(Boolean)
    .map((raw) => {
      const dose = raw.match(/(\d+(?:\.\d+)?)\s*(mg|mcg|µg|ug|g)\b/i);
      const freq = raw.match(FREQUENCY);
      let doseMg: number | undefined;
      if (dose) {
        const value = parseFloat(dose[1]);
        const unit = dose[2].toLowerCase();
        doseMg = unit === "g" ? value * 1000 : unit === "mg" ? value : value / 1000;
      }
      const stop = raw.search(
        /\d|\b(q\d|qd|od|bid|bd|tid|tds|qid|qds|prn|stat|daily|nightly|weekly|once|twice|every)\b/i
      );
      const head = (stop === -1 ? raw : raw.slice(0, stop)).trim().split(/\s+/);
      const route = head.find((token) => ROUTES.has(token.toLowerCase()))?.toLowerCase();
      const name =
        head
          .filter((token) => !ROUTES.has(token.toLowerCase()))
          .join(" ")
          .trim() || raw;
      return { name, doseMg, frequency: freq?.[0]?.toLowerCase(), route, raw };
    });
}

export type ReconciledPair = {
  home: Medication;
  inpatient: Medication;
  doseChanged: boolean;
  frequencyChanged: boolean;
};

export function reconcileMedications(home: Medication[], inpatient: Medication[]) {
  const key = (m: Medication) => normalizeDrugName(m.name);
  const homeByName = new Map(home.map((m) => [key(m), m]));
  const inpatientByName = new Map(inpatient.map((m) => [key(m), m]));
  const continued: ReconciledPair[] = inpatient
    .filter((m) => homeByName.has(key(m)))
    .map((m) => {
      const h = homeByName.get(key(m))!;
      return {
        home: h,
        inpatient: m,
        doseChanged:
          h.doseMg !== undefined && m.doseMg !== undefined && h.doseMg !== m.doseMg,
        frequencyChanged:
          !!h.frequency && !!m.frequency && h.frequency !== m.frequency,
      };
    });
  return {
    continued,
    omitted: home.filter((m) => !inpatientByName.has(key(m))),
    newTherapy: inpatient.filter((m) => !homeByName.has(key(m))),
  };
}

export function recordCalculation(
  history: Array<{ type: string; value: string; timestamp: number }>,
  type: string,
  value: string
) {
  return [{ type, value, timestamp: Date.now() }, ...history].slice(0, 20);
}

// ============================================================================
// Inpatient Pharmacokinetics & Extended Clinical Engine
// ============================================================================
export interface PatientSafetyReport {
  criticalAlerts: string[];
  warnings: string[];
  interactions: DrugInteractionAlert[];
  renalAdjustments: { drug: string; currentDose: string; recommendedAdjustment: string }[];
  highAlertDrugs: string[];
  allergyWarnings: string[];
  /**
   * True when CrCl could not be calculated (e.g. patient under 18 or
   * implausible data). In that case `renalAdjustments` is empty because
   * nothing was assessed — NOT because renal dosing is safe — and
   * `warnings` carries RENAL_NOT_ASSESSED_WARNING. Renderers must show
   * the warning wherever renal dosing output would have appeared instead
   * of the "no adjustment needed" message.
   */
  renalNotAssessed: boolean;
}

/**
 * Ideal body weight (Devine), kg.
 * Returns `null` for implausible height (non-finite, <= 0, or > 250 cm) instead
 * of clamping a nonsense height into a plausible-looking weight. Short stature
 * below 60 in still floors at the Devine base weight, as before.
 */
export function calculateIBW(heightCm: number, gender: "male" | "female"): number | null {
  if (!Number.isFinite(heightCm) || heightCm <= 0 || heightCm > 250) return null;
  const heightInches = heightCm / 2.54;
  const inchesOver5ft = Math.max(0, heightInches - 60);
  return gender === "male" ? 50 + 2.3 * inchesOver5ft : 45.5 + 2.3 * inchesOver5ft;
}

export function calculateDosingWeight(
  weightKg: number,
  heightCm: number,
  gender: "male" | "female"
): {
  weightUsed: number;
  type: "Actual" | "IBW" | "Adjusted (ABW)";
  ibw: number;
} | null {
  if (!Number.isFinite(weightKg) || weightKg <= 0) return null;
  const ibw = calculateIBW(heightCm, gender);
  if (ibw === null) return null;
  if (weightKg < ibw) {
    return { weightUsed: weightKg, type: "Actual", ibw };
  } else if (weightKg > 1.2 * ibw) {
    const abw = ibw + 0.4 * (weightKg - ibw);
    return { weightUsed: abw, type: "Adjusted (ABW)", ibw };
  } else {
    return { weightUsed: weightKg, type: "Actual", ibw };
  }
}

/**
 * Cockcroft–Gault creatinine clearance (mL/min).
 *
 * Single source of truth for the CrCl VALUE: the validated
 * `calculateCrCl` in `clinical.ts` (actual body weight, integer-rounded).
 * The engine used to recompute CrCl itself from the dosing weight
 * (IBW/adjusted weight) rounded to 1 decimal, so the calculator and the
 * renal/vancomycin alerts could show two different numbers for the same
 * patient (e.g. 68 y, 78 kg, SCr 2.4: validated 33 vs engine 32.5; obese
 * 60 y, 120 kg, SCr 1.0: validated 133 vs engine 97.3). The dosing
 * weight is NO LONGER an input to CrCl — `dosingWeightUsed`/`weightType`
 * now report the actual weight that CrCl was computed from, and `ibw` is
 * returned alongside it for display only.
 *
 * Validation is the validated function's (adults 18–120 y, weight
 * <= 400 kg, SCr <= 30 mg/dL, sex mandatory); an implausible height
 * still yields `null`, because this function also returns the IBW and
 * must never return a partial result for invalid input.
 */
export function calculateCrCl(
  age: number,
  weightKg: number,
  heightCm: number,
  gender: "male" | "female",
  serumCr: number
): { crcl: number; dosingWeightUsed: number; weightType: string; ibw: number } | null {
  const validated = validatedCalculateCrCl(age, weightKg, serumCr, gender);
  if (validated === null) return null;
  const dosing = calculateDosingWeight(weightKg, heightCm, gender);
  if (dosing === null) return null;
  return {
    crcl: validated,
    dosingWeightUsed: Math.round(weightKg * 10) / 10,
    weightType: "Actual",
    ibw: Math.round(dosing.ibw * 10) / 10,
  };
}

/**
 * Vancomycin AUC24/MIC-guided maintenance regimen.
 * Returns `null` when the underlying CrCl is not computable (implausible
 * age/weight/height/SCr) or the target AUC is not a positive finite number —
 * never a regimen derived from a toxic CrCl (previously: SCr 0 → "500 mg IV
 * every 48 hours" with estimated AUC 1041, above the 400–600 target).
 */
export function calculateVancomycinDosing(
  age: number,
  weightKg: number,
  heightCm: number,
  gender: "male" | "female",
  serumCr: number,
  targetAucMic: number = 400
): {
  crcl: number;
  ke: number;
  halfLife: number;
  clearanceLHr: number;
  recommendedRegimen: string;
  estimatedAUC: number;
  troughRangeGoal: string;
} | null {
  const crclResult = calculateCrCl(age, weightKg, heightCm, gender, serumCr);
  if (crclResult === null) return null;
  if (!Number.isFinite(targetAucMic) || targetAucMic <= 0) return null;
  const { crcl } = crclResult;
  const ke = 0.00083 * crcl + 0.0044;
  const halfLife = Math.log(2) / ke;
  const vd = 0.7 * weightKg;
  const clearanceLHr = ke * vd;
  const estimatedDailyDose = targetAucMic * clearanceLHr;

  let intervalHours = 12;
  if (crcl >= 90) intervalHours = 8;
  else if (crcl >= 50) intervalHours = 12;
  else if (crcl >= 30) intervalHours = 24;
  else if (crcl >= 15) intervalHours = 36;
  else intervalHours = 48;

  const dosesPerDay = 24 / intervalHours;
  const singleDose = Math.round(estimatedDailyDose / dosesPerDay / 250) * 250;
  const practicalDose = Math.max(500, Math.min(2000, singleDose));

  return {
    crcl,
    ke: Math.round(ke * 10000) / 10000,
    halfLife: Math.round(halfLife * 10) / 10,
    clearanceLHr: Math.round(clearanceLHr * 100) / 100,
    recommendedRegimen: `${practicalDose} mg IV every ${intervalHours} hours`,
    estimatedAUC: Math.round((practicalDose * dosesPerDay) / clearanceLHr),
    troughRangeGoal:
      crcl < 30 ? "10 - 15 mcg/mL" : "15 - 20 mcg/mL (for severe MRSA/HAP)",
  };
}

/**
 * Child-Pugh score/class. Scoring is delegated to the validated `childPugh`
 * in `clinical.ts` (single source of truth for the 5–15 score and A/B/C
 * thresholds); returns `null` for implausible inputs (e.g. negative
 * bilirubin/albumin/INR) instead of a class with a dose recommendation
 * (previously: (−1,−1,−1) → Class B, score 7). The mortality and dosing
 * strings below are unchanged, keyed by the validated class.
 */
export function calculateChildPugh(
  bilirubin: number,
  albumin: number,
  inr: number,
  ascites: "none" | "mild" | "moderate_severe",
  encephalopathy: "none" | "grade_1_2" | "grade_3_4"
): {
  score: number;
  classGrade: "A" | "B" | "C";
  mortality1Year: string;
  doseRecommendation: string;
} | null {
  const validated = validatedChildPugh({
    bilirubinMgDl: bilirubin,
    albuminGdl: albumin,
    inr,
    ascites: ascites === "moderate_severe" ? "moderate-severe" : ascites,
    encephalopathy:
      encephalopathy === "grade_1_2"
        ? "grade1-2"
        : encephalopathy === "grade_3_4"
        ? "grade3-4"
        : encephalopathy,
  });
  if (validated === null) return null;
  const score = validated.score;

  if (score <= 6) {
    return {
      score,
      classGrade: "A",
      mortality1Year: "100% 1-year survival (Mild impairment)",
      doseRecommendation:
        "No universal hepatic dose reduction applies. Check the drug-specific hepatic dosing in the drug reference before prescribing.",
    };
  } else if (score <= 9) {
    return {
      score,
      classGrade: "B",
      mortality1Year: "80% 1-year survival (Moderate impairment)",
      doseRecommendation:
        "No universal percentage reduction applies in Child-Pugh B. Use the drug-specific hepatic dose factor from the drug reference (high first-pass drugs are affected most); avoid sedatives and hepatotoxins.",
    };
  } else {
    return {
      score,
      classGrade: "C",
      mortality1Year: "45% 1-year survival (Severe hepatic dysfunction)",
      doseRecommendation:
        "No universal percentage reduction applies in Child-Pugh C. Many hepatically cleared drugs need major drug-specific reduction or avoidance — check the drug reference for each agent; strict TDM where applicable.",
    };
  }
}

export const OPIOID_EQUIVALENTS = {
  Morphine_IV: 10,
  Morphine_Oral: 30,
  Hydromorphone_IV: 1.5,
  Hydromorphone_Oral: 7.5,
  Fentanyl_IV_mcg: 100,
  Oxycodone_Oral: 20,
  Tramadol_Oral: 150,
};

export function convertOpioid(
  fromDrug: keyof typeof OPIOID_EQUIVALENTS,
  fromDose: number,
  toDrug: keyof typeof OPIOID_EQUIVALENTS,
  incompleteCrossTolerancePercent: number = 25
): { equivalentDose: number; adjustedForTolerance: number } {
  const mme =
    (fromDose / OPIOID_EQUIVALENTS[fromDrug]) * OPIOID_EQUIVALENTS.Morphine_Oral;
  const targetRaw =
    (mme / OPIOID_EQUIVALENTS.Morphine_Oral) * OPIOID_EQUIVALENTS[toDrug];
  const adjusted = targetRaw * (1 - incompleteCrossTolerancePercent / 100);
  return {
    equivalentDose: Math.round(targetRaw * 10) / 10,
    adjustedForTolerance: Math.round(adjusted * 10) / 10,
  };
}

/**
 * H8: the one CrCl value for a patient — always derived from the validated
 * Cockcroft–Gault function, never read from a stored labs.crcl that can
 * contradict the inputs. Returns null for implausible inputs (unknown,
 * never a fabricated number).
 */
export function patientCrCl(patient: Patient): number | null {
  const result = calculateCrCl(
    patient.age,
    patient.weight,
    patient.height,
    patient.gender,
    patient.labs.serumCreatinine
  );
  return result === null ? null : result.crcl;
}

export function analyzePatientSafety(patient: Patient): PatientSafetyReport {
  const criticalAlerts: string[] = [];
  const warnings: string[] = [];
  const foundInteractions: DrugInteractionAlert[] = [];
  const renalAdjustments: {
    drug: string;
    currentDose: string;
    recommendedAdjustment: string;
  }[] = [];
  const highAlertDrugs: string[] = [];
  const allergyWarnings: string[] = [];

  const meds = patient.activeMedications;
  // CrCl may be null for implausible patient data; renal adjustments are only
  // generated when a valid CrCl exists — never from a toxic/unknown value.
  const crclResult = calculateCrCl(
    patient.age,
    patient.weight,
    patient.height,
    patient.gender,
    patient.labs.serumCreatinine
  );
  const crcl = crclResult === null ? null : crclResult.crcl;
  // CrCl null means renal dosing was NOT assessed (not "no adjustment
  // needed"): say so explicitly, so the empty renalAdjustments list below
  // is never read as safety. This also covers the metformin
  // contraindication check, which is skipped when CrCl is unknown.
  const renalNotAssessed = crcl === null;
  if (renalNotAssessed) {
    warnings.push(RENAL_NOT_ASSESSED_WARNING);
  }

  // H7: allergy alerts come from the class-based engine
  // (detectDrugRelatedProblems) — the old hard-coded substring checks here
  // missed piperacillin, sulfa and cephalosporin allergy entries and could
  // contradict the engine. One engine, one set of alerts.
  const allergyProblems = detectDrugRelatedProblems(
    meds.map((med) => ({ name: `${med.genericName} ${med.name}` })),
    {
      egfr: crcl,
      allergies: patient.allergies,
      diagnoses: patient.diagnoses ?? [],
    }
  ).filter((pr) => pr.rule === "allergy-match" || pr.rule === "allergy-unknown");
  for (const problem of allergyProblems) {
    if (problem.rule === "allergy-match") {
      allergyWarnings.push(`⚠️ Allergy Alert: ${problem.detail}`);
    } else {
      warnings.push(`⚠️ ${problem.title}: ${problem.detail}`);
    }
  }
  // Penicillin ↔ cephalosporin cross-reactivity notice (not a direct class
  // match): kept as an explicit warning so the reaction type is checked.
  const allergyText = patient.allergies.map((a) => normalizeDrugName(a));
  const hasPenicillinAllergy = allergyText.some(
    (a) => a.includes("penicillin") || a === "beta-lactam" || a === "beta lactam"
  );
  const hasCephalosporinAllergy = allergyText.some((a) => a.includes("cephalosporin"));
  if (hasPenicillinAllergy && !allergyText.some((a) => a.startsWith("beta"))) {
    meds
      .filter((med) =>
        drugClassesOf(`${med.genericName} ${med.name}`).includes("cephalosporin")
      )
      .forEach((med) => {
        warnings.push(
          `Beta-Lactam Cross-Reactivity Notice: حساسية Penicillin مع وصف Cephalosporin (${med.name}) — تحقق من نوع التفاعل السابق (IgE Anaphylaxis vs Delayed Rash).`
        );
      });
  }
  if (hasCephalosporinAllergy) {
    meds
      .filter((med) =>
        drugClassesOf(`${med.genericName} ${med.name}`).includes("penicillin")
      )
      .forEach((med) => {
        warnings.push(
          `Beta-Lactam Cross-Reactivity Notice: حساسية Cephalosporin مع وصف Penicillin (${med.name}) — تحقق من نوع التفاعل السابق (IgE Anaphylaxis vs Delayed Rash).`
        );
      });
  }

  meds.forEach((med) => {
    const lowerName = (med.name + " " + med.genericName).toLowerCase();
    if (crcl !== null && crcl < 50) {
      if (lowerName.includes("vancomycin")) {
        renalAdjustments.push({
          drug: med.name,
          currentDose: med.frequency,
          recommendedAdjustment:
            crcl < 30
              ? "Renal Dose Adjustment (CrCl < 30 mL/min): مباعدة الـ Dosing Interval إلى 1000 mg IV q24h–q48h مع سحب Trough / Bayesian AUC24/MIC TDM قبل الجرعة التالية."
              : "Renal Dose Adjustment (CrCl 30–50 mL/min): تعديل الـ Interval إلى q12h–q24h مع مراقبة AUC24/MIC (400–600 mg·h/L).",
        });
      }
      if (lowerName.includes("meropenem")) {
        renalAdjustments.push({
          drug: med.name,
          currentDose: `${med.dose} ${med.frequency}`,
          recommendedAdjustment:
            crcl < 30
              ? "Renal Dose Adjustment (CrCl < 30 mL/min): تخفيض الجرعة إلى 500 mg IV q12h عبر 3-hour Extended Infusion."
              : "Renal Dose Adjustment (CrCl 30–50 mL/min): تعديل الجرعة إلى 1000 mg IV q12h عبر Extended Infusion.",
        });
      }
      if (lowerName.includes("enoxaparin") || lowerName.includes("clexane")) {
        renalAdjustments.push({
          drug: med.name,
          currentDose: `${med.dose} ${med.frequency}`,
          recommendedAdjustment:
            crcl < 30
              ? "Renal Dose Adjustment (CrCl < 30 mL/min): تخفيض VTE Prophylaxis إلى Enoxaparin 30 mg SC q24h أو التحويل إلى Unfractionated Heparin (UFH) SC."
              : "Renal Precaution (CrCl 30–50 mL/min): مراقبة علامات النزيف وتراكم Anti-Xa عند استخدام الجرعات العلاجية.",
        });
      }
      if (lowerName.includes("metformin") && crcl < 30) {
        criticalAlerts.push(
          `⚠️ Absolute Contraindication: دواء Metformin مضاد استطباب عند CrCl < 30 mL/min لخطر Metformin-Associated Lactic Acidosis (MALA).`
        );
      }
    }
  });

  meds.forEach((med) => {
    if (med.isHighAlert) {
      highAlertDrugs.push(`${med.name} (${med.indication})`);
    }
  });

  const drugNames = meds.map((m) => (m.genericName + " " + m.name).toLowerCase());
  patient.homeMedications.forEach((hm) => {
    drugNames.push((hm.genericName + " " + hm.name).toLowerCase());
  });

  DRUG_INTERACTIONS_DB.forEach((interaction) => {
    const hasA = drugNames.some((d) => d.includes(interaction.drugA.toLowerCase()));
    const hasB = drugNames.some((d) => d.includes(interaction.drugB.toLowerCase()));
    if (hasA && hasB) {
      foundInteractions.push({
        id: `ddi-${interaction.drugA}-${interaction.drugB}`,
        drugA: interaction.drugA,
        drugB: interaction.drugB,
        severity: interaction.severity,
        stockleyRating: interaction.stockleyRating,
        referenceSource: interaction.referenceSource,
        referenceUrl: interaction.referenceUrl,
        mechanism: interaction.mechanism,
        clinicalEffect: interaction.clinicalEffect,
        actionRequired: interaction.actionRequired,
      });
      if (
        interaction.severity === "Major" ||
        interaction.severity === "Contraindicated"
      ) {
        criticalAlerts.push(
          `⚠️ Critical Drug Interaction (${interaction.severity}): ${interaction.drugA} + ${interaction.drugB} — ${interaction.clinicalEffect}`
        );
      }
    }
  });

  return {
    criticalAlerts,
    warnings,
    interactions: foundInteractions,
    renalAdjustments,
    highAlertDrugs,
    allergyWarnings,
    renalNotAssessed,
  };
}
