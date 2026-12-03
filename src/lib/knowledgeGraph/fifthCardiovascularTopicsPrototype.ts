import {
  createClinicalStatement,
  createClinicalTopic,
  type ClinicalTopicSpec
} from './thirdClinicalTopicsPrototype';
import type { ClinicalTopic, KnowledgeStatement } from '../../types/knowledgeGraph';

const SPECS: ClinicalTopicSpec[] = [
  {
    id: 'topic-acs-antiplatelet-therapy', canonicalName: 'ACS Antiplatelet Therapy',
    englishName: 'Acute Coronary Syndrome Antiplatelet Therapy',
    arabicName: 'العلاج المضاد للصفيحات في المتلازمات التاجية الحادة', slug: 'acs-antiplatelet-therapy-p2y12',
    synonyms: ['P2Y12 Inhibitors', 'Aspirin', 'DAPT', 'مضادات الصفيحات'], specialty: 'Cardiology', specialtyAr: 'أمراض القلب والشرايين',
    topicType: 'drug_class', urgency: 'emergent_icu', chapterId: 'accp-v1-acs', sectionId: 'accp-acs-sec3',
    summaryEn: 'The linked ACS source section covers acute antiplatelet protocols involving aspirin and P2Y12 receptor antagonists.',
    summaryAr: 'يغطي قسم ACS المصدر المرتبط بروتوكولات مضادات الصفيحات الحادة التي تشمل الأسبرين ومناهضات مستقبل P2Y12.'
  },
  {
    id: 'topic-acs-parenteral-anticoagulation', canonicalName: 'ACS Parenteral Anticoagulation',
    englishName: 'Acute Coronary Syndrome Parenteral Anticoagulant Strategies',
    arabicName: 'استراتيجيات مضادات التخثر الوريدية في المتلازمات التاجية الحادة', slug: 'acs-parenteral-anticoagulant-strategies',
    synonyms: ['UFH', 'Enoxaparin', 'Bivalirudin', 'مضادات التخثر في ACS'], specialty: 'Cardiology', specialtyAr: 'أمراض القلب والشرايين',
    topicType: 'pharmacokinetic_protocol', urgency: 'emergent_icu', chapterId: 'accp-v1-acs', sectionId: 'accp-acs-sec4',
    summaryEn: 'The linked ACS source section compares parenteral anticoagulant strategies using UFH, enoxaparin and bivalirudin.',
    summaryAr: 'يقارن قسم ACS المصدر المرتبط استراتيجيات مضادات التخثر الوريدية باستخدام UFH وإنوكسابارين وبيفاليرودين.'
  },
  {
    id: 'topic-acs-high-intensity-statin', canonicalName: 'ACS High-Intensity Statin Therapy',
    englishName: 'High-Intensity Statin Therapy and Plaque Stabilization After ACS',
    arabicName: 'العلاج بالستاتين عالي الشدة وتثبيت اللويحات بعد ACS', slug: 'acs-high-intensity-statin-plaque-stabilization',
    synonyms: ['Rosuvastatin', 'Atorvastatin', 'Plaque Stabilization', 'الستاتين عالي الشدة'], specialty: 'Cardiology', specialtyAr: 'أمراض القلب والشرايين',
    topicType: 'drug_class', urgency: 'urgent_inpatient', chapterId: 'accp-v1-acs', sectionId: 'accp-acs-sec5',
    summaryEn: 'The linked ACS source section addresses high-intensity statin therapy and plaque-stabilization principles after acute coronary syndrome.',
    summaryAr: 'يتناول قسم ACS المصدر المرتبط العلاج بالستاتين عالي الشدة ومبادئ تثبيت اللويحات بعد المتلازمة التاجية الحادة.'
  },
  {
    id: 'topic-outpatient-hypertension-management', canonicalName: 'Outpatient Hypertension Management',
    englishName: 'Outpatient Hypertension Pharmacotherapy',
    arabicName: 'العلاج الدوائي لارتفاع ضغط الدم خارج المستشفى', slug: 'outpatient-hypertension-pharmacotherapy',
    synonyms: ['Hypertension', 'Blood Pressure', 'ارتفاع ضغط الدم'], specialty: 'Cardiology', specialtyAr: 'أمراض القلب والشرايين',
    topicType: 'disease', urgency: 'routine', chapterId: 'accp-2026-v1-c2', sectionId: 'v1c2-s3',
    summaryEn: 'The linked chronic-cardiology source section covers outpatient hypertension pharmacotherapy within an ASCVD-risk management framework.',
    summaryAr: 'يغطي قسم القلب المزمن المصدر المرتبط العلاج الدوائي لارتفاع ضغط الدم خارج المستشفى ضمن إطار تدبير خطر ASCVD.'
  },
  {
    id: 'topic-ascvd-lipid-management', canonicalName: 'ASCVD Lipid Management',
    englishName: 'ASCVD Lipid Management and Dyslipidemia Pharmacotherapy',
    arabicName: 'تدبير دهون ASCVD والعلاج الدوائي لاضطراب شحوم الدم', slug: 'ascvd-lipid-management-dyslipidemia',
    synonyms: ['Dyslipidemia', 'LDL-C', 'ASCVD Prevention', 'اضطراب شحوم الدم'], specialty: 'Cardiology', specialtyAr: 'أمراض القلب والشرايين',
    topicType: 'disease', urgency: 'routine', chapterId: 'accp-2026-v1-c2', sectionId: 'v1c2-s3',
    summaryEn: 'The linked chronic-cardiology source section covers ASCVD lipid management and dyslipidemia pharmacotherapy considerations.',
    summaryAr: 'يغطي قسم القلب المزمن المصدر المرتبط تدبير دهون ASCVD واعتبارات العلاج الدوائي لاضطراب شحوم الدم.'
  }
];

export const FIFTH_CARDIOVASCULAR_TOPICS: ClinicalTopic[] = SPECS.map(createClinicalTopic);
export const FIFTH_CARDIOVASCULAR_STATEMENTS: KnowledgeStatement[] = SPECS.map(createClinicalStatement);
