import { getVerbatimChapterById } from '../library';
import type { ClinicalTopic, ClinicalTopicSection, KnowledgeCitation, KnowledgeStatement, TopicSectionKey, TopicType } from '../../types/knowledgeGraph';
import type { MedicalSystemCategory } from '../library/libraryTypes';

const KEYS: TopicSectionKey[] = [
  'overview_definition', 'epidemiology_risk_factors', 'pathophysiology', 'etiology_precipitants',
  'classification_diagnosis', 'clinical_presentation', 'investigations_workup', 'differential_diagnosis',
  'treatment_management', 'therapeutic_protocols', 'pharmacotherapy_dosing', 'organ_dose_adjustment',
  'monitoring_followup', 'complications', 'special_populations', 'discharge_criteria',
  'clinical_guidelines', 'references_evidence', 'related_topics', 'clinical_pearls_faqs'
];

const TITLES: Record<TopicSectionKey, [string, string]> = {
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

export type ClinicalTopicSpec = {
  id: string; canonicalName: string; englishName: string; arabicName: string; slug: string;
  synonyms: string[]; specialty: MedicalSystemCategory; specialtyAr: string; topicType: TopicType;
  urgency: 'emergent_icu' | 'urgent_inpatient' | 'routine' | 'high_alert';
  chapterId: string; sectionId: string; sourceId?: string; summaryEn: string; summaryAr: string;
};

const SPECS: ClinicalTopicSpec[] = [
  {
    id: 'topic-atrial-fibrillation-anticoagulation', canonicalName: 'Atrial Fibrillation',
    englishName: 'Atrial Fibrillation: Antithrombotic Therapy During PCI',
    arabicName: 'الرجفان الأذيني: العلاج المضاد للخثار أثناء القسطرة', slug: 'atrial-fibrillation-anticoagulation-pci',
    synonyms: ['AFib', 'AF', 'PCI', 'الرجفان الأذيني'], specialty: 'Cardiology', specialtyAr: 'أمراض القلب والشرايين',
    topicType: 'disease', urgency: 'urgent_inpatient', chapterId: 'accp-v1-acs', sectionId: 'accp-acs-sec6',
    summaryEn: 'The source section addresses antithrombotic strategy for patients with atrial fibrillation undergoing PCI, including the triple-versus-double therapy scope.',
    summaryAr: 'يتناول القسم المصدر الاستراتيجية المضادة للخثار لدى مرضى الرجفان الأذيني الخاضعين للقسطرة، بما في ذلك نطاق العلاج الثلاثي مقابل الثنائي.'
  },
  {
    id: 'topic-chronic-coronary-disease-stable-angina', canonicalName: 'Chronic Coronary Disease',
    englishName: 'Chronic Coronary Disease and Stable Angina Pharmacotherapy',
    arabicName: 'مرض الشرايين التاجية المزمن والعلاج الدوائي للذبحة المستقرة', slug: 'chronic-coronary-disease-stable-angina',
    synonyms: ['Stable Angina', 'CCD', 'Ranolazine', 'الذبحة المستقرة'], specialty: 'Cardiology', specialtyAr: 'أمراض القلب والشرايين',
    topicType: 'disease', urgency: 'routine', chapterId: 'accp-2026-v1-c2', sectionId: 'v1c2-s2',
    summaryEn: 'The source section covers hemodynamic and non-hemodynamic antianginal strategies for chronic coronary disease, including ranolazine-specific constraints.',
    summaryAr: 'يغطي القسم المصدر الاستراتيجيات المضادة للذبحة الهيموديناميكية وغير الهيموديناميكية في مرض الشرايين التاجية المزمن، مع قيود خاصة بالرانولازين.'
  },
  {
    id: 'topic-vte-anticoagulation-reversal', canonicalName: 'Anticoagulation and Venous Thromboembolism',
    englishName: 'VTE Anticoagulation, Warfarin Reversal and HIT Safety',
    arabicName: 'منع التخثر في VTE وعكس الوارفارين وسلامة HIT', slug: 'vte-anticoagulation-reversal-hit',
    synonyms: ['VTE', 'DVT', 'PE', 'HIT', 'عكس الوارفارين'], specialty: 'Cardiology', specialtyAr: 'أمراض القلب والشرايين',
    topicType: 'pharmacokinetic_protocol', urgency: 'high_alert', chapterId: 'accp-2026-v1-c3', sectionId: 'v1c3-s1',
    summaryEn: 'The source chapter provides an anticoagulation framework for acute VTE and links it to dedicated warfarin-reversal and HIT sections in the same chapter.',
    summaryAr: 'يوفر الفصل المصدر إطارًا لمنع التخثر في VTE الحاد ويربطه بقسمي عكس الوارفارين وHIT المخصصين في الفصل نفسه.'
  },
  {
    id: 'topic-sepsis-fluid-resuscitation', canonicalName: 'Sepsis Fluid Resuscitation',
    englishName: 'Sepsis Fluid Selection and Resuscitation',
    arabicName: 'اختيار السوائل والإنعاش الحجمي في الإنتان', slug: 'sepsis-fluid-selection-resuscitation',
    synonyms: ['Balanced Crystalloids', 'Normal Saline', 'Albumin', 'إنعاش السوائل'], specialty: 'Critical Care & Infectious Disease', specialtyAr: 'العناية المركزة والأمراض المعدية',
    topicType: 'clinical_procedure', urgency: 'emergent_icu', chapterId: 'accp-v1-critical-care-sepsis', sectionId: 'accp-sepsis-sec3',
    summaryEn: 'The source section compares balanced crystalloids, 0.9% saline and albumin in initial sepsis resuscitation and links fluid choice to kidney-safety considerations.',
    summaryAr: 'يقارن القسم المصدر بين المحاليل المتوازنة و0.9% سالين والألبومين في إنعاش الإنتان الأولي ويربط اختيار السائل باعتبارات سلامة الكلى.'
  },
  {
    id: 'topic-septic-shock-vasoactive-agents', canonicalName: 'Septic Shock Vasoactive Support',
    englishName: 'Septic Shock Vasoactive Agent Hierarchy',
    arabicName: 'التسلسل العلاجي لرافعات الضغط في الصدمة الإنتانية', slug: 'septic-shock-vasoactive-hierarchy',
    synonyms: ['Norepinephrine', 'Vasopressin', 'Epinephrine', 'رافعات الضغط'], specialty: 'Critical Care & Infectious Disease', specialtyAr: 'العناية المركزة والأمراض المعدية',
    topicType: 'pharmacokinetic_protocol', urgency: 'emergent_icu', chapterId: 'accp-v1-critical-care-sepsis', sectionId: 'accp-sepsis-sec4',
    summaryEn: 'The source section defines the vasoactive hierarchy for septic shock and distinguishes norepinephrine, vasopressin and epinephrine roles.',
    summaryAr: 'يحدد القسم المصدر التسلسل العلاجي لرافعات الضغط في الصدمة الإنتانية ويميز أدوار النورإبينفرين والفازوبريسين والإبينفرين.'
  },
  {
    id: 'topic-icu-antimicrobial-selection', canonicalName: 'ICU Inpatient Antimicrobial Selection',
    englishName: 'ICU Antimicrobial Selection and Extended-Infusion Pharmacokinetics',
    arabicName: 'اختيار المضادات في العناية المركزة والحركية الدوائية للتسريب الممتد', slug: 'icu-antimicrobial-selection-extended-infusion',
    synonyms: ['HAP', 'VAP', 'Extended Infusion', 'مضادات العناية'], specialty: 'Critical Care & Infectious Disease', specialtyAr: 'العناية المركزة والأمراض المعدية',
    topicType: 'pharmacokinetic_protocol', urgency: 'emergent_icu', chapterId: 'accp-v1-critical-care-sepsis', sectionId: 'accp-sepsis-sec5',
    summaryEn: 'The source section addresses empiric inpatient antimicrobial selection and extended-infusion pharmacokinetic optimization in severe infection.',
    summaryAr: 'يتناول القسم المصدر اختيار المضادات التجريبي للمرضى المنومين وتحسين الحركية الدوائية للتسريب الممتد في العدوى الشديدة.'
  },
  {
    id: 'topic-severe-beta-lactam-allergy-aztreonam', canonicalName: 'Severe Beta-Lactam Allergy',
    englishName: 'Severe Beta-Lactam Allergy and the Aztreonam Safety Bridge',
    arabicName: 'حساسية البيتا-لاكتام الشديدة وجسر الأمان بـ Aztreonam', slug: 'severe-beta-lactam-allergy-aztreonam',
    synonyms: ['Aztreonam', 'Penicillin Anaphylaxis', 'حساسية البنسلين'], specialty: 'Critical Care & Infectious Disease', specialtyAr: 'العناية المركزة والأمراض المعدية',
    topicType: 'drug_class', urgency: 'high_alert', chapterId: 'accp-v1-critical-care-sepsis', sectionId: 'accp-sepsis-sec6',
    summaryEn: 'The source section defines an alternative-antibiotic safety algorithm for severe IgE-mediated beta-lactam allergy centered on aztreonam constraints.',
    summaryAr: 'يحدد القسم المصدر خوارزمية أمان للمضادات البديلة عند حساسية البيتا-لاكتام بوساطة IgE، مع التركيز على قيود Aztreonam.'
  },
  {
    id: 'topic-vancomycin-auc-monitoring', canonicalName: 'Vancomycin Therapeutic Drug Monitoring',
    englishName: 'Vancomycin AUC/MIC Bayesian Monitoring',
    arabicName: 'مراقبة Vancomycin بنظام AUC/MIC البايزي', slug: 'vancomycin-auc-mic-monitoring',
    synonyms: ['Vancomycin TDM', 'AUC/MIC', 'Bayesian Monitoring', 'مراقبة فانكومايسين'], specialty: 'Critical Care & Infectious Disease', specialtyAr: 'العناية المركزة والأمراض المعدية',
    topicType: 'pharmacokinetic_protocol', urgency: 'high_alert', chapterId: 'accp-v1-critical-care-sepsis', sectionId: 'accp-sepsis-sec7',
    summaryEn: 'The source section compares Bayesian AUC/MIC monitoring with trough-based approaches to optimize vancomycin exposure and reduce nephrotoxicity risk.',
    summaryAr: 'يقارن القسم المصدر بين المراقبة البايزية لـ AUC/MIC والمقاربات المعتمدة على القاع لتحسين التعرض للفانكومايسين وتقليل خطر السمية الكلوية.'
  }
];

function getSource(spec: ClinicalTopicSpec) {
  const chapter = getVerbatimChapterById(spec.chapterId);
  if (!chapter) throw new Error(`Missing source chapter: ${spec.chapterId}`);
  const section = chapter.sections.find(item => item.id === spec.sectionId);
  if (!section) throw new Error(`Missing source section: ${spec.sectionId}`);
  return { chapter, section };
}

function sections(spec: ClinicalTopicSpec): ClinicalTopicSection[] {
  const sourceId = spec.sourceId ?? 'accp-2026-vol1';
  return KEYS.map((key, index) => {
    const [titleEn, titleAr] = TITLES[key];
    const populated = key === 'overview_definition';
    return {
      id: `${spec.id}:${key}`, topicId: spec.id, sectionKey: key, sectionOrder: index + 1,
      titleEn, titleAr, availabilityStatus: populated ? 'populated' : 'not_documented_in_current_sources',
      ...(populated ? { populatedStatementCount: 1, sourceIds: [sourceId] } : {
        availabilityNoteEn: 'This section is not populated in the currently linked source scope; no unsupported clinical claim is added.',
        availabilityNoteAr: 'هذا القسم غير معبأ ضمن نطاق المصادر المرتبطة حاليًا؛ لم تتم إضافة معلومة سريرية غير مدعومة.',
        populatedStatementCount: 0, sourceIds: []
      })
    };
  });
}

export function createClinicalTopic(spec: ClinicalTopicSpec): ClinicalTopic {
  const sourceId = spec.sourceId ?? 'accp-2026-vol1';
  return {
    id: spec.id, canonicalName: spec.canonicalName, englishName: spec.englishName, arabicName: spec.arabicName,
    slug: spec.slug, synonyms: spec.synonyms, searchKeywords: [...spec.synonyms, spec.englishName, spec.arabicName],
    icd10Codes: [], snomedCodes: [], topicType: spec.topicType, parentTopicId: null,
    hierarchyPath: [spec.specialty, spec.canonicalName], specialty: spec.specialty, specialtyAr: spec.specialtyAr,
    descriptionEn: spec.summaryEn, descriptionAr: spec.summaryAr, clinicalUrgency: spec.urgency,
    prototypeScope: 'full_monograph', status: 'verified', lastReviewedAt: '2026-12-03T00:00:00Z',
    contributingSources: [sourceId], sectionsManifest: sections(spec)
  };
}

export function createClinicalStatement(spec: ClinicalTopicSpec): KnowledgeStatement {
  const { chapter, section } = getSource(spec);
  const sourceId = spec.sourceId ?? 'accp-2026-vol1';
  const id = `stmt-${spec.slug}-overview`;
  const citation: KnowledgeCitation = {
    id: `cit-${spec.slug}`, knowledgeStatementId: id, sourceId,
    monographChapterId: chapter.id, monographSectionId: section.id, edition: chapter.edition,
    publicationYear: 2026, chapterNumber: chapter.chapterNumber, chapterTitle: chapter.title,
    sectionReference: `Section ${section.number}: ${section.heading}`, pageRange: chapter.pageRange,
    verbatimExcerpt: section.body, sourceLocationUri: `local://ref/verbatim/accp-2026-vol1/${chapter.id}/${section.id}`,
    citationRole: 'primary_source', extractionMethod: 'native_text'
  };
  return {
    id, topicId: spec.id, sectionId: `${spec.id}:overview_definition`, sectionKey: 'overview_definition', statementOrder: 1,
    verbatimSourceText: section.body, statementTextEn: spec.summaryEn, statementTextAr: spec.summaryAr,
    generationMethod: 'verbatim_extraction', statementType: 'definition', population: 'adults', certainty: 'high',
    verificationStatus: 'verified_single_source', normalizedFingerprint: `${spec.slug}-source-scope-overview`, citations: [citation]
  };
}

export const THIRD_CLINICAL_TOPICS: ClinicalTopic[] = SPECS.map(createClinicalTopic);
export const THIRD_CLINICAL_STATEMENTS: KnowledgeStatement[] = SPECS.map(createClinicalStatement);
