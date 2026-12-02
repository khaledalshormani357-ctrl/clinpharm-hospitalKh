import { getVerbatimChapterById } from '../library';
import type {
  ClinicalTopic,
  ClinicalTopicSection,
  KnowledgeCitation,
  KnowledgeStatement,
  TopicSectionKey,
  TopicType
} from '../../types/knowledgeGraph';
import type { MedicalSystemCategory } from '../library/libraryTypes';

const SECTION_KEYS: TopicSectionKey[] = [
  'overview_definition',
  'epidemiology_risk_factors',
  'pathophysiology',
  'etiology_precipitants',
  'classification_diagnosis',
  'clinical_presentation',
  'investigations_workup',
  'differential_diagnosis',
  'treatment_management',
  'therapeutic_protocols',
  'pharmacotherapy_dosing',
  'organ_dose_adjustment',
  'monitoring_followup',
  'complications',
  'special_populations',
  'discharge_criteria',
  'clinical_guidelines',
  'references_evidence',
  'related_topics',
  'clinical_pearls_faqs'
];

const SECTION_TITLES: Record<TopicSectionKey, [string, string]> = {
  overview_definition: ['1. Definition and scope', '1. التعريف والنطاق'],
  epidemiology_risk_factors: ['2. Epidemiology and risk factors', '2. الوبائيات وعوامل الخطورة'],
  pathophysiology: ['3. Pathophysiology', '3. الفيزيولوجيا المرضية'],
  etiology_precipitants: ['4. Etiology and precipitants', '4. الأسباب والمحفزات'],
  classification_diagnosis: ['5. Classification and diagnostic criteria', '5. التصنيف ومعايير التشخيص'],
  clinical_presentation: ['6. Clinical presentation', '6. المظاهر السريرية'],
  investigations_workup: ['7. Investigations and workup', '7. الفحوصات والتقييم'],
  differential_diagnosis: ['8. Differential diagnosis', '8. التشخيص التفريقي'],
  treatment_management: ['9. Treatment and clinical management', '9. العلاج والتدبير السريري'],
  therapeutic_protocols: ['10. Therapeutic protocols', '10. البروتوكولات العلاجية'],
  pharmacotherapy_dosing: ['11. Pharmacotherapy, dosing and administration', '11. الأدوية والجرعات وطريقة الإعطاء'],
  organ_dose_adjustment: ['12. Renal and hepatic dose adjustment', '12. تعديل الجرعات الكلوية والكبدية'],
  monitoring_followup: ['13. Monitoring and follow-up', '13. المراقبة والمتابعة'],
  complications: ['14. Complications', '14. المضاعفات'],
  special_populations: ['15. Special populations', '15. الحالات الخاصة'],
  discharge_criteria: ['16. Discharge and transition criteria', '16. معايير الخروج والتحويل'],
  clinical_guidelines: ['17. Clinical guidelines', '17. الإرشادات السريرية'],
  references_evidence: ['18. References and evidence', '18. المراجع والدليل العلمي'],
  related_topics: ['19. Related topics', '19. المواضيع المرتبطة'],
  clinical_pearls_faqs: ['20. Clinical pearls and FAQs', '20. اللآلئ السريرية والأسئلة الشائعة']
};

type TopicSpec = {
  id: string;
  canonicalName: string;
  englishName: string;
  arabicName: string;
  slug: string;
  synonyms: string[];
  specialty: MedicalSystemCategory;
  specialtyAr: string;
  topicType: TopicType;
  clinicalUrgency: 'emergent_icu' | 'urgent_inpatient' | 'routine' | 'high_alert';
  sourceId: string;
  chapterId: string;
  sectionId: string;
  summaryEn: string;
  summaryAr: string;
};

const SPECS: TopicSpec[] = [
  {
    id: 'topic-acute-coronary-syndromes',
    canonicalName: 'Acute Coronary Syndromes',
    englishName: 'Acute Coronary Syndromes (ACS)',
    arabicName: 'المتلازمات الإكليلية الحادة (ACS)',
    slug: 'acute-coronary-syndromes',
    synonyms: ['ACS', 'STEMI', 'NSTEMI', 'Unstable Angina', 'المتلازمة التاجية الحادة'],
    specialty: 'Cardiology',
    specialtyAr: 'أمراض القلب والشرايين',
    topicType: 'disease',
    clinicalUrgency: 'emergent_icu',
    sourceId: 'accp-2026-vol1',
    chapterId: 'accp-v1-acs',
    sectionId: 'accp-acs-sec1',
    summaryEn: 'The source section describes ACS as an acute plaque-rupture and thrombosis process that activates platelet and coagulation pathways.',
    summaryAr: 'يصف القسم المصدر المتلازمات الإكليلية الحادة كعملية حادة لتمزق اللويحة وتشكّل الخثرة مع تفعيل الصفيحات ومسارات التخثر.'
  },
  {
    id: 'topic-sepsis',
    canonicalName: 'Sepsis',
    englishName: 'Sepsis-3 and Septic Shock',
    arabicName: 'الإنتان والصدمة الإنتانية وفق Sepsis-3',
    slug: 'sepsis-3-septic-shock',
    synonyms: ['Sepsis-3', 'Septic Shock', 'الإنتان', 'الصدمة الإنتانية'],
    specialty: 'Critical Care & Infectious Disease',
    specialtyAr: 'العناية المركزة والأمراض المعدية',
    topicType: 'syndrome',
    clinicalUrgency: 'emergent_icu',
    sourceId: 'accp-2026-vol1',
    chapterId: 'accp-v1-critical-care-sepsis',
    sectionId: 'accp-sepsis-sec1',
    summaryEn: 'The source section defines the Sepsis-3 framework and explains the pathophysiologic and microvascular changes associated with sepsis and septic shock.',
    summaryAr: 'يشرح القسم المصدر إطار Sepsis-3 والتغيرات الفيزيولوجية المرضية والدورانية الدقيقة المرتبطة بالإنتان والصدمة الإنتانية.'
  },
  {
    id: 'topic-acute-kidney-injury',
    canonicalName: 'Acute Kidney Injury',
    englishName: 'Acute Kidney Injury (AKI) Staging and Differential Diagnosis',
    arabicName: 'القصور الكلوي الحاد: التصنيف والتشخيص التفريقي',
    slug: 'acute-kidney-injury-staging-differential',
    synonyms: ['AKI', 'KDIGO AKI', 'القصور الكلوي الحاد'],
    specialty: 'Nephrology & Fluids',
    specialtyAr: 'أمراض الكلى والسوائل',
    topicType: 'syndrome',
    clinicalUrgency: 'urgent_inpatient',
    sourceId: 'accp-2026-vol2',
    chapterId: 'accp-v2-nephrology-aki-ckd',
    sectionId: 'accp-neph-sec1',
    summaryEn: 'The source section presents KDIGO-oriented AKI definitions, staging concepts, and renal hemodynamic context.',
    summaryAr: 'يقدم القسم المصدر تعريفات القصور الكلوي الحاد ومفاهيم تصنيفه وفق KDIGO وسياقه الديناميكي الدموي الكلوي.'
  },
  {
    id: 'topic-cirrhosis-portal-hypertension',
    canonicalName: 'Cirrhosis and Portal Hypertension',
    englishName: 'Portal Hypertension and Cirrhosis Staging',
    arabicName: 'فرط ضغط وريد الباب وتصنيف تشمع الكبد',
    slug: 'portal-hypertension-cirrhosis-staging',
    synonyms: ['Cirrhosis', 'Portal Hypertension', 'Child-Pugh', 'MELD', 'تشمع الكبد'],
    specialty: 'Gastroenterology & Hepatology',
    specialtyAr: 'أمراض الجهاز الهضمي والكبد',
    topicType: 'disease',
    clinicalUrgency: 'urgent_inpatient',
    sourceId: 'accp-2026-vol2',
    chapterId: 'accp-v2-cirrhosis-dka',
    sectionId: 'accp-he-sec1',
    summaryEn: 'The source section covers portal-hypertension pathophysiology and the Child-Pugh and MELD frameworks used to stage cirrhosis.',
    summaryAr: 'يغطي القسم المصدر فيزيولوجيا فرط ضغط وريد الباب وإطارَي Child-Pugh وMELD المستخدمين لتصنيف تشمع الكبد.'
  },
  {
    id: 'topic-asthma',
    canonicalName: 'Asthma',
    englishName: 'Asthma: GINA Track 1 and Severe Asthma Biologics',
    arabicName: 'الربو: مسار GINA الأول والعلاجات الحيوية للربو الشديد',
    slug: 'asthma-gina-track-1',
    synonyms: ['Asthma', 'GINA Track 1', 'MART', 'الربو'],
    specialty: 'Critical Care & Infectious Disease',
    specialtyAr: 'أمراض الرئة والمناعة',
    topicType: 'disease',
    clinicalUrgency: 'urgent_inpatient',
    sourceId: 'accp-2026-vol1',
    chapterId: 'accp-2026-v1-c8',
    sectionId: 'v1c8-s1',
    summaryEn: 'The source section describes GINA Track 1 inhaled corticosteroid-formoterol maintenance-and-reliever therapy and phenotype-targeted biologics for severe asthma.',
    summaryAr: 'يصف القسم المصدر مسار GINA الأول لعلاج الربو باستخدام ICS-Formoterol كعلاج صيانة وإغاثة، والعلاجات الحيوية الموجهة للنمط الظاهري في الربو الشديد.'
  }
];

function makeCitation(spec: TopicSpec, statementId: string): KnowledgeCitation {
  const chapter = getVerbatimChapterById(spec.chapterId);
  if (!chapter) throw new Error(`Missing source chapter: ${spec.chapterId}`);
  const section = chapter.sections.find(item => item.id === spec.sectionId);
  if (!section) throw new Error(`Missing source section: ${spec.sectionId}`);
  return {
    id: `cit-${spec.slug}`,
    knowledgeStatementId: statementId,
    sourceId: spec.sourceId,
    monographChapterId: chapter.id,
    monographSectionId: section.id,
    edition: chapter.edition,
    publicationYear: 2026,
    chapterNumber: chapter.chapterNumber,
    chapterTitle: chapter.title,
    sectionReference: `Section ${section.number}: ${section.heading}`,
    pageRange: chapter.pageRange,
    verbatimExcerpt: section.body,
    sourceLocationUri: `local://ref/verbatim/${spec.sourceId}/${chapter.id}/${section.id}`,
    citationRole: 'primary_source',
    extractionMethod: 'native_text'
  };
}

function makeSections(spec: TopicSpec): ClinicalTopicSection[] {
  return SECTION_KEYS.map((sectionKey, index) => {
    const populated = sectionKey === 'overview_definition';
    const [titleEn, titleAr] = SECTION_TITLES[sectionKey];
    return {
      id: `${spec.id}:${sectionKey}`,
      topicId: spec.id,
      sectionKey,
      sectionOrder: index + 1,
      titleEn,
      titleAr,
      availabilityStatus: populated ? 'populated' : 'not_documented_in_current_sources',
      ...(populated
        ? { populatedStatementCount: 1, sourceIds: [spec.sourceId] }
        : {
            availabilityNoteEn: 'This section is not populated in the currently linked source scope; no unsupported clinical claim is added.',
            availabilityNoteAr: 'هذا القسم غير معبأ ضمن نطاق المصادر المرتبطة حاليًا؛ لم تتم إضافة معلومة سريرية غير مدعومة.',
            populatedStatementCount: 0,
            sourceIds: []
          })
    };
  });
}

function buildTopic(spec: TopicSpec): ClinicalTopic {
  return {
    id: spec.id,
    canonicalName: spec.canonicalName,
    englishName: spec.englishName,
    arabicName: spec.arabicName,
    slug: spec.slug,
    synonyms: spec.synonyms,
    searchKeywords: [...spec.synonyms, spec.englishName, spec.arabicName],
    icd10Codes: [],
    snomedCodes: [],
    topicType: spec.topicType,
    parentTopicId: null,
    hierarchyPath: [spec.specialty, spec.canonicalName],
    specialty: spec.specialty,
    specialtyAr: spec.specialtyAr,
    descriptionEn: spec.summaryEn,
    descriptionAr: spec.summaryAr,
    clinicalUrgency: spec.clinicalUrgency,
    prototypeScope: 'full_monograph',
    status: 'verified',
    lastReviewedAt: '2026-12-02T00:00:00Z',
    contributingSources: [spec.sourceId],
    sectionsManifest: makeSections(spec)
  };
}

function buildStatement(spec: TopicSpec): KnowledgeStatement {
  const sectionId = `${spec.id}:overview_definition`;
  const statementId = `stmt-${spec.slug}-overview`;
  const chapter = getVerbatimChapterById(spec.chapterId);
  const sourceSection = chapter?.sections.find(item => item.id === spec.sectionId);
  if (!sourceSection) throw new Error(`Missing source section: ${spec.chapterId}/${spec.sectionId}`);
  return {
    id: statementId,
    topicId: spec.id,
    sectionId,
    sectionKey: 'overview_definition',
    statementOrder: 1,
    verbatimSourceText: sourceSection.body,
    statementTextEn: spec.summaryEn,
    statementTextAr: spec.summaryAr,
    generationMethod: 'verbatim_extraction',
    statementType: 'definition',
    population: 'adults',
    certainty: 'high',
    verificationStatus: 'verified_single_source',
    normalizedFingerprint: `${spec.slug}-source-scope-overview`,
    citations: [makeCitation(spec, statementId)]
  };
}

export const FIRST_CLINICAL_TOPICS: ClinicalTopic[] = SPECS.map(buildTopic);
export const FIRST_CLINICAL_STATEMENTS: KnowledgeStatement[] = SPECS.map(buildStatement);
