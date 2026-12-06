import {
  createClinicalStatement,
  createClinicalTopic,
  type ClinicalTopicSpec
} from './thirdClinicalTopicsPrototype';
import type { ClinicalTopic, KnowledgeStatement } from '../../types/knowledgeGraph';

const SPECS: ClinicalTopicSpec[] = [
  {
    id: 'topic-atrial-fibrillation-rate-rhythm-control', canonicalName: 'Atrial Fibrillation Rate and Rhythm Control',
    englishName: 'Atrial Fibrillation Rate versus Rhythm Control and Stroke Prevention',
    arabicName: 'التحكم بالمعدل مقابل النظم والوقاية من السكتة في الرجفان الأذيني', slug: 'atrial-fibrillation-rate-rhythm-control',
    synonyms: ['AF Rate Control', 'AF Rhythm Control', 'CHA2DS2-VASc', 'الرجفان الأذيني'], specialty: 'Cardiology', specialtyAr: 'أمراض القلب والشرايين',
    topicType: 'disease', urgency: 'urgent_inpatient', chapterId: 'dipiro-ch34-arrhythmias', sectionId: 'dipiro-arr-sec2', sourceId: 'dipiro-13th-ed',
    summaryEn: 'The linked DiPiro arrhythmia section covers rate versus rhythm control in atrial fibrillation and the CHA2DS2-VASc anticoagulation framework.',
    summaryAr: 'يغطي قسم اضطرابات النظم في DiPiro التحكم بالمعدل مقابل النظم في الرجفان الأذيني وإطار منع التخثر باستخدام CHA2DS2-VASc.'
  },
  {
    id: 'topic-antiarrhythmic-vaughan-williams', canonicalName: 'Antiarrhythmic Pharmacology Classification',
    englishName: 'Vaughan-Williams Antiarrhythmic Classification and Reverse Use-Dependence',
    arabicName: 'تصنيف Vaughan-Williams للأدوية المضادة لاضطراب النظم والاعتماد العكسي على الاستخدام', slug: 'vaughan-williams-antiarrhythmic-classification',
    synonyms: ['Class I Antiarrhythmics', 'Class III Antiarrhythmics', 'Vaughan-Williams', 'تصنيف مضادات النظم'], specialty: 'Cardiology', specialtyAr: 'أمراض القلب والشرايين',
    topicType: 'drug_class', urgency: 'high_alert', chapterId: 'dipiro-ch34-arrhythmias', sectionId: 'dipiro-arr-sec1', sourceId: 'dipiro-13th-ed',
    summaryEn: 'The linked DiPiro arrhythmia section describes Vaughan-Williams classification and reverse use-dependence relevant to antiarrhythmic pharmacology.',
    summaryAr: 'يصف قسم اضطرابات النظم في DiPiro تصنيف Vaughan-Williams والاعتماد العكسي على الاستخدام ذي الصلة بعلم أدوية مضادات النظم.'
  },
  {
    id: 'topic-amiodarone-toxicity-torsades', canonicalName: 'Amiodarone Toxicity and Drug-Induced Torsades',
    englishName: 'Amiodarone Multi-Organ Toxicity Surveillance and Drug-Induced Torsades de Pointes',
    arabicName: 'مراقبة سمية الأميودارون متعددة الأعضاء وTorsades المحرّض دوائيًا', slug: 'amiodarone-toxicity-drug-induced-torsades',
    synonyms: ['Amiodarone Monitoring', 'Torsades de Pointes', 'QTc', 'سمية الأميودارون'], specialty: 'Cardiology', specialtyAr: 'أمراض القلب والشرايين',
    topicType: 'drug_monograph', urgency: 'high_alert', chapterId: 'dipiro-ch34-arrhythmias', sectionId: 'dipiro-arr-sec3', sourceId: 'dipiro-13th-ed',
    summaryEn: 'The linked DiPiro arrhythmia section covers multi-organ amiodarone toxicity surveillance and drug-induced torsades de pointes risk.',
    summaryAr: 'يغطي قسم اضطرابات النظم في DiPiro مراقبة سمية الأميودارون متعددة الأعضاء وخطر Torsades de Pointes المحرّض دوائيًا.'
  },
  {
    id: 'topic-afib-doac-renal-dosing', canonicalName: 'Atrial Fibrillation DOAC Renal Dosing',
    englishName: 'Direct Oral Anticoagulant Precision Renal Dosing in Atrial Fibrillation',
    arabicName: 'الضبط الكلوي الدقيق لمضادات التخثر الفموية المباشرة في الرجفان الأذيني', slug: 'atrial-fibrillation-doac-renal-dosing',
    synonyms: ['DOAC', 'Apixaban', 'Rivaroxaban', 'الضبط الكلوي لمضادات التخثر'], specialty: 'Cardiology', specialtyAr: 'أمراض القلب والشرايين',
    topicType: 'pharmacokinetic_protocol', urgency: 'high_alert', chapterId: 'accp-cardio-2026-arrhythmia-anticoag', sectionId: 'bccp-c3-s1', sourceId: 'accp-cardiology-2026',
    summaryEn: 'The linked BCCP arrhythmia chapter provides precision renal dosing rules for direct oral anticoagulants used in atrial fibrillation.',
    summaryAr: 'يوفر فصل اضطرابات النظم في BCCP قواعد الضبط الكلوي الدقيق لمضادات التخثر الفموية المباشرة المستخدمة في الرجفان الأذيني.'
  },
  {
    id: 'topic-afib-pgp-cyp-valvular-safety', canonicalName: 'Atrial Fibrillation Anticoagulant Interaction Safety',
    englishName: 'Atrial Fibrillation P-gp/CYP3A4 Interactions and Valvular Contraindications',
    arabicName: 'تداخلات P-gp/CYP3A4 وموانع الاستعمال الصمامية لمضادات التخثر في الرجفان الأذيني', slug: 'atrial-fibrillation-pgp-cyp-valvular-safety',
    synonyms: ['P-gp', 'CYP3A4', 'Valvular AF', 'تداخلات مضادات التخثر'], specialty: 'Cardiology', specialtyAr: 'أمراض القلب والشرايين',
    topicType: 'drug_class', urgency: 'high_alert', chapterId: 'accp-cardio-2026-arrhythmia-anticoag', sectionId: 'bccp-c3-s2', sourceId: 'accp-cardiology-2026',
    summaryEn: 'The linked BCCP arrhythmia chapter covers P-gp/CYP3A4 interaction risks and valvular contraindication boundaries for anticoagulation in atrial fibrillation.',
    summaryAr: 'يغطي فصل اضطرابات النظم في BCCP مخاطر تداخلات P-gp/CYP3A4 وحدود موانع الاستعمال الصمامية لمنع التخثر في الرجفان الأذيني.'
  }
];

export const SEVENTH_ARRHYTHMIA_TOPICS: ClinicalTopic[] = SPECS.map(createClinicalTopic);
export const SEVENTH_ARRHYTHMIA_STATEMENTS: KnowledgeStatement[] = SPECS.map(createClinicalStatement);
