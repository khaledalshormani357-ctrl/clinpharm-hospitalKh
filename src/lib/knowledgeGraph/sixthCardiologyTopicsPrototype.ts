import {
  createClinicalStatement,
  createClinicalTopic,
  type ClinicalTopicSpec
} from './thirdClinicalTopicsPrototype';
import type { ClinicalTopic, KnowledgeStatement } from '../../types/knowledgeGraph';

const SPECS: ClinicalTopicSpec[] = [
  {
    id: 'topic-acs-plaque-rupture-thrombosis', canonicalName: 'ACS Plaque Rupture and Thrombosis',
    englishName: 'Acute Coronary Syndrome Plaque Rupture and Thrombotic Cascade',
    arabicName: 'تمزق اللويحة والتسلسل التخثري في المتلازمات التاجية الحادة', slug: 'acs-plaque-rupture-thrombotic-cascade',
    synonyms: ['Plaque Rupture', 'Coronary Thrombosis', 'تمزق اللويحة'], specialty: 'Cardiology', specialtyAr: 'أمراض القلب والشرايين',
    topicType: 'syndrome', urgency: 'emergent_icu', chapterId: 'accp-v1-acs', sectionId: 'accp-acs-sec1',
    summaryEn: 'The linked ACS source section describes plaque rupture, thrombosis and the pathophysiologic cascade underlying acute coronary syndromes.',
    summaryAr: 'يصف قسم ACS المصدر المرتبط تمزق اللويحة والتخثر والتسلسل الفيزيولوجي المرضي الكامن وراء المتلازمات التاجية الحادة.'
  },
  {
    id: 'topic-acs-ecg-biomarker-differentiation', canonicalName: 'ACS ECG and Biomarker Differentiation',
    englishName: 'Acute Coronary Syndrome Clinical Presentation, ECG and Biomarker Kinetics',
    arabicName: 'المظاهر السريرية وتخطيط القلب وحركية المؤشرات الحيوية في ACS', slug: 'acs-ecg-biomarker-differentiation',
    synonyms: ['STEMI', 'NSTEMI', 'Troponin Kinetics', 'مؤشرات احتشاء القلب'], specialty: 'Cardiology', specialtyAr: 'أمراض القلب والشرايين',
    topicType: 'laboratory_abnormality', urgency: 'emergent_icu', chapterId: 'accp-v1-acs', sectionId: 'accp-acs-sec2',
    summaryEn: 'The linked ACS source section covers clinical presentation, ECG differentiation and biomarker kinetics in acute coronary syndromes.',
    summaryAr: 'يغطي قسم ACS المصدر المرتبط المظاهر السريرية والتفريق بتخطيط القلب وحركية المؤشرات الحيوية في المتلازمات التاجية الحادة.'
  },
  {
    id: 'topic-acs-antithrombotic-reversal-safety', canonicalName: 'ACS Antithrombotic Reversal and Safety',
    englishName: 'ACS Antithrombotic Reversal Strategies and High-Yield Safety Pitfalls',
    arabicName: 'استراتيجيات عكس مضادات الخثار ومخاطر السلامة في ACS', slug: 'acs-antithrombotic-reversal-safety',
    synonyms: ['Antithrombotic Reversal', 'Bleeding Safety', 'عكس مضادات الخثار'], specialty: 'Cardiology', specialtyAr: 'أمراض القلب والشرايين',
    topicType: 'clinical_procedure', urgency: 'high_alert', chapterId: 'accp-v1-acs', sectionId: 'accp-acs-sec7',
    summaryEn: 'The linked ACS source section addresses reversal strategies and high-yield safety pitfalls associated with antithrombotic therapy.',
    summaryAr: 'يتناول قسم ACS المصدر المرتبط استراتيجيات العكس ومخاطر السلامة المهمة المرتبطة بالعلاج المضاد للخثار.'
  }
];

export const SIXTH_CARDIOLOGY_TOPICS: ClinicalTopic[] = SPECS.map(createClinicalTopic);
export const SIXTH_CARDIOLOGY_STATEMENTS: KnowledgeStatement[] = SPECS.map(createClinicalStatement);
