/**
 * Phase 4 — Unified Drug Monograph Types & 12-Section Clinical Schema
 * (Lexidrug / Micromedex / AMBOSS / RxTx Reference Architecture)
 */

export type UnifiedDrugMonographSectionId =
  | 'overview'
  | 'indications'
  | 'mechanism'
  | 'adult-dosing'
  | 'pediatric-dosing'
  | 'renal-adjustment'
  | 'hepatic-adjustment'
  | 'contraindications'
  | 'drug-interactions'
  | 'monitoring'
  | 'administration'
  | 'references';

export interface DrugMonographSectionMeta {
  id: UnifiedDrugMonographSectionId;
  number: number;
  order: number;
  titleEn: string;
  titleAr: string;
}

export const UNIFIED_DRUG_MONOGRAPH_SECTIONS: DrugMonographSectionMeta[] = [
  {
    id: 'overview',
    number: 1,
    order: 1,
    titleEn: 'Drug Overview',
    titleAr: 'نظرة عامة على الدواء'
  },
  {
    id: 'indications',
    number: 2,
    order: 2,
    titleEn: 'Indications',
    titleAr: 'الاستطبابات السريرية'
  },
  {
    id: 'mechanism',
    number: 3,
    order: 3,
    titleEn: 'Mechanism',
    titleAr: 'آلية العمل والحرائك'
  },
  {
    id: 'adult-dosing',
    number: 4,
    order: 4,
    titleEn: 'Adult Dosing',
    titleAr: 'جرعات البالغين والمعايرة'
  },
  {
    id: 'pediatric-dosing',
    number: 5,
    order: 5,
    titleEn: 'Pediatric Dosing',
    titleAr: 'جرعات الأطفال'
  },
  {
    id: 'renal-adjustment',
    number: 6,
    order: 6,
    titleEn: 'Renal Adjustment',
    titleAr: 'التعديل الكلوي'
  },
  {
    id: 'hepatic-adjustment',
    number: 7,
    order: 7,
    titleEn: 'Hepatic Adjustment',
    titleAr: 'التعديل الكبدي'
  },
  {
    id: 'contraindications',
    number: 8,
    order: 8,
    titleEn: 'Contraindications',
    titleAr: 'موانع الاستعمال والتحذيرات'
  },
  {
    id: 'drug-interactions',
    number: 9,
    order: 9,
    titleEn: 'Drug Interactions',
    titleAr: 'التداخلات الدوائية'
  },
  {
    id: 'monitoring',
    number: 10,
    order: 10,
    titleEn: 'Monitoring',
    titleAr: 'المراقبة المخبرية وTDM'
  },
  {
    id: 'administration',
    number: 11,
    order: 11,
    titleEn: 'Administration',
    titleAr: 'الإعطاء والتخفيف الوريدي'
  },
  {
    id: 'references',
    number: 12,
    order: 12,
    titleEn: 'References',
    titleAr: 'المراجع المعتمدة'
  }
];

export interface DrugMonographSourceCitation {
  bookId: string;
  bookTitle: string;
  chapterId: string;
  chapterTitle: string;
  sectionId?: string;
  pageRange: string;
  evidenceGrade: string;
  verbatimExcerpt: string;
}

export interface DrugIndicationItem {
  indication: string;
  indicationAr: string;
  patientPopulation: string;
  evidenceStrength: string;
  clinicalNotes: string;
  clinicalNotesAr: string;
  citation: DrugMonographSourceCitation;
}

export interface DrugAdultDosingItem {
  id: string;
  indication: string;
  indicationAr: string;
  route: string;
  initialDose: string;
  maintenanceOrTargetDose: string;
  maxDose: string;
  titrationSchedule: string;
  titrationScheduleAr: string;
  clinicalPearl: string;
  clinicalPearlAr: string;
  citation: DrugMonographSourceCitation;
}

export interface DrugPediatricDosingBlock {
  isSupportedInSources: boolean;
  summary: string;
  summaryAr: string;
  weightBasedDose?: string;
  precautions?: string;
  precautionsAr?: string;
  citation: DrugMonographSourceCitation;
}

export interface DrugOrganAdjustmentItem {
  organSystem: 'renal' | 'hepatic';
  renalMetric?: 'CrCl (Cockcroft-Gault, mL/min)' | 'eGFR (CKD-EPI, mL/min/1.73 m²)';
  isDocumentedChildPughRule?: boolean;
  thresholdLabel: string;
  thresholdLabelAr: string;
  recommendation: string;
  recommendationAr: string;
  citation: DrugMonographSourceCitation;
}

export interface DrugContraindicationItem {
  type: 'contraindication' | 'boxed_warning' | 'precaution';
  severity: 'absolute' | 'major' | 'critical';
  title: string;
  titleAr: string;
  description: string;
  descriptionAr: string;
  clinicalAction: string;
  clinicalActionAr: string;
  citation: DrugMonographSourceCitation;
}

export interface DrugInteractionMonographItem {
  interactingAgent: string;
  interactingAgentAr: string;
  severity: 'contraindicated' | 'major' | 'moderate';
  mechanism: string;
  mechanismAr: string;
  clinicalManagement: string;
  clinicalManagementAr: string;
  citation: DrugMonographSourceCitation;
}

export interface DrugMonitoringParameterItem {
  parameter: string;
  parameterAr: string;
  frequency: string;
  targetRange: string;
  actionIfAbnormal: string;
  actionIfAbnormalAr: string;
}

export interface DrugAdministrationGuidelineItem {
  title: string;
  titleAr: string;
  instruction: string;
  instructionAr: string;
  infusionRateNote?: string;
  compatibilityNote?: string;
}

export interface UnifiedDrugMonograph {
  id: string;
  slug: string;
  genericName: string;
  genericNameAr: string;
  brandNames: string[];
  pharmacologicClass: string;
  pharmacologicClassAr: string;
  therapeuticCategory: string;
  therapeuticCategoryAr: string;
  atcCode: string;
  rxNormCui: string;
  isHighAlertMedication: boolean;
  highAlertNote?: string;
  highAlertNoteAr?: string;
  isPriorityPhase4Drug: boolean;
  overviewSummary: string;
  overviewSummaryAr: string;
  mechanismOfAction: string;
  mechanismOfActionAr: string;
  pharmacokinetics: {
    onset: string;
    peak: string;
    halfLife: string;
    metabolism: string;
    elimination: string;
  };
  indications: DrugIndicationItem[];
  adultDosing: DrugAdultDosingItem[];
  pediatricDosing: DrugPediatricDosingBlock;
  renalAdjustments: DrugOrganAdjustmentItem[];
  hepaticAdjustments: DrugOrganAdjustmentItem[];
  contraindicationsAndWarnings: DrugContraindicationItem[];
  interactions: DrugInteractionMonographItem[];
  monitoringParameters: DrugMonitoringParameterItem[];
  administrationGuidelines: DrugAdministrationGuidelineItem[];
  linkedTopicIds: string[];
  linkedCalculatorIds: string[];
  primaryCitations: DrugMonographSourceCitation[];
}
