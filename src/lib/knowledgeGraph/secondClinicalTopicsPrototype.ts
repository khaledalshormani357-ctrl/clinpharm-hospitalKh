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
  'overview_definition', 'epidemiology_risk_factors', 'pathophysiology', 'etiology_precipitants',
  'classification_diagnosis', 'clinical_presentation', 'investigations_workup', 'differential_diagnosis',
  'treatment_management', 'therapeutic_protocols', 'pharmacotherapy_dosing', 'organ_dose_adjustment',
  'monitoring_followup', 'complications', 'special_populations', 'discharge_criteria',
  'clinical_guidelines', 'references_evidence', 'related_topics', 'clinical_pearls_faqs'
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
  population: 'adults' | 'pediatrics' | 'all';
  sourceId: string;
  chapterId: string;
  sectionId: string;
  summaryEn: string;
  summaryAr: string;
};

const SPECS: TopicSpec[] = [
  {
    id: 'topic-pediatric-pharmacotherapy-safety',
    canonicalName: 'Pediatric Pharmacotherapy Safety',
    englishName: 'Neonatal and Pediatric Pharmacotherapy Safety',
    arabicName: 'سلامة العلاج الدوائي لدى حديثي الولادة والأطفال',
    slug: 'neonatal-pediatric-pharmacotherapy-safety',
    synonyms: ['Pediatric Dosing', 'Neonatal Contraindications', 'طب الأطفال', 'حديثو الولادة'],
    specialty: 'Pediatrics',
    specialtyAr: 'طب الأطفال',
    topicType: 'drug_class',
    clinicalUrgency: 'high_alert',
    population: 'pediatrics',
    sourceId: 'accp-2026-vol2',
    chapterId: 'accp-2026-v2-c11-12',
    sectionId: 'v2c11-s1',
    summaryEn: 'The source section documents high-alert neonatal and pediatric medication contraindications and weight-based safety boundaries.',
    summaryAr: 'يوثق القسم المصدر موانع الأدوية عالية الخطورة لدى حديثي الولادة والأطفال وحدود السلامة المرتبطة بالوزن.'
  },
  {
    id: 'topic-epilepsy-antiseizure-selection',
    canonicalName: 'Epilepsy Antiseizure Medication Selection',
    englishName: 'Antiseizure Medication Selection, Teratogenicity and HLA-B*1502',
    arabicName: 'اختيار مضادات الصرع والمسخية الجنينية وفحص HLA-B*1502',
    slug: 'epilepsy-antiseizure-medication-selection',
    synonyms: ['Epilepsy', 'ASM Selection', 'HLA-B*1502', 'الصرع', 'مضادات الصرع'],
    specialty: 'Neurology',
    specialtyAr: 'طب الأعصاب',
    topicType: 'disease',
    clinicalUrgency: 'urgent_inpatient',
    population: 'all',
    sourceId: 'accp-2026-vol1',
    chapterId: 'accp-2026-v1-c9',
    sectionId: 'v1c9-s1',
    summaryEn: 'The source section addresses antiseizure medication selection across seizure phenotypes, pregnancy-related teratogenicity, and HLA-B*1502 pharmacogenomics.',
    summaryAr: 'يتناول القسم المصدر اختيار مضادات الصرع حسب نمط النوبة، والمخاطر المسخية في الحمل، والفحص الجيني HLA-B*1502.'
  },
  {
    id: 'topic-migraine-pharmacotherapy',
    canonicalName: 'Migraine Pharmacotherapy',
    englishName: 'Migraine Pharmacotherapy: Triptan Contraindications, Gepants and Ditans',
    arabicName: 'العلاج الدوائي للشقيقة: موانع التريبتان وبدائل Gepants وDitans',
    slug: 'migraine-pharmacotherapy',
    synonyms: ['Migraine', 'Gepants', 'Ditans', 'الشقيقة', 'الصداع النصفي'],
    specialty: 'Neurology',
    specialtyAr: 'طب الأعصاب',
    topicType: 'disease',
    clinicalUrgency: 'urgent_inpatient',
    population: 'all',
    sourceId: 'accp-2026-vol1',
    chapterId: 'accp-2026-v1-c9',
    sectionId: 'v1c9-s2',
    summaryEn: 'The source section compares acute migraine pharmacotherapy and identifies cardiovascular situations in which triptans are contraindicated and non-vasoconstrictive alternatives are used.',
    summaryAr: 'يقارن القسم المصدر العلاج الدوائي الحاد للشقيقة ويحدد الحالات القلبية التي تُمنع فيها التريبتانات والبدائل غير المقبضة للأوعية.'
  },
  {
    id: 'topic-parkinson-motor-fluctuations',
    canonicalName: 'Parkinson Disease Motor Fluctuations',
    englishName: 'Parkinson Disease Dopaminergic Therapy and Motor Fluctuations',
    arabicName: 'علاج داء باركنسون الدوباميني وتقلبات الحركة',
    slug: 'parkinson-disease-motor-fluctuations',
    synonyms: ['Parkinson Disease', 'Wearing-Off', 'باركنسون', 'انتهاء المفعول الحركي'],
    specialty: 'Neurology',
    specialtyAr: 'طب الأعصاب',
    topicType: 'disease',
    clinicalUrgency: 'routine',
    population: 'all',
    sourceId: 'accp-2026-vol1',
    chapterId: 'accp-2026-v1-c9',
    sectionId: 'v1c9-s3',
    summaryEn: 'The source section describes dopaminergic therapy for Parkinson disease motor symptoms and medication strategies for wearing-off fluctuations.',
    summaryAr: 'يصف القسم المصدر العلاج الدوباميني للأعراض الحركية في داء باركنسون واستراتيجيات تدبير تقلبات انتهاء المفعول.'
  }
];

function sourceSection(spec: TopicSpec) {
  const chapter = getVerbatimChapterById(spec.chapterId);
  if (!chapter) throw new Error(`Missing source chapter: ${spec.chapterId}`);
  const section = chapter.sections.find(item => item.id === spec.sectionId);
  if (!section) throw new Error(`Missing source section: ${spec.sectionId}`);
  return { chapter, section };
}

function makeCitation(spec: TopicSpec, statementId: string): KnowledgeCitation {
  const { chapter, section } = sourceSection(spec);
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
    const [titleEn, titleAr] = SECTION_TITLES[sectionKey];
    const populated = sectionKey === 'overview_definition';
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
    lastReviewedAt: '2026-12-03T00:00:00Z',
    contributingSources: [spec.sourceId],
    sectionsManifest: makeSections(spec)
  };
}

function buildStatement(spec: TopicSpec): KnowledgeStatement {
  const { section } = sourceSection(spec);
  const statementId = `stmt-${spec.slug}-overview`;
  return {
    id: statementId,
    topicId: spec.id,
    sectionId: `${spec.id}:overview_definition`,
    sectionKey: 'overview_definition',
    statementOrder: 1,
    verbatimSourceText: section.body,
    statementTextEn: spec.summaryEn,
    statementTextAr: spec.summaryAr,
    generationMethod: 'verbatim_extraction',
    statementType: 'definition',
    population: spec.population,
    certainty: 'high',
    verificationStatus: 'verified_single_source',
    normalizedFingerprint: `${spec.slug}-source-scope-overview`,
    citations: [makeCitation(spec, statementId)]
  };
}

export const SECOND_CLINICAL_TOPICS: ClinicalTopic[] = SPECS.map(buildTopic);
export const SECOND_CLINICAL_STATEMENTS: KnowledgeStatement[] = SPECS.map(buildStatement);
