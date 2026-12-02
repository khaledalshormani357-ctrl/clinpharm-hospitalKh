import {
  createClinicalStatement,
  createClinicalTopic,
  type ClinicalTopicSpec
} from './thirdClinicalTopicsPrototype';
import type { ClinicalTopic, KnowledgeStatement } from '../../types/knowledgeGraph';

const SPECS: ClinicalTopicSpec[] = [
  {
    id: 'topic-community-acquired-pneumonia', canonicalName: 'Community-Acquired Pneumonia',
    englishName: 'Community-Acquired Pneumonia: Empiric Pharmacotherapy',
    arabicName: 'الالتهاب الرئوي المكتسب من المجتمع: العلاج الدوائي التجريبي', slug: 'community-acquired-pneumonia-empiric-therapy',
    synonyms: ['CAP', 'Pneumonia', 'ذات الرئة المكتسبة من المجتمع'], specialty: 'Critical Care & Infectious Disease', specialtyAr: 'العناية المركزة والأمراض المعدية',
    topicType: 'disease', urgency: 'urgent_inpatient', chapterId: 'accp-2026-v1-c4', sectionId: 'v1c4-s1',
    summaryEn: 'The linked source section covers empiric pharmacotherapy considerations for community-acquired pneumonia in adults.',
    summaryAr: 'يغطي القسم المصدر المرتبط اعتبارات العلاج الدوائي التجريبي للالتهاب الرئوي المكتسب من المجتمع لدى البالغين.'
  },
  {
    id: 'topic-bacterial-meningitis', canonicalName: 'Bacterial Meningitis',
    englishName: 'Bacterial Meningitis: Empiric Antimicrobial Regimens',
    arabicName: 'التهاب السحايا الجرثومي: أنظمة المضادات التجريبية', slug: 'bacterial-meningitis-empiric-regimens',
    synonyms: ['Meningitis', 'التهاب السحايا'], specialty: 'Critical Care & Infectious Disease', specialtyAr: 'العناية المركزة والأمراض المعدية',
    topicType: 'acute_emergency', urgency: 'emergent_icu', chapterId: 'accp-2026-v1-c4', sectionId: 'v1c4-s1',
    summaryEn: 'The linked source section covers empiric antimicrobial regimen selection for bacterial meningitis.',
    summaryAr: 'يغطي القسم المصدر المرتبط اختيار أنظمة المضادات التجريبية لالتهاب السحايا الجرثومي.'
  },
  {
    id: 'topic-clostridioides-difficile-infection', canonicalName: 'Clostridioides difficile Infection',
    englishName: 'Clostridioides difficile Infection: Treatment and Recurrence Prevention',
    arabicName: 'عدوى المطثية العسيرة: العلاج والوقاية من النكس', slug: 'clostridioides-difficile-infection-treatment',
    synonyms: ['CDI', 'C. difficile', 'المطثية العسيرة'], specialty: 'Critical Care & Infectious Disease', specialtyAr: 'العناية المركزة والأمراض المعدية',
    topicType: 'disease', urgency: 'urgent_inpatient', chapterId: 'accp-2026-v1-c4', sectionId: 'v1c4-s2',
    summaryEn: 'The linked source section addresses treatment selection and recurrence-prevention considerations for CDI.',
    summaryAr: 'يتناول القسم المصدر المرتبط اختيار العلاج واعتبارات الوقاية من النكس في عدوى المطثية العسيرة.'
  },
  {
    id: 'topic-urinary-tract-infection-pyelonephritis', canonicalName: 'Urinary Tract Infection and Pyelonephritis',
    englishName: 'Acute Cystitis and Pyelonephritis Pharmacotherapy',
    arabicName: 'العلاج الدوائي لالتهاب المثانة الحاد والتهاب الحويضة والكلية', slug: 'acute-cystitis-pyelonephritis-pharmacotherapy',
    synonyms: ['UTI', 'Pyelonephritis', 'التهاب المسالك البولية'], specialty: 'Nephrology & Fluids', specialtyAr: 'أمراض الكلى والسوائل',
    topicType: 'disease', urgency: 'urgent_inpatient', chapterId: 'accp-2026-v1-c4', sectionId: 'v1c4-s3',
    summaryEn: 'The linked source section covers pharmacotherapy considerations for acute cystitis and pyelonephritis.',
    summaryAr: 'يغطي القسم المصدر المرتبط اعتبارات العلاج الدوائي لالتهاب المثانة الحاد والتهاب الحويضة والكلية.'
  },
  {
    id: 'topic-dysnatremia-correction-safety', canonicalName: 'Dysnatremia Correction Safety',
    englishName: 'Hyponatremia and Hypernatremia Correction Ceilings',
    arabicName: 'حدود تصحيح نقص وفرط صوديوم الدم وسلامة التصحيح', slug: 'hyponatremia-hypernatremia-correction-safety',
    synonyms: ['Hyponatremia', 'Hypernatremia', 'Osmotic Demyelination', 'اضطرابات الصوديوم'], specialty: 'Nephrology & Fluids', specialtyAr: 'أمراض الكلى والسوائل',
    topicType: 'laboratory_abnormality', urgency: 'high_alert', chapterId: 'accp-2026-v1-c7', sectionId: 'v1c7-s1',
    summaryEn: 'The linked source section addresses correction ceilings for hyponatremia and hypernatremia and prevention of osmotic demyelination.',
    summaryAr: 'يتناول القسم المصدر المرتبط حدود تصحيح نقص وفرط صوديوم الدم والوقاية من زوال الميالين التناضحي.'
  },
  {
    id: 'topic-electrolyte-emergency-protocols', canonicalName: 'Electrolyte Emergency Protocols',
    englishName: 'Potassium, Magnesium, Calcium and Phosphate Emergency Protocols',
    arabicName: 'بروتوكولات طوارئ البوتاسيوم والمغنيسيوم والكالسيوم والفوسفات', slug: 'electrolyte-emergency-protocols',
    synonyms: ['Electrolyte Replacement', 'K Mg Ca Phos', 'تعويض الكهارل'], specialty: 'Nephrology & Fluids', specialtyAr: 'أمراض الكلى والسوائل',
    topicType: 'clinical_procedure', urgency: 'emergent_icu', chapterId: 'accp-2026-v1-c7', sectionId: 'v1c7-s2',
    summaryEn: 'The linked source section covers emergency protocols for major potassium, magnesium, calcium and phosphate abnormalities.',
    summaryAr: 'يغطي القسم المصدر المرتبط بروتوكولات الطوارئ لاضطرابات البوتاسيوم والمغنيسيوم والكالسيوم والفوسفات الرئيسية.'
  },
  {
    id: 'topic-parenteral-nutrition-refeeding', canonicalName: 'Parenteral Nutrition and Refeeding Syndrome',
    englishName: 'TPN Caloric Calculations and Refeeding Syndrome Safety',
    arabicName: 'حساب السعرات في التغذية الوريدية والوقاية من متلازمة إعادة التغذية', slug: 'parenteral-nutrition-refeeding-syndrome',
    synonyms: ['TPN', 'Refeeding Syndrome', 'التغذية الوريدية'], specialty: 'Nephrology & Fluids', specialtyAr: 'أمراض الكلى والسوائل',
    topicType: 'clinical_procedure', urgency: 'high_alert', chapterId: 'accp-2026-v1-c7', sectionId: 'v1c7-s3',
    summaryEn: 'The linked source section covers parenteral nutrition caloric calculations and safety considerations for refeeding syndrome.',
    summaryAr: 'يغطي القسم المصدر المرتبط حساب السعرات في التغذية الوريدية واعتبارات السلامة في متلازمة إعادة التغذية.'
  },
  {
    id: 'topic-chronic-obstructive-pulmonary-disease', canonicalName: 'Chronic Obstructive Pulmonary Disease',
    englishName: 'GOLD ABE COPD and Eosinophil-Guided ICS Use',
    arabicName: 'مرض الانسداد الرئوي المزمن وتوجيه ICS حسب الحمضات', slug: 'copd-gold-abe-eosinophil-guided-ics',
    synonyms: ['COPD', 'GOLD ABE', 'الانسداد الرئوي المزمن'], specialty: 'Pulmonology', specialtyAr: 'أمراض الرئة',
    topicType: 'disease', urgency: 'urgent_inpatient', chapterId: 'accp-2026-v1-c8', sectionId: 'v1c8-s2',
    summaryEn: 'The linked source section covers GOLD ABE COPD classification and eosinophil-guided inhaled corticosteroid considerations.',
    summaryAr: 'يغطي القسم المصدر المرتبط تصنيف GOLD ABE لمرض الانسداد الرئوي المزمن واعتبارات الكورتيكوستيرويد المستنشق الموجه بالحمضات.'
  }
];

export const FOURTH_CLINICAL_TOPICS: ClinicalTopic[] = SPECS.map(createClinicalTopic);
export const FOURTH_CLINICAL_STATEMENTS: KnowledgeStatement[] = SPECS.map(createClinicalStatement);
