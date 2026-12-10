export type Language = 'ar' | 'en';

export type Ward = 'ICU' | 'CCU' | 'InternalMedicine' | 'Surgery' | 'Oncology' | 'Pediatrics' | 'Nephrology';

export type PatientStatus = 'critical' | 'observation' | 'stable' | 'improving' | 'discharge_planned';

export interface Medication {
  id: string;
  name: string;
  genericName: string;
  dose: string;
  route: string;
  frequency: string;
  startDate: string;
  indication: string;
  isHighAlert?: boolean;
  requiresRenalAdjustment?: boolean;
  requiresTDM?: boolean;
  notes?: string;
}

export interface CustomLabTest {
  id: string;
  name: string;
  value: string;
  unit: string;
  referenceRange?: string;
  category?: string;
  isAbnormal?: boolean;
  date?: string;
}

export interface LabResult {
  date: string;
  // Renal & Electrolytes (Basic Metabolic Panel)
  serumCreatinine: number; // mg/dL
  bun?: number; // mg/dL
  potassium: number; // mEq/L
  sodium: number; // mEq/L
  chloride?: number; // mEq/L
  bicarbonate?: number; // mEq/L (HCO3-)
  glucose?: number; // mg/dL
  calcium?: number; // mg/dL
  magnesium?: number; // mg/dL
  phosphate?: number; // mg/dL
  crcl?: number; // mL/min
  // Hepatic Panel
  alt?: number; // U/L
  ast?: number; // U/L
  alkPhos?: number; // U/L
  bilirubin?: number; // mg/dL
  albumin?: number; // g/dL
  // Hematology & Coagulation
  wbc?: number; // x10^3/uL
  hgb?: number; // g/dL
  hct?: number; // %
  platelets?: number; // x10^3/uL
  neutrophilsPercent?: number; // %
  inr?: number;
  aptt?: number; // sec
  // Cardiac, Inflammatory & Endocrine Biomarkers
  lactate?: number; // mmol/L
  procalcitonin?: number; // ng/mL
  crp?: number; // mg/L
  troponin?: string; // ng/L or ng/mL
  bnp?: string; // pg/mL (BNP or NT-proBNP)
  hba1c?: number; // %
  tsh?: number; // mIU/L
  // Arterial Blood Gas (ABG)
  ph?: number;
  paco2?: number; // mmHg
  pao2?: number; // mmHg
  anionGap?: number; // mEq/L
  // TDM Levels
  tdmSummary?: string;
  // User-Added Custom / Specialized Laboratory Tests
  customLabs?: CustomLabTest[];
}

export interface VitalSignsRecord {
  bp: string; // e.g., "108/66 mmHg (MAP 80)"
  hr: number; // bpm
  rr: number; // breaths/min
  temp: number; // °C
  spo2: string; // e.g., "94% on 2L NC"
  painScore?: string; // e.g., "2/10"
  fluidBalance24h?: string; // e.g., "In: 1800 mL / Out: 2400 mL (Net -600 mL)"
  dryWeightKg?: number;
}

export interface ReviewOfSystemsRecord {
  constitutional: string;
  cardiovascular: string;
  respiratory: string;
  gastrointestinal: string;
  genitourinary: string;
  neurological: string;
  musculoskeletal?: string;
  endocrineSkin?: string;
}

export interface PhysicalExamRecord {
  general: string;
  heent: string;
  neckJvd: string;
  cardiovascular: string;
  chestLungs: string;
  abdomen: string;
  genitourinaryRectal?: string;
  extremities: string;
  neurological: string;
  skin: string;
}

export interface DiagnosticWorkupRecord {
  ecg: string;
  imaging: string;
  echocardiogram?: string;
  microbiologyCultures: string;
  additionalTests?: string;
}

/**
 * Schwinghammer's Pharmacotherapy Casebook (e-Casebook) Standardized Case Report Model
 */
export interface CaseReportDetails {
  historySourceAndReliability: string;
  chiefComplaint: string;
  hopHpi: string; // History of Present Illness / History of Present Condition (HOP)
  subjectiveSummary: string;
  reviewOfSystems: ReviewOfSystemsRecord;
  pastMedicalHistory: string[]; // MH / PMH
  pastSurgicalHistory: string[]; // PSH
  familyHistory: string; // FH
  socialHistory: string; // SH (tobacco, alcohol, occupation, living situation, diet)
  medicationAdherence: string;
  immunizationStatus: string;
  vitals: VitalSignsRecord;
  physicalExam: PhysicalExamRecord; // Objective PE
  diagnostics: DiagnosticWorkupRecord;
  problemListAssessment: string;
  pharmacotherapyCarePlan: string;
  monitoringParameters: string;
}

export interface Patient {
  id: string;
  mrn: string; // Medical Record Number
  name: string;
  nameEn: string;
  age: number;
  gender: 'male' | 'female';
  ward: Ward;
  room: string;
  bed: string;
  weight: number; // kg
  height: number; // cm
  allergies: string[];
  diagnoses: string[];
  admissionDate: string;
  attendingPhysician: string;
  clinicalPharmacist: string;
  activeMedications: Medication[];
  homeMedications: Medication[];
  labs: LabResult;
  status: PatientStatus;
  caseReport?: CaseReportDetails;
  /**
   * Phase 2 (H1, Model A) — per-author attribution.
   * `authorId` is the authenticated session user id of the clinician who
   * created the record; `authorName` is that clinician's display name.
   * `attendingPhysician` / `clinicalPharmacist` above remain as derived
   * display fields only — they are NOT the attribution source.
   * Optional because records created before H1 (e.g. bundled demo fixtures)
   * carry no author fields; `normalizeAuthor` resolves those to 'legacy'.
   * Every NEW record must stamp these fields (see `buildClinicalIntervention`
   * and the creation sites); never leave them blank on a new write.
   */
  authorId?: string;
  authorName?: string;
  createdAt?: string;
}

export type DRPType = 
  | 'unnecessary_drug'
  | 'needs_additional_drug'
  | 'ineffective_drug'
  | 'dosage_too_low'
  | 'dosage_too_high'
  | 'adverse_drug_reaction'
  | 'drug_interaction'
  | 'non_compliance'
  | 'route_inappropriate'
  | 'renal_dose_adjustment'
  | 'therapeutic_drug_monitoring';

export type InterventionStatus = 'pending' | 'accepted' | 'modified' | 'rejected';

export interface ClinicalIntervention {
  id: string;
  patientId: string;
  patientName: string;
  mrn: string;
  ward: Ward;
  date: string;
  drpType: DRPType;
  medicationInvolved: string;
  clinicalIssue: string;
  proposedRecommendation: string;
  rationale: string;
  severity: 'high' | 'medium' | 'low';
  /**
   * Derived display fields only. `pharmacist` is the authoring clinician's
   * display name at creation time; it is NOT the attribution source — see
   * `authorId` / `authorName` below.
   */
  pharmacist: string;
  physician: string;
  status: InterventionStatus;
  physicianFeedback?: string;
  costImpactEstimatedSAR?: number;
  resolvedAt?: string;
  referenceTitle?: string;
  referenceSourceUrl?: string;
  evidenceLevel?: string;
  /**
   * Phase 2 (H6, D5 tightened) — whether the authoring pharmacist verified
   * the ORIGINAL source behind referenceSourceUrl. Written when the
   * verification checkbox is ticked at save time; the evidence gate
   * requires it for high-severity recommendations. Pre-gate records carry
   * no value (treated as unverified).
   */
  sourceVerified?: boolean;
  /**
   * Phase 2 (H1, Model A) — per-author attribution. `authorId` is the
   * authenticated session user id of the clinician who created the
   * intervention; `authorName` is that clinician's display name.
   * Optional only for pre-H1 records (resolved to 'legacy' by
   * `normalizeAuthor`); every NEW intervention must stamp these fields.
   * `createdAt` is the full ISO timestamp of creation (`date` stays the
   * date-only display value). `updatedAt` is stamped on status changes
   * where the write path supports it.
   */
  authorId?: string;
  authorName?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ReconciliationDiscrepancy {
  id: string;
  patientId: string;
  drugName: string;
  type: 'omission' | 'commission' | 'dose_mismatch' | 'frequency_mismatch' | 'duplicate_therapy';
  homePrescription: string;
  hospitalOrder: string;
  clinicalSignificance: 'major' | 'moderate' | 'minor';
  clarificationStatus: 'resolved' | 'unresolved' | 'intentional';
  pharmacistAction: string;
  /**
   * Phase 2 (H1, Model A) — per-author attribution. Optional only for
   * pre-H1 records (resolved to 'legacy' by `normalizeAuthor`); every NEW
   * discrepancy must stamp these fields. `pharmacistAction` is the action
   * text, NOT the attribution source.
   */
  authorId?: string;
  authorName?: string;
  createdAt?: string;
}

export interface DrugInteractionAlert {
  id: string;
  drugA: string;
  drugB: string;
  severity: 'Contraindicated' | 'Major' | 'Moderate' | 'Minor';
  stockleyRating?: string;
  referenceSource?: string;
  referenceUrl?: string;
  mechanism: string;
  clinicalEffect: string;
  actionRequired: string;
}

export interface ClinicalCase {
  id: string;
  title: string;
  titleEn: string;
  ward: Ward;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  summary: string;
  patientBrief: string;
  vitalsAndLabs: string;
  currentRegimen: string[];
  question: string;
  options: {
    id: string;
    text: string;
    isCorrect: boolean;
    explanation: string;
  }[];
}

// =============================================================================
// Phase 2 (H1, Model A) — per-author attribution helpers
// =============================================================================

/**
 * Marker author id for records created before H1 attribution existed
 * (bundled demo fixtures, pre-H1 local stores). Such records are readable
 * but must never be presented as authored by any real clinician.
 */
export const LEGACY_AUTHOR_ID = 'legacy' as const;

export interface AuthorAttribution {
  authorId: string;
  authorName: string;
  createdAt: string;
  updatedAt?: string;
}

/**
 * Minimal shape of the authenticated session clinician, as returned by
 * `getSessionClinician()` in `src/lib/localAuth.ts`. Kept as a plain
 * structural type here so this module never imports the session layer.
 */
export interface SessionClinicianInput {
  userId: string;
  nameAr: string;
  nameEn: string;
}

/**
 * Resolves the attribution of a stored record. Records without author
 * fields (pre-H1 / legacy) read as `authorId: 'legacy'` and never crash;
 * `authorName` falls back to the record's legacy display name when one is
 * available (e.g. the intervention's `pharmacist` display field), else
 * 'legacy'. `createdAt` falls back to `fallbackCreatedAt` (callers pass the
 * record's own date, e.g. an intervention's `date` or a patient's
 * `admissionDate`) and finally to ''.
 */
export function normalizeAuthor(
  record: {
    authorId?: string;
    authorName?: string;
    createdAt?: string;
    updatedAt?: string;
    pharmacist?: string;
  },
  fallbackCreatedAt = ''
): AuthorAttribution {
  return {
    authorId: record.authorId || LEGACY_AUTHOR_ID,
    authorName: record.authorName || record.pharmacist || LEGACY_AUTHOR_ID,
    createdAt: record.createdAt || fallbackCreatedAt,
    updatedAt: record.updatedAt,
  };
}

/**
 * CORRECTIONS NEVER OVERWRITE (H1, Model A): a correction to a clinical
 * record is a NEW entry (a new intervention / discrepancy / handover item)
 * that references the original; the original entry is immutable history.
 * There is deliberately no `updateIntervention` / in-place edit helper in
 * this module, and no corrections table in this phase — corrections are
 * new attributed entries, so the audit trail always shows who wrote what,
 * when. (Server-side enforcement of this rule belongs to the live backend;
 * see migration 0005 and owner decision D3.)
 */
export type NewInterventionInput = Omit<
  ClinicalIntervention,
  'authorId' | 'authorName' | 'createdAt' | 'updatedAt' | 'id' | 'pharmacist'
> & { id?: string };

/**
 * Builds a new `ClinicalIntervention` stamped with the session clinician's
 * attribution. `pharmacist` is set from the clinician's Arabic display name
 * as a derived display field only — the attribution source is `authorId` /
 * `authorName`. `createdAt` is a full ISO timestamp; `date` stays the
 * date-only display value.
 *
 * @throws when `clinician` is null: a write with no authenticated session
 * MUST be refused. Never fall back to a hardcoded name or to "system admin",
 * and never invent an author name. Callers check `getSessionClinician()`
 * first and surface the refusal in the UI; this throw is the backstop.
 */
export function buildClinicalIntervention(
  input: NewInterventionInput,
  clinician: SessionClinicianInput | null
): ClinicalIntervention {
  if (!clinician) {
    throw new Error(
      'Cannot create a clinical intervention without an authenticated session clinician (H1 per-author attribution).'
    );
  }
  const now = new Date().toISOString();
  return {
    ...input,
    // Random suffix: two interventions created in the same millisecond must
    // never share an id (a pure Date.now() id collides — caught by test).
    id: input.id || `int-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    pharmacist: clinician.nameAr || clinician.nameEn,
    authorId: clinician.userId,
    authorName: clinician.nameAr || clinician.nameEn,
    createdAt: now,
  };
}
