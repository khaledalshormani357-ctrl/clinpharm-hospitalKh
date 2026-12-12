import { UnifiedDrugMonograph } from './unifiedDrugMonographTypes';

export const UNIFIED_DRUG_MONOGRAPHS_PART_1: UnifiedDrugMonograph[] = [
  {
    id: 'drug-regular-insulin',
    slug: 'regular-insulin-human',
    genericName: 'Regular Insulin (Human)',
    genericNameAr: 'الإنسولين النظامي البشري (Regular Insulin)',
    brandNames: ['Humulin R', 'Novolin R', 'Actrapid'],
    pharmacologicClass: 'Short-Acting Human Insulin',
    pharmacologicClassAr: 'إنسولين بشري قصير المفعول',
    therapeuticCategory: 'Antidiabetic Agent; Hyperglycemic Crisis & Hyperkalemia Therapy',
    therapeuticCategoryAr: 'عامل خافض لسكر الدم؛ علاج الحماض الكيتوني السكري وفرط البوتاسيوم',
    atcCode: 'A10AB01',
    rxNormCui: '253182',
    isHighAlertMedication: true,
    highAlertNote: 'ISMP High-Alert Medication: Confirm serum K+ ≥ 3.3 mEq/L before starting IV regular insulin in DKA/HHS to prevent fatal hypokalemic arrhythmias.',
    highAlertNoteAr: 'دواء عالي الخطورة (ISMP): يجب التأكد من أن بوتاسيوم المصل ≥ 3.3 مللي مكافئ/لتر قبل بدء الإنسولين الوريدي في DKA لتجنب اضطرابات النظم القاتلة.',
    isPriorityPhase4Drug: true,
    overviewSummary: 'Short-acting human insulin and the reference standard IV infusion agent for Diabetic Ketoacidosis (DKA), Hyperosmolar Hyperglycemic State (HHS), and acute hyperkalemia shift.',
    overviewSummaryAr: 'إنسولين بشري قصير المفعول وهو المعيار المرجعي للتسريب الوريدي المستمر في الحماض الكيتوني السكري (DKA) وحالات فرط الأسمولية وفرط البوتاسيوم الحاد.',
    mechanismOfAction: 'Binds to insulin receptors on skeletal muscle, liver, and adipose tissue to stimulate peripheral glucose uptake, inhibit hepatic gluconeogenesis and glycogenolysis, suppress lipolysis, and halt hepatic ketogenesis (beta-hydroxybutyrate and acetoacetate synthesis). Also stimulates Na+/K+-ATPase pump to shift extracellular potassium intracellularly.',
    mechanismOfActionAr: 'يرتبط بمستقبلات الإنسولين في العضلات والكبد والأنسجة الدهنية لتحفيز التقاط الجلوكوز، وتثبيط استحداث الجلوكوز الكبدي وتحلل الدهون، ووقف تكوين الأجسام الكيتونية (بيتا هيدروكسي بيوتيرات)، كما ينشط مضخة الصوديوم/البوتاسيوم لإدخال البوتاسيوم إلى الخلايا.',
    pharmacokinetics: {
      onset: 'IV: Immediate (within 5–10 min); SubQ: 30–60 min',
      peak: 'IV: 15–30 min; SubQ: 2–4 hours',
      halfLife: 'IV: ~4–5 minutes (biological effect 30–60 min after infusion stop)',
      metabolism: 'Hepatic (>50%), renal (~30%), and adipose/muscle intracellular degradation',
      elimination: 'Primarily hepatic and renal clearance; renal impairment prolongs circulating insulin half-life'
    },
    indications: [
      {
        indication: 'Diabetic Ketoacidosis (DKA) & Euglycemic DKA (euDKA)',
        indicationAr: 'الحماض الكيتوني السكري (DKA) والحماض الكيتوني سوي السكر (euDKA)',
        patientPopulation: 'Adults & Pediatrics (after verifying serum K+ ≥ 3.3 mEq/L)',
        evidenceStrength: 'Class I (Strong)',
        clinicalNotes: 'Continuous IV infusion suppresses ketogenesis and closes the high anion gap. Do not stop infusion solely because blood glucose normalizes; add Dextrose 5% when BG reaches 200–250 mg/dL until AG ≤ 12 mEq/L.',
        clinicalNotesAr: 'التسريب الوريدي المستمر يثبط تكوين الكيتونات ويغلق الفجوة الأنيونية. لا توقف التسريب لمجرد انخفاض السكر بل أضف دكستروز 5% عند وصول السكر 200–250 ملغ/دسل حتى تغلق الفجوة الأنيونية.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy: A Pathophysiologic Approach (13th Ed.)",
          chapterId: 'dipiro-ch83-endocrine-dka',
          chapterTitle: 'Chapter 83: Hyperglycemic Crises — DKA & HHS',
          sectionId: 'dipiro-endo-sec1',
          pageRange: 'pp. 1190–1228',
          evidenceGrade: 'ADA / DiPiro Class I',
          verbatimExcerpt: 'Initiate IV regular insulin ONLY after confirming serum K+ >= 3.3 mEq/L: Regimen A: 0.1 units/kg IV bolus followed by 0.1 units/kg/hr continuous IV infusion; OR Regimen B: 0.14 units/kg/hr continuous IV infusion without a loading bolus.'
        }
      },
      {
        indication: 'SGLT2 Inhibitor-Induced Euglycemic DKA (euDKA)',
        indicationAr: 'الحماض الكيتوني سوي السكر الناتج عن مثبطات SGLT2',
        patientPopulation: 'Adults with BG < 250 mg/dL and ketoacidosis',
        evidenceStrength: 'Class I (Strong)',
        clinicalNotes: 'Start D5W or D10W concurrently alongside 0.9% NaCl at initiation of IV regular insulin to prevent hypoglycemia while clearing beta-hydroxybutyrate.',
        clinicalNotesAr: 'يبدأ محلول الدكستروز 5% أو 10% بالتزامن مع المحلول الملحي منذ البداية مع الإنسولين الوريدي لمنع هبوط السكر أثناء تصفية الكيتونات.',
        citation: {
          bookId: 'accp-2026-vol2',
          bookTitle: 'ACCP Updates in Therapeutics 2026 — Volume 2',
          chapterId: 'accp-v2-cirrhosis-dka',
          chapterTitle: 'Endocrine & Metabolic Critical Care — DKA, HHS & Euglycemic DKA',
          sectionId: 'accp-he-sec8',
          pageRange: 'pp. 350–368',
          evidenceGrade: 'ACCP 2026 Critical Care',
          verbatimExcerpt: 'Management of euDKA follows standard DKA principles with ONE critical modification: Dextrose-containing fluids (D5W or D10W alongside 0.9% NaCl) must be initiated IMMEDIATELY with the IV regular insulin infusion (0.1 units/kg/hr) because baseline blood glucose is already < 250 mg/dL.'
        }
      }
    ],
    adultDosing: [
      {
        id: 'reg-ins-dka-bolus',
        indication: 'Acute DKA — Bolus + Continuous IV Infusion (Regimen A)',
        indicationAr: 'الحماض الكيتوني السكري الحاد — جرعة تحميل + تسريب مستمر (النظام أ)',
        route: 'IV Bolus followed by Continuous IV Infusion',
        initialDose: '0.1 units/kg IV bolus, then 0.1 units/kg/hr continuous IV infusion',
        maintenanceOrTargetDose: 'Reduce to 0.02–0.05 units/kg/hr when BG reaches 200–250 mg/dL AND add D5% to IV fluids',
        maxDose: 'Titrate to decrease BG by 50–75 mg/dL/hr and maintain BG 150–200 mg/dL until DKA resolution',
        titrationSchedule: 'If BG does not fall by 50–75 mg/dL in first hour (with adequate hydration), double insulin infusion rate hourly until steady decline achieved. Transition to SubQ insulin with mandatory overlap differentiated by insulin class: 1–2 hours overlap after first SubQ rapid-acting analog dose (Lispro/Aspart) OR 2–4 hours overlap after first SubQ basal/intermediate insulin dose (Glargine/Detemir/NPH) before stopping IV infusion.',
        titrationScheduleAr: 'إذا لم ينخفض السكر بمقدار 50–75 ملغ/دسل في الساعة الأولى، ضاعف سرعة التسريب كل ساعة. عند الانتقال للإنسولين تحت الجلد يجب استمرار الوريدي متداخلاً لمدة 1–2 ساعة مع الإنسولين السريع (ليسبرو/أسبارت) أو 2–4 ساعات مع الإنسولين القاعدي (غلارجين/NPH) قبل إيقاف المضخة.',
        clinicalPearl: 'Stopping IV insulin without overlapping SubQ insulin (1–2h for rapid-acting Lispro/Aspart; 2–4h for basal Glargine/NPH) causes rapid rebound ketoacidosis because IV regular insulin has a half-life of only 4–5 minutes.',
        clinicalPearlAr: 'إيقاف الإنسولين الوريدي قبل إتمام فترة التداخل المحددة (1–2 ساعة للسريع أو 2–4 ساعات للقاعدي) يسبب ارتداد الحماض الكيتوني سريعاً.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch83-endocrine-dka',
          chapterTitle: 'Chapter 83: Hyperglycemic Crises — DKA & HHS',
          sectionId: 'dipiro-endo-sec1',
          pageRange: 'pp. 1190–1228',
          evidenceGrade: 'ADA / DiPiro Class I',
          verbatimExcerpt: 'Add Dextrose to IV fluids when blood glucose reaches 200 mg/dL in DKA (or 250–300 mg/dL in HHS) and reduce insulin infusion to 0.02–0.05 units/kg/hr to maintain glucose between 150–200 mg/dL until anion gap closes.'
        }
      },
      {
        id: 'reg-ins-dka-nobolus',
        indication: 'Acute DKA — Continuous IV Infusion Without Bolus (Regimen B)',
        indicationAr: 'الحماض الكيتوني السكري الحاد — تسريب مستمر بدون جرعة تحميل (النظام ب)',
        route: 'Continuous IV Infusion',
        initialDose: '0.14 units/kg/hr continuous IV infusion (no IV bolus needed)',
        maintenanceOrTargetDose: '0.02–0.05 units/kg/hr once BG ≤ 200–250 mg/dL with D5% added',
        maxDose: 'Titrate per hourly glucose & anion gap response',
        titrationSchedule: 'Equivalent efficacy to bolus regimen when started at 0.14 units/kg/hr.',
        titrationScheduleAr: 'مكافئ سريرياً لنظام التحميل عند البدء بجرعة 0.14 وحدة/كجم/ساعة.',
        clinicalPearl: 'Preferred in mild-to-moderate DKA or when avoiding rapid osmolality shifts.',
        clinicalPearlAr: 'يفضل في الحالات الخفيفة إلى المتوسطة أو لتجنب التغير السريع في الأسمولية.',
        citation: {
          bookId: 'accp-2026-vol2',
          bookTitle: 'ACCP Updates in Therapeutics 2026 — Volume 2',
          chapterId: 'accp-v2-cirrhosis-dka',
          chapterTitle: 'Endocrine & Metabolic Critical Care — DKA',
          sectionId: 'accp-he-sec5',
          pageRange: 'pp. 320–345',
          evidenceGrade: 'ACCP 2026 Critical Care',
          verbatimExcerpt: 'Regular Insulin IV: 0.1 units/kg IV bolus then 0.1 units/kg/hr continuous IV infusion (or 0.14 units/kg/hr without bolus).'
        }
      }
    ],
    pediatricDosing: {
      isSupportedInSources: true,
      summary: 'In pediatric DKA, DO NOT administer an IV insulin loading bolus (0.1 units/kg IV bolus is CONTRAINDICATED in children due to significantly increased risk of cerebral edema). Start continuous IV regular insulin at 0.05–0.1 units/kg/hr AFTER 1–2 hours of initial isotonic fluid expansion (0.9% NaCl 10–20 mL/kg over 1–2h) and confirmation of serum K+ ≥ 3.3 mEq/L.',
      summaryAr: 'في الحماض الكيتوني لدى الأطفال، يُمنع منعاً باتاً إعطاء جرعة تحميل وريدية (0.1 وحدة/كجم Bolus) من الإنسولين بسبب خطر الوذمة الدماغية القاتلة. يبدأ التسريب المستمر بجرعة 0.05–0.1 وحدة/كجم/ساعة بعد ساعة إلى ساعتين من الإماهة الأولية بمحلول ملحي متساوي التوتر (0.9% NaCl) والتأكد من أن البوتاسيوم ≥ 3.3 مللي مكافئ/لتر.',
      weightBasedDose: '0.05–0.1 units/kg/hr continuous IV infusion started 1–2h after fluid resuscitation (NO IV loading bolus in children)',
      precautions: 'Avoid rapid fall in effective serum osmolality (>3 mOsm/kg/hr) to prevent pediatric cerebral edema; keep Mannitol 0.5–1 g/kg IV or 3% Hypertonic Saline (5–10 mL/kg) at bedside.',
      precautionsAr: 'تجنب الانخفاض السريع في الأسمولية لتفادي الوذمة الدماغية عند الأطفال، مع تجهيز المانيتول أو المحلول الملحي مفرط التوتر 3% بجانب السرير.',
      citation: {
        bookId: 'dipiro-13th-ed',
        bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
        chapterId: 'dipiro-ch83-endocrine-dka',
        chapterTitle: 'Chapter 83: Hyperglycemic Crises — DKA & HHS',
        sectionId: 'dipiro-endo-sec1',
        pageRange: 'pp. 1215–1228',
        evidenceGrade: 'ISPAD / ADA Pediatric Guideline',
        verbatimExcerpt: 'Monitor closely for cerebral edema (especially in pediatric/young adult patients during rapid osmolality shifts); keep mannitol 0.5–1 g/kg or 3% hypertonic saline readily available.'
      }
    },
    renalAdjustments: [
      {
        organSystem: 'renal',
        renalMetric: 'CrCl (Cockcroft-Gault, mL/min)',
        thresholdLabel: 'CrCl < 50 mL/min or AKI / Dialysis in DKA',
        thresholdLabelAr: 'تصفية الكرياتينين (CrCl) < 50 مل/دقيقة أو القصور الكلوي الحاد',
        recommendation: 'Renal clearance accounts for ~30% of exogenous insulin degradation. In severe renal impairment (CrCl < 50 mL/min) or anuric DKA, start at lower infusion rate (0.05–0.1 units/kg/hr without bolus) and titrate conservatively with hourly blood glucose & K+ checks to prevent severe hypoglycemia.',
        recommendationAr: 'تفرز الكلى حوالي 30% من الإنسولين الخارجي. في القصور الكلوي الشديد ابدأ بمعدل محافظ (0.05–0.1 وحدة/كجم/ساعة) مع مراقبة السكر والبوتاسيوم كل ساعة لتجنب هبوط السكر.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch83-endocrine-dka',
          chapterTitle: 'Chapter 83: Hyperglycemic Crises — DKA & HHS',
          sectionId: 'dipiro-endo-sec2',
          pageRange: 'pp. 1228–1255',
          evidenceGrade: 'ADA Consensus Statement',
          verbatimExcerpt: 'Monitor blood glucose hourly and basic metabolic panel (K+, Na+, Cl-, HCO3-, AG, SCr) every 2–4 hours until stable.'
        }
      }
    ],
    hepaticAdjustments: [
      {
        organSystem: 'hepatic',
        isDocumentedChildPughRule: false,
        thresholdLabel: 'Hepatic Impairment / Cirrhosis (No Child-Pugh Dose Table — Titrate by Hourly Glucose)',
        thresholdLabelAr: 'القصور الكبدي (لا يوجد جدول Child-Pugh ثابت — تضبط الجرعة حسب سكر الدم كل ساعة)',
        recommendation: 'No formal Child-Pugh score dose reduction table exists for IV Regular Insulin; however, impaired hepatic gluconeogenesis and glycogen stores increase hypoglycemia risk during IV insulin infusion. Monitor capillary/arterial glucose hourly and initiate Dextrose 5%–10% early.',
        recommendationAr: 'لا يوجد جدول تعديل جرعات خاص بتصنيف Child-Pugh للإنسولين الوريدي، ولكن نقص مخازن الجليكوجين الكبدي يزيد خطر هبوط السكر؛ راقب السكر كل ساعة وأضف الدكستروز مبكراً.',
        citation: {
          bookId: 'accp-2026-vol2',
          bookTitle: 'ACCP Updates in Therapeutics 2026 — Volume 2',
          chapterId: 'accp-v2-cirrhosis-dka',
          chapterTitle: 'Endocrine & Metabolic Critical Care — DKA',
          sectionId: 'accp-he-sec5',
          pageRange: 'pp. 320–345',
          evidenceGrade: 'ACCP 2026 Critical Care',
          verbatimExcerpt: 'Check electrolytes, BUN, SCr, venous pH, and anion gap every 2–4 hours; monitor capillary blood glucose hourly.'
        }
      }
    ],
    contraindicationsAndWarnings: [
      {
        type: 'contraindication',
        severity: 'absolute',
        title: 'Baseline Hypokalemia (Serum K+ < 3.3 mEq/L) Before IV Insulin in DKA',
        titleAr: 'نقص بوتاسيوم الدم الأولي (K+ < 3.3 مللي مكافئ/لتر) قبل بدء الإنسولين الوريدي',
        description: 'ABSOLUTE CONTRAINDICATION to starting IV insulin until potassium is repleted. Insulin drives extracellular K+ into cells and will precipitate lethal ventricular arrhythmias or respiratory muscle paralysis if started when K+ < 3.3 mEq/L.',
        descriptionAr: 'مضاد استطباب مطلق لبدء الإنسولين الوريدي حتى يتم تعويض البوتاسيوم إلى ≥ 3.3 مللي مكافئ/لتر لتجنب الرجفان البطيني القاتل وشلل عضلات التنفس.',
        clinicalAction: 'HOLD IV insulin completely. Infuse KCl 20–40 mEq/hr IV (with central line/cardiac monitoring if >10–20 mEq/hr) until repeat serum K+ ≥ 3.3 mEq/L.',
        clinicalActionAr: 'أوقف الإنسولين فوراً وعوض كلوريد البوتاسيوم 20–40 مللي مكافئ/ساعة حتى يرتفع البوتاسيوم إلى ≥ 3.3.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch83-endocrine-dka',
          chapterTitle: 'Chapter 83: Hyperglycemic Crises — DKA & HHS',
          sectionId: 'dipiro-endo-sec1',
          pageRange: 'pp. 1190–1228',
          evidenceGrade: 'ADA / DiPiro Class I',
          verbatimExcerpt: 'If K+ < 3.3 mEq/L: HOLD insulin and infuse KCl 20–40 mEq/hr until K+ >= 3.3 mEq/L to prevent lethal cardiac arrhythmias and respiratory muscle weakness.'
        }
      }
    ],
    interactions: [
      {
        interactingAgent: 'Potassium-Wasting Loop & Thiazide Diuretics (Furosemide, Hydrochlorothiazide)',
        interactingAgentAr: 'مدرات البول المستنزفة للبوتاسيوم (فوروسيميد، ثيازيد)',
        severity: 'major',
        mechanism: 'Additive hypokalemia: loop/thiazide diuretics increase renal K+ excretion while IV insulin shifts K+ intracellularly.',
        mechanismAr: 'تأثير تآزري لخفض البوتاسيوم: المدرات تزيد الإطراح الكلوي والإنسولين يدخل البوتاسيوم للخلايا.',
        clinicalManagement: 'Monitor serum K+ every 2–4 hours during IV insulin infusion and maintain K+ between 4.0 and 5.0 mEq/L.',
        clinicalManagementAr: 'راقب البوتاسيوم كل 2–4 ساعات وحافظ عليه بين 4.0 و5.0 مللي مكافئ/لتر.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch83-endocrine-dka',
          chapterTitle: 'Chapter 83: Hyperglycemic Crises — DKA & HHS',
          sectionId: 'dipiro-endo-sec1',
          pageRange: 'pp. 1190–1228',
          evidenceGrade: 'ADA / DiPiro Class I',
          verbatimExcerpt: 'If K+ is 3.3–5.2 mEq/L: Add 20–30 mEq K+ to each liter of IV fluid to maintain serum K+ between 4.0 and 5.0 mEq/L.'
        }
      },
      {
        interactingAgent: 'Non-Selective Beta-Blockers (Carvedilol, Propranolol) & Selective Beta-Blockers',
        interactingAgentAr: 'حاصرات بيتا (كارفيديلول، ميتوبرولول، بروبرانولول)',
        severity: 'moderate',
        mechanism: 'Beta-blockade blunts adrenergic warning symptoms of hypoglycemia (tremor, palpitations) and delays glycogenolytic recovery; note diaphoresis (sweating) remains preserved.',
        mechanismAr: 'حاصرات بيتا تخفي أعراض هبوط السكر الودية (الرعشة والخفقان) وتؤخر تعافي الجلوكوز، بينما يبقى التعرق محفوظاً.',
        clinicalManagement: 'Perform hourly point-of-care glucose checks during IV insulin infusions in patients receiving beta-blockers.',
        clinicalManagementAr: 'فحص سكر الدم كل ساعة بدقة لدى المرضى الذين يتناولون حاصرات بيتا.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch15-hf',
          chapterTitle: 'Chapter 15: Heart Failure',
          sectionId: 'dipiro-hf-sec4',
          pageRange: 'pp. 206–214',
          evidenceGrade: 'Class I (LOE A)',
          verbatimExcerpt: 'Evidence-Based Beta-Blockers: ONLY three beta-blockers have proven mortality reduction in HFrEF: Carvedilol, Metoprolol Succinate CR/XL, and Bisoprolol.'
        }
      }
    ],
    monitoringParameters: [
      {
        parameter: 'Point-of-Care Capillary / Arterial Blood Glucose',
        parameterAr: 'سكر الدم الشعري / الشرياني',
        frequency: 'Every 1 hour continuously while on IV insulin infusion',
        targetRange: 'Decline of 50–75 mg/dL/hr; maintain 150–200 mg/dL after adding D5% until DKA resolves',
        actionIfAbnormal: 'Add D5W when BG reaches 200 mg/dL in DKA and decrease infusion rate to 0.02–0.05 units/kg/hr.',
        actionIfAbnormalAr: 'أضف دكستروز 5% عند وصول السكر 200 ملغ/دسل وخفض التسريب إلى 0.02–0.05 وحدة/كجم/ساعة.'
      },
      {
        parameter: 'Serum Potassium (K+), Anion Gap, Venous pH, and Serum Bicarbonate (HCO3-)',
        parameterAr: 'بوتاسيوم المصل، الفجوة الأنيونية، حموضة الدم الوريدي، والبيكربونات',
        frequency: 'Baseline prior to insulin start, then every 2–4 hours until DKA resolution',
        targetRange: 'K+ 4.0–5.0 mEq/L; DKA resolution: BG < 200 mg/dL + Anion Gap ≤ 12 mEq/L + Venous pH > 7.30 + HCO3- ≥ 15–18 mEq/L',
        actionIfAbnormal: 'Hold insulin if K+ drops < 3.3 mEq/L; do not transition to SubQ insulin until AG ≤ 12 mEq/L and patient tolerates PO.',
        actionIfAbnormalAr: 'أوقف الإنسولين إذا هبط البوتاسيوم < 3.3؛ ولا تنتقل للإنسولين تحت الجلد حتى تغلق الفجوة الأنيونية ≤ 12.'
      }
    ],
    administrationGuidelines: [
      {
        title: 'Standard ICU IV Concentration & Line Priming',
        titleAr: 'التركيز القياسي للتسريب الوريدي وتجهيز الأنابيب',
        instruction: 'Standardize concentration to 1 unit/mL (e.g., 100 units Regular Insulin in 100 mL 0.9% NaCl). Flush 20–50 mL of solution through IV tubing prior to connecting to patient to saturate insulin binding sites on polyvinylchloride (PVC) tubing.',
        instructionAr: 'التركيز القياسي 1 وحدة/مل (100 وحدة في 100 مل محلول ملحي). اشطف 20–50 مل عبر أنبوب التسريب قبل التوصيل بالمريض لتشبيع مواقع التصاق الإنسولين بالبلاستيك.',
        infusionRateNote: 'Administer strictly via smart infusion pump with dose-error reduction software (DERS).',
        compatibilityNote: 'Compatible at Y-site with 0.9% NaCl, 0.45% NaCl, D5W, and KCl-containing maintenance fluids.'
      },
      {
        title: 'Mandatory IV-to-SubQ Insulin Overlap Protocol (1–2h Rapid-Acting vs. 2–4h Basal)',
        titleAr: 'بروتوكول التداخل الإلزامي عند التحويل للإنسولين تحت الجلد (1–2 ساعة للسريع مقابل 2–4 ساعات للقاعدي)',
        instruction: 'Because IV regular insulin has an elimination half-life of only 4–5 minutes, administer the first dose of subcutaneous rapid-acting insulin (Lispro or Aspart) 1 to 2 hours BEFORE stopping the IV insulin infusion, AND administer subcutaneous basal/intermediate insulin (Insulin Glargine, Detemir, or NPH) 2 to 4 hours BEFORE discontinuing the continuous IV regular insulin infusion to prevent rebound ketoacidosis.',
        instructionAr: 'نظراً لأن نصف عمر الإنسولين الوريدي 4–5 دقائق فقط، يجب إعطاء الإنسولين السريع تحت الجلد (ليسبرو/أسبارت) قبل 1–2 ساعة، وإعطاء الإنسولين القاعدي تحت الجلد (غلارجين/ديتيمير/NPH) قبل 2–4 ساعات من إيقاف مضخة الإنسولين الوريدي لمنع ارتداد الحماض الكيتوني.',
        infusionRateNote: 'Total daily SubQ dose: 0.5–0.6 units/kg/day (50% basal glargine once daily + 50% rapid-acting prandial divided before meals).'
      }
    ],
    linkedTopicIds: ['topic-dka'],
    linkedCalculatorIds: ['anion_gap', 'sodium_freewater', 'crcl', 'peds_dosing'],
    primaryCitations: [
      {
        bookId: 'dipiro-13th-ed',
        bookTitle: "DiPiro's Pharmacotherapy: A Pathophysiologic Approach (13th Ed.)",
        chapterId: 'dipiro-ch83-endocrine-dka',
        chapterTitle: 'Chapter 83: Hyperglycemic Crises — DKA & HHS',
        sectionId: 'dipiro-endo-sec1',
        pageRange: 'pp. 1190–1255',
        evidenceGrade: 'ADA / DiPiro Class I',
        verbatimExcerpt: 'Initiate IV regular insulin ONLY after confirming serum K+ >= 3.3 mEq/L: Regimen A: 0.1 units/kg IV bolus followed by 0.1 units/kg/hr continuous IV infusion; OR Regimen B: 0.14 units/kg/hr continuous IV infusion without a loading bolus.'
      },
      {
        bookId: 'accp-2026-vol2',
        bookTitle: 'ACCP Updates in Therapeutics 2026 — Volume 2',
        chapterId: 'accp-v2-cirrhosis-dka',
        chapterTitle: 'Endocrine & Metabolic Critical Care — DKA, HHS & Euglycemic DKA',
        sectionId: 'accp-he-sec5',
        pageRange: 'pp. 320–368',
        evidenceGrade: 'ACCP 2026 Critical Care',
        verbatimExcerpt: 'Transition to SubQ Basal-Bolus Insulin: Once DKA resolves (BG < 200 mg/dL AND two of: HCO3- >= 15 mEq/L, venous pH > 7.3, Anion Gap <= 12 mEq/L) and patient can eat, administer subcutaneous basal insulin (e.g., glargine) 2 to 4 hours BEFORE stopping IV insulin infusion to prevent rebound ketoacidosis.'
      }
    ]
  },
  {
    id: 'drug-potassium-chloride',
    slug: 'potassium-chloride-kcl',
    genericName: 'Potassium Chloride (KCl)',
    genericNameAr: 'كلوريد البوتاسيوم (Potassium Chloride)',
    brandNames: ['K-Dur', 'Klor-Con', 'Micro-K', 'KCl IV Concentrate'],
    pharmacologicClass: 'Electrolyte Supplement; Intracellular Cation',
    pharmacologicClassAr: 'مكمل كهارل؛ الكاتيون الرئيسي داخل الخلايا',
    therapeuticCategory: 'Electrolyte Repletion; DKA Potassium Replacement Protocol',
    therapeuticCategoryAr: 'تعويض البوتاسيوم؛ بروتوكول حماية القلب في الحماض الكيتوني السكري',
    atcCode: 'B05XA01',
    rxNormCui: '8591',
    isHighAlertMedication: true,
    highAlertNote: 'ISMP High-Alert Medication: Concentrated IV KCl MUST NEVER be administered as an undiluted IV push/bolus (causes fatal cardiac arrest). Peripheral IV line max rate ≤ 10 mEq/hr and max concentration ≤ 40 mEq/L; Central Venous Line max rate ≤ 20 mEq/hr (up to 20–40 mEq/hr in DKA with K+ < 3.3 mEq/L) and max concentration ≤ 80 mEq/L (or 20 mEq/100 mL rider). Continuous ECG telemetry is MANDATORY for any rate > 10 mEq/hr.',
    highAlertNoteAr: 'دواء عالي الخطورة (ISMP): يُحظر تماماً إعطاء كلوريد البوتاسيوم المركز كدفعة وريدية مباشرة (IV Push). الحد الأقصى للوريد الطرفي: سرعة ≤ 10 مللي مكافئ/ساعة وتركيز ≤ 40 مللي مكافئ/لتر؛ الوريد المركزي: سرعة ≤ 20 مللي مكافئ/ساعة (وحتى 20–40 في DKA) وتركيز ≤ 80 مللي مكافئ/لتر، مع إلزامية تخطيط القلب المستمر (ECG) لأي سرعة تتجاوز 10 مللي مكافئ/ساعة.',
    isPriorityPhase4Drug: true,
    overviewSummary: 'Essential intracellular cation required for cardiac conduction, neuromuscular excitability, and mandatory potassium-guided DKA protocol management.',
    overviewSummaryAr: 'الكاتيون الأساسي داخل الخلايا الضروري للتوصيل الكهربائي القلبي والوظيفة العضلية العصبية، وحجر الزاوية في بروتوكول الحماض الكيتوني السكري.',
    mechanismOfAction: 'Maintains intracellular tonicity, resting cardiac myocyte membrane potential (phase 4 depolarization and phase 3 repolarization), and skeletal/smooth muscle contraction. Replenishes severe total-body potassium deficits (3–5 mEq/kg in DKA) unmasked when insulin and acidemia correction drive K+ back into cells.',
    mechanismOfActionAr: 'يحافظ على جهد غشاء خلايا عضلة القلب أثناء الراحة وإعادة الاستقطاب، ويعوض النقص الكلي الشديد في بوتاسيوم الجسم (3–5 مللي مكافئ/كجم في DKA) الذي ينكشف عند دخول البوتاسيوم للخلايا بفعل الإنسولين.',
    pharmacokinetics: {
      onset: 'IV: Immediate distribution into extracellular fluid; PO: 30–60 min',
      peak: 'IV: End of infusion; PO: 1–2 hours',
      halfLife: 'Regulated by Na+/K+-ATPase intracellular uptake and cortical collecting duct aldosterone-mediated excretion',
      metabolism: 'Not metabolized; dissociates into K+ and Cl- ions',
      elimination: 'Renal (~85–90%), fecal (~10%)'
    },
    indications: [
      {
        indication: 'DKA & HHS Potassium Repletion Protocol (Three-Tiered K+ Algorithm)',
        indicationAr: 'بروتوكول تعويض البوتاسيوم ثلاثي المستويات في الحماض الكيتوني السكري',
        patientPopulation: 'Adults & Pediatrics with DKA/HHS and verified urine output ≥ 0.5 mL/kg/hr',
        evidenceStrength: 'Class I (Strong)',
        clinicalNotes: 'Despite normal or elevated initial serum K+, DKA patients have a total body K+ deficit of 3–5 mEq/kg. Follow the strict 3-tier threshold (<3.3, 3.3–5.2, >5.2 mEq/L).',
        clinicalNotesAr: 'رغم أن البوتاسيوم الأولي قد يبدو طبيعياً، يعاني مريض DKA من عجز كلي قدره 3–5 مللي مكافئ/كجم. التزم بالعتبات الثلاث الصارمة.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch83-endocrine-dka',
          chapterTitle: 'Chapter 83: Hyperglycemic Crises — DKA & HHS',
          sectionId: 'dipiro-endo-sec1',
          pageRange: 'pp. 1190–1228',
          evidenceGrade: 'ADA / DiPiro Class I',
          verbatimExcerpt: 'Potassium Replacement (Total body deficit 3–5 mEq/kg): If K+ < 3.3 mEq/L: HOLD insulin and infuse KCl 20–40 mEq/hr until K+ >= 3.3 mEq/L. If K+ is 3.3–5.2 mEq/L: Add 20–30 mEq K+ to each liter of IV fluid to maintain serum K+ between 4.0 and 5.0 mEq/L. If K+ > 5.2 mEq/L: Do not give K+ initially, but recheck serum K+ every 2 hours.'
        }
      },
      {
        indication: 'Diuretic-Induced Hypokalemia in Heart Failure (GDMT Maintenance)',
        indicationAr: 'نقص بوتاسيوم الدم الناتج عن مدرات العروة في قصور القلب',
        patientPopulation: 'Adults with HFrEF/ADHF receiving loop diuretics',
        evidenceStrength: 'Class I (Strong)',
        clinicalNotes: 'Maintain serum K+ 4.0–5.0 mEq/L in Heart Failure to prevent ventricular ectopy and digoxin/QTc toxicity; reduce or discontinue KCl when initiating Spironolactone/Eplerenone or Sacubitril/Valsartan.',
        clinicalNotesAr: 'حافظ على البوتاسيوم بين 4.0–5.0 مللي مكافئ/لتر في مرضى قصور القلب؛ وقلل أو أوقف مكملات البوتاسيوم عند بدء سبيرونولاكتون لتفادي فرط البوتاسيوم.',
        citation: {
          bookId: 'stockleys-drug-interactions',
          bookTitle: "Stockley's Drug Interactions (13th Ed.)",
          chapterId: 'stockleys-sec2-cardiovascular-qtc-raas',
          chapterTitle: 'Section 2: Cardiovascular, Dual RAAS Blockade & Hyperkalemia',
          sectionId: 'stk-2-2',
          pageRange: 'Section 2.2',
          evidenceGrade: 'Stockley Severity: CRITICAL',
          verbatimExcerpt: 'Discontinue routine potassium supplements when initiating an MRA unless documented hypokalemia persists; monitor K+ and SCr at 72 hours, 1 week, and monthly.'
        }
      }
    ],
    adultDosing: [
      {
        id: 'kcl-dka-severe',
        indication: 'DKA with Baseline Hypokalemia (Serum K+ < 3.3 mEq/L)',
        indicationAr: 'الحماض الكيتوني مع نقص بوتاسيوم أولي (K+ < 3.3 mEq/L)',
        route: 'IV Infusion (Central Line preferred for rates >10 mEq/hr)',
        initialDose: 'HOLD IV INSULIN. Infuse KCl 20–40 mEq/hr IV via central line until K+ ≥ 3.3 mEq/L; check and replete concurrent Serum Magnesium (target Mg2+ ≥ 2.0 mg/dL)',
        maintenanceOrTargetDose: 'Once K+ ≥ 3.3 mEq/L, start IV insulin and add 20–30 mEq KCl per liter of maintenance IV fluid',
        maxDose: 'Peripheral IV: max rate ≤ 10 mEq/hr, max concentration ≤ 40 mEq/L. Central Venous Catheter: max rate ≤ 20 mEq/hr standard ICU (up to 20–40 mEq/hr in acute DKA with K+ < 3.3 mEq/L), max concentration ≤ 80 mEq/L (or 20 mEq/100 mL central rider). Continuous ECG telemetry mandatory for any rate > 10 mEq/hr.',
        titrationSchedule: 'Recheck serum K+ every 1–2 hours until K+ ≥ 3.3 mEq/L, then every 2–4 hours.',
        titrationScheduleAr: 'أعد فحص البوتاسيوم كل 1–2 ساعة حتى يصل ≥ 3.3 مللي مكافئ/لتر ثم كل 2–4 ساعات، مع مراقبة تخطيط القلب المستمرة.',
        clinicalPearl: 'Confirm urine output ≥ 0.5 mL/kg/hr and always check/replete Serum Magnesium (MgSO4 2 g IV if Mg2+ < 2.0 mg/dL), because intracellular Mg2+ deficiency unblocks renal ROMK channels and causes refractory kaliuresis.',
        clinicalPearlAr: 'تأكد من وجود إدرار بولي كافٍ (≥ 0.5 مل/كجم/ساعة) وعوض نقص المغنيسيوم دائماً لأن نقص المغنيسيوم يفتح قنوات ROMK الكلوية ويسبب ضياع البوتاسيوم المعند.',
        citation: {
          bookId: 'accp-2026-vol2',
          bookTitle: 'ACCP Updates in Therapeutics 2026 — Volume 2',
          chapterId: 'accp-v2-cirrhosis-dka',
          chapterTitle: 'Endocrine & Metabolic Critical Care — DKA',
          sectionId: 'accp-he-sec5',
          pageRange: 'pp. 320–345',
          evidenceGrade: 'ACCP 2026 Critical Care',
          verbatimExcerpt: 'Potassium Gatekeeper Rule: K+ < 3.3 mEq/L: HOLD INSULIN. Give KCl 20–40 mEq/hr IV until K+ >= 3.3 mEq/L. K+ 3.3–5.2 mEq/L: Give 20–30 mEq KCl per liter of IV fluid to keep K+ 4–5 mEq/L. K+ > 5.2 mEq/L: Proceed with insulin; do not add K+ until K+ <= 5.2 mEq/L.'
        }
      },
      {
        id: 'kcl-dka-normo',
        indication: 'DKA with Serum K+ 3.3–5.2 mEq/L',
        indicationAr: 'الحماض الكيتوني مع بوتاسيوم المصل 3.3–5.2 mEq/L',
        route: 'IV Maintenance Fluid Additive',
        initialDose: '20–30 mEq KCl added to each 1 Liter of IV maintenance fluid',
        maintenanceOrTargetDose: 'Target serum K+ 4.0–5.0 mEq/L throughout IV insulin therapy',
        maxDose: 'Adjust additive concentration based on q2–4h BMP results',
        titrationSchedule: 'If K+ rises > 5.2 mEq/L, hold K+ additive and recheck in 2 hours.',
        titrationScheduleAr: 'إذا ارتفع البوتاسيوم > 5.2 مللي مكافئ/لتر، أوقف إضافة البوتاسيوم وأعد الفحص بعد ساعتين.',
        clinicalPearl: 'Can administer 2/3 as KCl and 1/3 as KPO4 if concurrent severe hypophosphatemia (<1.0 mg/dL) is present.',
        clinicalPearlAr: 'يمكن إعطاء ثلثي الجرعة ككلوريد البوتاسيوم والثلث كفوسفات البوتاسيوم في حال نقص الفوسفات الشديد (<1.0 ملغ/دسل).',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch83-endocrine-dka',
          chapterTitle: 'Chapter 83: Hyperglycemic Crises — DKA & HHS',
          sectionId: 'dipiro-endo-sec1',
          pageRange: 'pp. 1190–1228',
          evidenceGrade: 'ADA / DiPiro Class I',
          verbatimExcerpt: 'If K+ is 3.3–5.2 mEq/L: Add 20–30 mEq K+ to each liter of IV fluid to maintain serum K+ between 4.0 and 5.0 mEq/L.'
        }
      }
    ],
    pediatricDosing: {
      isSupportedInSources: true,
      summary: 'In pediatric DKA, once serum K+ < 5.0–5.2 mEq/L and urine output is established, add 40 mEq/L of potassium (typically 20 mEq/L KCl + 20 mEq/L KPO4 or K-acetate) to maintenance IV fluids. Max peripheral infusion rate in children: 0.5 mEq/kg/hr (up to 1 mEq/kg/hr via central line with continuous ECG monitoring).',
      summaryAr: 'في الأطفال المصابين بـ DKA وبعد التأكد من الإدرار البولي، يضاف 40 مللي مكافئ/لتر للمحاليل الوريدية. الحد الأقصى للتسريب الطرفي 0.5 مللي مكافئ/كجم/ساعة.',
      weightBasedDose: '0.5–1 mEq/kg/dose IV intermittent infusion over 1–2 hours (max 0.5 mEq/kg/hr peripheral)',
      precautions: 'Continuous ECG monitoring is mandatory for pediatric IV potassium infusion rates > 0.5 mEq/kg/hr.',
      precautionsAr: 'تخطيط القلب المستمر إلزامي عند تجاوز سرعة التسريب 0.5 مللي مكافئ/كجم/ساعة لدى الأطفال.',
      citation: {
        bookId: 'dipiro-13th-ed',
        bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
        chapterId: 'dipiro-ch83-endocrine-dka',
        chapterTitle: 'Chapter 83: Hyperglycemic Crises — DKA & HHS',
        sectionId: 'dipiro-endo-sec1',
        pageRange: 'pp. 1190–1228',
        evidenceGrade: 'ADA / DiPiro Class I',
        verbatimExcerpt: 'If K+ < 3.3 mEq/L: HOLD insulin and infuse KCl 20–40 mEq/hr until K+ >= 3.3 mEq/L to prevent lethal cardiac arrhythmias.'
      }
    },
    renalAdjustments: [
      {
        organSystem: 'renal',
        renalMetric: 'CrCl (Cockcroft-Gault, mL/min)',
        thresholdLabel: 'Oliguria / Anuria (Urine Output < 0.5 mL/kg/hr), CrCl < 30 mL/min, or Serum K+ > 5.2 mEq/L',
        thresholdLabelAr: 'شح البول أو انقطاعه (< 0.5 مل/كجم/ساعة) أو تصفية الكرياتينين CrCl < 30 مل/دقيقة أو البوتاسيوم > 5.2',
        recommendation: 'Withhold potassium supplementation until urine output ≥ 0.5 mL/kg/hr is verified AND serum K+ is ≤ 5.2 mEq/L. In severe renal impairment (CrCl < 30 mL/min), reduce maintenance KCl dose by 50% and monitor K+ every 2 hours during acute repletion.',
        recommendationAr: 'امتنع عن إعطاء البوتاسيوم حتى يتم التأكد من الإدرار البولي (≥ 0.5 مل/كجم/ساعة) وأن البوتاسيوم ≤ 5.2 مللي مكافئ/لتر.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch83-endocrine-dka',
          chapterTitle: 'Chapter 83: Hyperglycemic Crises — DKA & HHS',
          sectionId: 'dipiro-endo-sec1',
          pageRange: 'pp. 1190–1228',
          evidenceGrade: 'ADA / DiPiro Class I',
          verbatimExcerpt: 'If K+ > 5.2 mEq/L: Do not give K+ initially, but recheck serum K+ every 2 hours.'
        }
      }
    ],
    hepaticAdjustments: [
      {
        organSystem: 'hepatic',
        isDocumentedChildPughRule: false,
        thresholdLabel: 'Hepatic Impairment / Cirrhosis (No Child-Pugh Dose Adjustment — Monitor K+ with MRA)',
        thresholdLabelAr: 'القصور الكبدي (لا يوجد تعديل خاص بتصنيف Child-Pugh — راقب البوتاسيوم مع سبيرونولاكتون)',
        recommendation: 'No Child-Pugh hepatic clearance adjustment exists (KCl is not metabolized by the liver). In cirrhotic patients receiving spironolactone + furosemide (100 mg : 40 mg ratio), avoid routine KCl supplementation unless documented hypokalemia (<3.5 mEq/L) is present.',
        recommendationAr: 'لا يتطلب تعديلاً كبدياً وفق Child-Pugh، لكن مرضى التليف الذين يتناولون سبيرونولاكتون معرضون لفرط البوتاسيوم؛ تجنب الإعطاء الروتيني إلا عند انخفاض البوتاسيوم.',
        citation: {
          bookId: 'stockleys-drug-interactions',
          bookTitle: "Stockley's Drug Interactions (13th Ed.)",
          chapterId: 'stockleys-sec2-cardiovascular-qtc-raas',
          chapterTitle: 'Section 2: Cardiovascular, Dual RAAS Blockade & Hyperkalemia',
          sectionId: 'stk-2-1',
          pageRange: 'pp. 412–640',
          evidenceGrade: 'Stockley Severity: CRITICAL',
          verbatimExcerpt: 'Combining ACEi/ARB/ARNI with mineralocorticoid receptor antagonists (MRAs) or Trimethoprim causes severe, potentially fatal hyperkalemia (K+ > 6.0 mEq/L).'
        }
      }
    ],
    contraindicationsAndWarnings: [
      {
        type: 'boxed_warning',
        severity: 'absolute',
        title: 'NEVER Administer Undiluted IV Push / Direct IV Bolus',
        titleAr: 'يُمنع منعاً باتاً الإعطاء الوريدي المباشر غير المخفف (IV Push)',
        description: 'Direct IV push of concentrated Potassium Chloride causes immediate hyperkalemic cardiac arrest and refractory ventricular fibrillation.',
        descriptionAr: 'الحقن الوريدي المباشر لكلوريد البوتاسيوم المركز يسبب توقف القلب الفوري والرجفان البطيني القاتل.',
        clinicalAction: 'Always dispense diluted in premixed IV bags. Never store concentrated KCl vials on general inpatient nursing units.',
        clinicalActionAr: 'يصرف دائماً مخففاً في أكياس محاليل جاهزة، ولا تحفظ الأمبولات المركزة في أجنحة التنويم العامة.',
        citation: {
          bookId: 'hospital-compendium',
          bookTitle: 'Hospital Dosing, Electrolytes & Critical Care Protocols',
          chapterId: 'hospital-compendium-protocols',
          chapterTitle: 'Adult & Pediatric Electrolyte Replacement Protocols',
          sectionId: 'hosp-sec2',
          pageRange: 'pp. 1–42',
          evidenceGrade: 'ISMP High-Alert Protocol',
          verbatimExcerpt: 'Peripheral IV Line: <= 10 mEq/hr, Max Concentration <= 40 mEq/L; Central Venous Line: <= 20 mEq/hr, Max Concentration <= 80 mEq/L (or 20 mEq/100 mL rider). Continuous ECG monitoring is required for ANY infusion rate > 10 mEq/hr.'
        }
      },
      {
        type: 'contraindication',
        severity: 'absolute',
        title: 'Hyperkalemia (Serum K+ > 5.2 mEq/L) or Anuric Renal Failure',
        titleAr: 'فرط بوتاسيوم الدم (> 5.2 مللي مكافئ/لتر) أو انقطاع البول',
        description: 'Contraindicated when serum K+ > 5.2 mEq/L, untreated Addison disease, or oliguria/anuria without renal replacement therapy.',
        descriptionAr: 'يمنع استخدامه عند ارتفاع البوتاسيوم > 5.2 مللي مكافئ/لتر أو انقطاع البول.',
        clinicalAction: 'Withhold all potassium sources and recheck serum K+ every 2 hours during DKA insulin infusion.',
        clinicalActionAr: 'أوقف جميع مصادر البوتاسيوم وأعد فحص البوتاسيوم كل ساعتين أثناء تسريب الإنسولين.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch83-endocrine-dka',
          chapterTitle: 'Chapter 83: Hyperglycemic Crises — DKA & HHS',
          sectionId: 'dipiro-endo-sec1',
          pageRange: 'pp. 1190–1228',
          evidenceGrade: 'ADA / DiPiro Class I',
          verbatimExcerpt: 'If K+ > 5.2 mEq/L: Do not give K+ initially, but recheck serum K+ every 2 hours.'
        }
      }
    ],
    interactions: [
      {
        interactingAgent: 'Spironolactone / Eplerenone + ACEi / ARB / ARNI (Sacubitril/Valsartan)',
        interactingAgentAr: 'سبيرونولاكتون / إبليرينون + مثبطات الإنزيم المحول / ساكوبيتريل-فالسارتان',
        severity: 'contraindicated',
        mechanism: 'Synergistic blockade of aldosterone-mediated potassium excretion in the distal nephron combined with exogenous potassium loading precipitates life-threatening hyperkalemia (K+ > 6.0 mEq/L).',
        mechanismAr: 'تثبيط إطراح البوتاسيوم عبر الألدوستيرون مع إعطاء بوتاسيوم خارجي يؤدي إلى فرط بوتاسيوم قاتل.',
        clinicalManagement: 'Discontinue routine oral/IV KCl supplementation when initiating Spironolactone or Sacubitril/Valsartan unless acute hypokalemia is documented.',
        clinicalManagementAr: 'أوقف مكملات البوتاسيوم الروتينية فور البدء بدواء سبيرونولاكتون أو ساكوبيتريل/فالسارتان.',
        citation: {
          bookId: 'stockleys-drug-interactions',
          bookTitle: "Stockley's Drug Interactions (13th Ed.)",
          chapterId: 'stockleys-sec2-cardiovascular-qtc-raas',
          chapterTitle: 'Section 2: Cardiovascular, Dual RAAS Blockade & Hyperkalemia',
          sectionId: 'stk-2-2',
          pageRange: 'Section 2.2',
          evidenceGrade: 'Stockley Severity: CRITICAL',
          verbatimExcerpt: 'Triple Potassium-Retaining Regimens (ACEi/ARB/ARNI + MRA + KCl or TMP-SMX): Mechanism: Synergistic reduction in aldosterone-mediated distal tubular potassium secretion combined with exogenous K+ load.'
        }
      }
    ],
    monitoringParameters: [
      {
        parameter: 'Serum Potassium (K+) & Magnesium (Mg2+)',
        parameterAr: 'بوتاسيوم ومغنيسيوم المصل',
        frequency: 'Every 2–4 hours in acute DKA/ICU infusion; 4–6 hours after intermittent IV repletion',
        targetRange: 'Serum K+ 4.0–5.0 mEq/L; Serum Mg2+ ≥ 2.0 mg/dL',
        actionIfAbnormal: 'Always check and replete serum Magnesium (target ≥ 2.0 mg/dL with MgSO4 2 g IV) because hypomagnesemia causes refractory renal potassium wasting.',
        actionIfAbnormalAr: 'افحص وعوض المغنيسيوم دائماً (الهدف ≥ 2.0 ملغ/دسل) لأن نقص المغنيسيوم يسبب نقص بوتاسيوم معنداً للعلاج.'
      },
      {
        parameter: 'Continuous ECG Telemetry & IV Infusion Site',
        parameterAr: 'المراقبة القلبية المستمرة (ECG) وموضع القسطرة الوريدية',
        frequency: 'Continuous ECG required for IV rates > 10 mEq/hr; hourly peripheral IV site inspection',
        targetRange: 'Normal T-wave morphology (no peaked T-waves or QRS widening); no phlebitis',
        actionIfAbnormal: 'Stop infusion immediately if peaked T-waves appear or if extravasation/severe phlebitis occurs.',
        actionIfAbnormalAr: 'أوقف التسريب فوراً عند ظهور موجات T المؤنفة أو التهاب الوريد.'
      }
    ],
    administrationGuidelines: [
      {
        title: 'Peripheral vs. Central Venous Infusion Rate & Concentration Limits + ECG Telemetry',
        titleAr: 'حدود التركيز وسرعة التسريب عبر الوريد الطرفي مقابل المركزي وإلزامية تخطيط القلب',
        instruction: 'Peripheral IV Line: Maximum infusion rate ≤ 10 mEq/hr; maximum concentration ≤ 40 mEq/L (to prevent chemical phlebitis, pain, and venous sclerosis). Central Venous Catheter (CVC): Maximum infusion rate ≤ 20 mEq/hr in general ICU repletion (up to 20–40 mEq/hr in acute DKA with K+ < 3.3 mEq/L); maximum concentration ≤ 80 mEq/L (or 20 mEq/100 mL central line rider). Continuous ECG telemetry is MANDATORY for any infusion rate > 10 mEq/hr.',
        instructionAr: 'الوريد الطرفي: أقصى سرعة ≤ 10 مللي مكافئ/ساعة وأقصى تركيز ≤ 40 مللي مكافئ/لتر. الوريد المركزي: أقصى سرعة ≤ 20 مللي مكافئ/ساعة (وحتى 20–40 في DKA) وأقصى تركيز ≤ 80 مللي مكافئ/لتر (أو 20 مللي مكافئ/100 مل عبر مضخة ذكية)، مع إلزامية مراقبة تخطيط القلب المستمرة (ECG) لأي سرعة > 10 مللي مكافئ/ساعة.',
        infusionRateNote: 'Infuse strictly via smart infusion pump; always check and replete concurrent hypomagnesemia (MgSO4 2 g IV) to prevent ROMK-mediated refractory kaliuresis.'
      }
    ],
    linkedTopicIds: ['topic-dka', 'topic-heart-failure'],
    linkedCalculatorIds: ['anion_gap', 'crcl', 'qtc_calc'],
    primaryCitations: [
      {
        bookId: 'dipiro-13th-ed',
        bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
        chapterId: 'dipiro-ch83-endocrine-dka',
        chapterTitle: 'Chapter 83: Hyperglycemic Crises — DKA & HHS',
        sectionId: 'dipiro-endo-sec1',
        pageRange: 'pp. 1190–1228',
        evidenceGrade: 'ADA / DiPiro Class I',
        verbatimExcerpt: 'If K+ < 3.3 mEq/L: HOLD insulin and infuse KCl 20–40 mEq/hr until K+ >= 3.3 mEq/L to prevent lethal cardiac arrhythmias and respiratory muscle weakness.'
      },
      {
        bookId: 'hospital-compendium',
        bookTitle: 'Hospital Dosing, Electrolytes & Critical Care Protocols',
        chapterId: 'hospital-compendium-protocols',
        chapterTitle: 'Adult & Pediatric Electrolyte Replacement Protocols',
        sectionId: 'hosp-sec2',
        pageRange: 'pp. 1–42',
        evidenceGrade: 'ISMP High-Alert Protocol',
        verbatimExcerpt: 'Peripheral IV Line: <= 10 mEq/hr, Max Concentration <= 40 mEq/L; Central Venous Line: <= 20 mEq/hr, Max Concentration <= 80 mEq/L (or 20 mEq/100 mL rider). Continuous ECG monitoring is required for ANY infusion rate > 10 mEq/hr.'
      }
    ]
  },
  {
    id: 'drug-norepinephrine',
    slug: 'norepinephrine-levophed',
    genericName: 'Norepinephrine Bitartrate',
    genericNameAr: 'نورإبينفرين (Norepinephrine / Levophed)',
    brandNames: ['Levophed'],
    pharmacologicClass: 'Alpha-1 and Beta-1 Adrenergic Agonist (First-Line Vasopressor)',
    pharmacologicClassAr: 'ناهض مستقبلات ألفا-1 وبيتا-1 الأدرينالية (رافع الضغط الأول)',
    therapeuticCategory: 'Vasopressor; Cardiogenic, Septic & Hypovolemic Shock Support',
    therapeuticCategoryAr: 'رافع ضغط شرياني؛ الصدمة القلبية والإنتانية',
    atcCode: 'C01CA03',
    rxNormCui: '7512',
    isHighAlertMedication: true,
    highAlertNote: 'ISMP High-Alert Vasopressor: Infuse via central venous catheter whenever possible. Extravasation causes severe tissue ischemia and necrosis—treat immediately with subcutaneous Phentolamine (5–10 mg in 10 mL NS).',
    highAlertNoteAr: 'دواء عالي الخطورة: يعطى عبر قسطرة وريدية مركزية، وفي حال التسرب خارج الوريد يسبب نخر الأنسجة ويعالج فوراً بحقن فينتولامين موضعي تحت الجلد.',
    isPriorityPhase4Drug: true,
    overviewSummary: 'First-line vasopressor of choice in Cardiogenic Shock (Forrester Subset IV Cold and Wet ADHF with SBP < 90 mmHg) and Septic/Hypovolemic Shock to restore Mean Arterial Pressure (MAP ≥ 65 mmHg) with lower arrhythmic mortality than dopamine or epinephrine.',
    overviewSummaryAr: 'رافع الضغط الشرياني الأول في الصدمة القلبية (النمط الرابع البارد والرطب مع ضغط انقباضي < 90 مم زئبق) والصدمة الإنتانية لاستعادة ضغط التروية الوسطي (MAP ≥ 65 mmHg) مع معدل أقل لاضطرابات النظم مقارنة بالدوبامين.',
    mechanismOfAction: 'Potent alpha-1 adrenergic receptor agonist producing arterial and venous vasoconstriction (increasing systemic vascular resistance and mean arterial pressure) combined with modest beta-1 adrenergic agonist activity that maintains myocardial contractility and stroke volume without excessive beta-2-mediated tachycardia.',
    mechanismOfActionAr: 'ناهض قوي لمستقبلات ألفا-1 يسبب تقبضاً وعائياً شريانياً ووريدياً لرفع المقاومة الوعائية وضغط التروية التاجية، مع تنبيه معتدل لمستقبلات بيتا-1 يحافظ على قلوصية عضلة القلب دون تسرع قلب مفرط.',
    pharmacokinetics: {
      onset: 'IV: Immediate (1–2 minutes)',
      peak: 'Rapid; steady-state plasma response within 5 minutes of titration',
      halfLife: '2–2.5 minutes (effects cease 1–2 minutes after stopping infusion)',
      metabolism: 'Inactivated by Catechol-O-Methyltransferase (COMT) and Monoamine Oxidase (MAO)',
      elimination: 'Renal excretion of inactive metabolites (VMA, normetanephrine)'
    },
    indications: [
      {
        indication: 'Cardiogenic Shock / ADHF Subset IV (Cold & Wet with Hypotension SBP < 90 mmHg)',
        indicationAr: 'الصدمة القلبية / قصور القلب الحاد اللاتعاوضي (النمط الرابع البارد والرطب مع هبوط الضغط)',
        patientPopulation: 'Adults with Cardiogenic Shock (CI < 2.2 L/min/m², PCWP > 18 mmHg, SBP < 90 mmHg or MAP < 65 mmHg)',
        evidenceStrength: 'Class I / IIa (SOAP II Trial)',
        clinicalNotes: 'Preferred first-line vasopressor over Dopamine in cardiogenic shock because the SOAP II trial demonstrated significantly higher rates of arrhythmias and higher 28-day mortality with dopamine in the cardiogenic shock subgroup. Combine with Dobutamine or Milrinone once MAP ≥ 65 mmHg is restored.',
        clinicalNotesAr: 'رافع الضغط المفضل على الدوبامين في الصدمة القلبية (دراسة SOAP II أثبتت أن الدوبامين يزيد اضطرابات النظم والوفيات في الصدمة القلبية). يدمج مع الدوبوتامين بعد استعادة MAP ≥ 65.',
        citation: {
          bookId: 'accp-cardiology-2026',
          bookTitle: 'ACCP Cardiology Pharmacy Preparatory Review & Recertification Course (2026)',
          chapterId: 'accp-cardio-2026-ch1-adhf-shock',
          chapterTitle: 'Chapter 1: Acute Decompensated Heart Failure & Cardiogenic Shock',
          sectionId: 'bccp-c1-s3',
          pageRange: 'BCCP pp. 1-45 to 1-74',
          evidenceGrade: 'ACCP 2026 / AHA Cardiogenic Shock',
          verbatimExcerpt: 'Norepinephrine (0.02–1 mcg/kg/min): First-line vasopressor in cardiogenic shock with severe hypotension (SBP < 80–90 mmHg); superior to dopamine (fewer arrhythmias and lower mortality in SOAP II cardiogenic shock subgroup) and epinephrine (less lactic acidosis and refractory tachycardia).'
        }
      },
      {
        indication: 'Refractory Hypovolemic / Septic Shock in Severe DKA (Fluid-Refractory Hypotension)',
        indicationAr: 'الصدمة المعندة على السوائل في الحماض الكيتوني السكري الشديد أو الإنتان',
        patientPopulation: 'Critically ill adults with MAP < 65 mmHg despite initial 0.9% NaCl crystalloid resuscitation',
        evidenceStrength: 'Class I (Strong)',
        clinicalNotes: 'Always infuse 0.9% NaCl (15–20 mL/kg/hr in first hour) concurrently; vasopressors cannot substitute for intravascular volume restoration in DKA.',
        clinicalNotesAr: 'يجب تعويض الحجم الوعائي بالمحلول الملحي 0.9% بالتزامن؛ روافع الضغط لا تغني عن الإماهة الوريدية في DKA.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch15-hf',
          chapterTitle: 'Chapter 15: Heart Failure',
          sectionId: 'dipiro-hf-sec7',
          pageRange: 'pp. 230–248',
          evidenceGrade: 'Class I / IIa',
          verbatimExcerpt: 'If SBP < 90 mmHg with end-organ hypoperfusion (cardiogenic shock), initiate Norepinephrine (preferred vasopressor over dopamine due to lower arrhythmia mortality in SOAP II trial) alongside inotropic support (Dobutamine 2–20 mcg/kg/min or Milrinone 0.125–0.5 mcg/kg/min).'
        }
      }
    ],
    adultDosing: [
      {
        id: 'norepi-cardiogenic-shock',
        indication: 'Cardiogenic Shock & Severe Hypotension in ADHF (Subset IV)',
        indicationAr: 'الصدمة القلبية وهبوط الضغط الشديد في قصور القلب الحاد (النمط الرابع)',
        route: 'Continuous IV Infusion (Central Venous Catheter)',
        initialDose: '0.02–0.05 mcg/kg/min (or 2–5 mcg/min) continuous IV infusion',
        maintenanceOrTargetDose: '0.05–0.5 mcg/kg/min titrated to maintain MAP ≥ 65 mmHg',
        maxDose: 'Up to 1–3 mcg/kg/min in refractory shock (evaluate for mechanical circulatory support/IABP/Impella if >0.5 mcg/kg/min)',
        titrationSchedule: 'Titrate every 2–5 minutes by 0.02–0.05 mcg/kg/min to achieve target MAP ≥ 65 mmHg and restore coronary/renal perfusion pressure.',
        titrationScheduleAr: 'تعدل الجرعة كل 2–5 دقائق بمقدار 0.02–0.05 ميكروغرام/كجم/دقيقة للوصول إلى MAP ≥ 65 مم زئبق.',
        clinicalPearl: 'Avoid excessive vasoconstriction (MAP > 75–80 mmHg) in cardiogenic shock, as elevated afterload further reduces left ventricular stroke volume.',
        clinicalPearlAr: 'تجنب رفع الضغط الوسطي بشكل مفرط (> 75–80 مم زئبق) في الصدمة القلبية لأن زيادة الحمل البعدي تقلل نتاج البطين الأيسر.',
        citation: {
          bookId: 'accp-cardiology-2026',
          bookTitle: 'ACCP Cardiology Pharmacy Course (2026)',
          chapterId: 'accp-cardio-2026-ch1-adhf-shock',
          chapterTitle: 'Chapter 1: Acute Decompensated Heart Failure & Cardiogenic Shock',
          sectionId: 'bccp-c1-s3',
          pageRange: 'BCCP pp. 1-45 to 1-74',
          evidenceGrade: 'ACCP 2026 / AHA Class IIa',
          verbatimExcerpt: 'Norepinephrine (0.02–1 mcg/kg/min): First-line vasopressor in cardiogenic shock with severe hypotension (SBP < 80–90 mmHg).'
        }
      }
    ],
    pediatricDosing: {
      isSupportedInSources: true,
      summary: 'In pediatric fluid-refractory hypotensive shock: initiate continuous IV infusion at 0.05–0.1 mcg/kg/min via central line (or intraosseous access) and titrate to age-appropriate MAP targets.',
      summaryAr: 'في الصدمة المعندة على السوائل لدى الأطفال: يبدأ بجرعة 0.05–0.1 ميكروغرام/كجم/دقيقة عبر خط مركزي وتعدل حسب ضغط التروية المستهدف للعمر.',
      weightBasedDose: '0.05–0.1 mcg/kg/min initial IV infusion; titrate up to max 1–2 mcg/kg/min',
      precautions: 'Ensure adequate intravascular volume repletion before escalating vasopressor doses in children.',
      precautionsAr: 'تأكد من تعويض السوائل الوريدية قبل رفع جرعة النورإبينفرين لدى الأطفال.',
      citation: {
        bookId: 'hospital-compendium',
        bookTitle: 'Hospital Dosing, Electrolytes & Critical Care Protocols',
        chapterId: 'hospital-compendium-protocols',
        chapterTitle: 'ICU Vasopressor & Inotrope Infusions',
        sectionId: 'hosp-sec6',
        pageRange: 'pp. 1–42',
        evidenceGrade: 'Surviving Sepsis / PALS Protocol',
        verbatimExcerpt: 'Norepinephrine: 4 mg / 250 mL D5W or NS (16 mcg/mL), Start 0.02–0.05 mcg/kg/min (2–5 mcg/min); Titrate to MAP >= 65 mmHg.'
      }
    },
    renalAdjustments: [
      {
        organSystem: 'renal',
        renalMetric: 'CrCl (Cockcroft-Gault, mL/min)',
        thresholdLabel: 'All CrCl / AKI / CRRT Stages (No Renal Dose Reduction)',
        thresholdLabelAr: 'جميع درجات تصفية الكرياتينين (CrCl) والغسيل المستمر',
        recommendation: 'No renal dose adjustment required; cleared rapidly via tissue/hepatic COMT and MAO enzymes. Titrate strictly to hemodynamic response (MAP ≥ 65 mmHg and urine output ≥ 0.5 mL/kg/hr).',
        recommendationAr: 'لا يتطلب تعديل الجرعة في القصور الكلوي؛ يستقلب عبر إنزيمات COMT وMAO وتعدل الجرعة حسب الاستجابة الهيموديناميكية.',
        citation: {
          bookId: 'accp-cardiology-2026',
          bookTitle: 'ACCP Cardiology Pharmacy Course (2026)',
          chapterId: 'accp-cardio-2026-ch1-adhf-shock',
          chapterTitle: 'Chapter 1: Acute Decompensated Heart Failure & Cardiogenic Shock',
          sectionId: 'bccp-c1-s3',
          pageRange: 'BCCP pp. 1-45 to 1-74',
          evidenceGrade: 'ACCP 2026',
          verbatimExcerpt: 'Norepinephrine (0.02–1 mcg/kg/min): First-line vasopressor in cardiogenic shock with severe hypotension.'
        }
      }
    ],
    hepaticAdjustments: [
      {
        organSystem: 'hepatic',
        isDocumentedChildPughRule: false,
        thresholdLabel: 'Hepatic Impairment / Shock Liver (No Child-Pugh Dose Adjustment — Titrate to MAP)',
        thresholdLabelAr: 'القصور الكبدي (لا يوجد تعديل خاص بتصنيف Child-Pugh — تضبط الجرعة حسب ضغط التروية MAP)',
        recommendation: 'No Child-Pugh dose adjustment required; titrate dynamically to arterial blood pressure (MAP ≥ 65 mmHg) and serum lactate clearance.',
        recommendationAr: 'لا يتطلب تعديلاً وفق Child-Pugh؛ تضبط الجرعة ديناميكياً حسب ضغط الدم الشرياني وتصفية اللاكتات.',
        citation: {
          bookId: 'accp-cardiology-2026',
          bookTitle: 'ACCP Cardiology Pharmacy Course (2026)',
          chapterId: 'accp-cardio-2026-ch1-adhf-shock',
          chapterTitle: 'Chapter 1: Acute Decompensated Heart Failure & Cardiogenic Shock',
          sectionId: 'bccp-c1-s3',
          pageRange: 'BCCP pp. 1-45 to 1-74',
          evidenceGrade: 'ACCP 2026',
          verbatimExcerpt: 'Norepinephrine (0.02–1 mcg/kg/min): First-line vasopressor in cardiogenic shock.'
        }
      }
    ],
    contraindicationsAndWarnings: [
      {
        type: 'boxed_warning',
        severity: 'critical',
        title: 'Extravasation Tissue Necrosis & Phentolamine Antidote Protocol',
        titleAr: 'نخر الأنسجة عند التسرب الوريدي وبروتوكول الترياق (Phentolamine)',
        description: 'Extravasation of norepinephrine into perivascular tissues causes intense alpha-1 vasoconstriction and sloughing/necrosis.',
        descriptionAr: 'تسرب النورإبينفرين خارج الوعاء الدموي يسبب تقبضاً وعائياً شديداً وتموت الأنسجة.',
        clinicalAction: 'If extravasation occurs: stop infusion, aspirate residual drug from cannula before removing, and infiltrate affected area immediately with Phentolamine 5–10 mg diluted in 10–15 mL of 0.9% NaCl using a fine hypodermic needle.',
        clinicalActionAr: 'في حال التسرب: أوقف الضخ، اسحب الدواء المتبقي عبر القسطرة قبل إزالتها، واحقن الترياق فينتولامين (5–10 ملغ مخففاً في 10–15 مل محلول ملحي) موضعياً تحت الجلد.',
        citation: {
          bookId: 'hospital-compendium',
          bookTitle: 'Hospital Dosing, Electrolytes & Critical Care Protocols',
          chapterId: 'hospital-compendium-protocols',
          chapterTitle: 'ICU Vasopressor & Inotrope Infusions',
          sectionId: 'hosp-sec6',
          pageRange: 'pp. 1–42',
          evidenceGrade: 'ICU Safety Standard',
          verbatimExcerpt: 'Extravasation Antidote: Phentolamine 5–10 mg diluted in 10–15 mL NS infiltrated subcutaneously around site.'
        }
      },
      {
        type: 'precaution',
        severity: 'major',
        title: 'Uncorrected Hypovolemia',
        titleAr: 'نقص الحجم الوعائي غير المصحح',
        description: 'Using norepinephrine in hypovolemic patients without volume resuscitation causes severe renal, mesenteric, and digital ischemia.',
        descriptionAr: 'إعطاء النورإبينفرين لمريض يعاني من التجفاف دون تعويض السوائل يسبب إقفاراً كلوياً ومعوياً شديداً.',
        clinicalAction: 'Correct intravascular volume deficit prior to or concurrently with norepinephrine initiation.',
        clinicalActionAr: 'عوض نقص السوائل الوريدية قبل أو بالتزامن مع بدء النورإبينفرين.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch15-hf',
          chapterTitle: 'Chapter 15: Heart Failure',
          sectionId: 'dipiro-hf-sec7',
          pageRange: 'pp. 230–248',
          evidenceGrade: 'Class I',
          verbatimExcerpt: 'Subset IV (Cold and Wet — Hypoperfused & Congested / Cardiogenic Shock): Stabilize blood pressure first with Norepinephrine if hypotensive, then add IV inotrope (Dobutamine or Milrinone) to restore cardiac output.'
        }
      }
    ],
    interactions: [
      {
        interactingAgent: 'Monoamine Oxidase Inhibitors (MAOIs, Linezolid) & Tricyclic Antidepressants',
        interactingAgentAr: 'مثبطات أكسيداز أحادي الأمين (لينيزوليد، MAOIs) ومضادات الاكتئاب ثلاثية الحلقات',
        severity: 'major',
        mechanism: 'Inhibition of norepinephrine metabolism (MAO) or neuronal reuptake (TCAs) causes extreme, prolonged hypertensive crisis and arrhythmias.',
        mechanismAr: 'تثبيط استقلاب النورإبينفرين أو إعادة قبطه العصبي يسبب ارتفاعاً شديداً ومطولاً في ضغط الدم.',
        clinicalManagement: 'If norepinephrine is required in patients receiving Linezolid or TCAs, initiate at 1/4 to 1/2 the usual starting dose (e.g., 0.01 mcg/kg/min) with invasive arterial line monitoring.',
        clinicalManagementAr: 'عند الضرورة القصوى لدى مريض يتناول لينيزوليد، ابدأ بربع أو نصف الجرعة المعتادة مع مراقبة شريانية غازية.',
        citation: {
          bookId: 'stockleys-drug-interactions',
          bookTitle: "Stockley's Drug Interactions (13th Ed.)",
          chapterId: 'stockleys-sec3-antimicrobials-cns-chelation',
          chapterTitle: 'Section 3: Linezolid MAOI & Adrenergic Interactions',
          sectionId: 'stk-3-1',
          pageRange: 'Section 3.1',
          evidenceGrade: 'Stockley Severity: MAJOR',
          verbatimExcerpt: 'Linezolid is a reversible, non-selective monoamine oxidase inhibitor (MAOI); reduce initial doses of vasopressors (norepinephrine, epinephrine, dopamine) and titrate carefully to prevent severe hypertensive response.'
        }
      }
    ],
    monitoringParameters: [
      {
        parameter: 'Mean Arterial Pressure (MAP) & Invasive Arterial Blood Pressure',
        parameterAr: 'ضغط الدم الشرياني الوسطي (MAP) والضغط الغازي',
        frequency: 'Continuous arterial line waveform or q2–5min during titration, then q15min',
        targetRange: 'MAP ≥ 65 mmHg; Cardiac Index ≥ 2.2 L/min/m²',
        actionIfAbnormal: 'Wean gradually as shock resolves; abrupt discontinuation causes precipitous rebound hypotension.',
        actionIfAbnormalAr: 'يتم الفطام تدريجياً عند تحسن الصدمة؛ الإيقاف المفاجئ يسبب هبوط ضغط ارتدادي حاد.'
      },
      {
        parameter: 'Serum Lactate, Urine Output, & Distal Extremity Perfusion',
        parameterAr: 'لاكتات المصل، الإدرار البولي، وتروية الأطراف',
        frequency: 'Lactate q2–4h; urine output hourly; check fingers/toes q2h for cyanosis',
        targetRange: 'Lactate < 2.0 mmol/L; Urine output ≥ 0.5 mL/kg/hr; warm extremities',
        actionIfAbnormal: 'In cardiogenic shock with rising lactate despite MAP ≥ 65 mmHg, add Dobutamine (2–20 mcg/kg/min) to augment cardiac output.',
        actionIfAbnormalAr: 'في الصدمة القلبية مع استمرار ارتفاع اللاكتات رغم MAP ≥ 65، أضف الدوبوتامين لتحسين النتاج القلبي.'
      }
    ],
    administrationGuidelines: [
      {
        title: 'Diluent Selection (D5W Required to Prevent Oxidative Degradation)',
        titleAr: 'اختيار المحلول المخفف (الدكستروز 5% لحماية الدواء من الأكسدة)',
        instruction: 'Dilute standard concentration (4 mg or 8 mg in 250 mL) in Dextrose 5% in Water (D5W) or D5NS. Standard 0.9% NaCl alone lacks dextrose protection against oxidation of catecholamines, though pharmacy-prepared NS bags with stability data may be used short-term in DKA.',
        instructionAr: 'يخفف قياسياً (4 ملغ أو 8 ملغ في 250 مل) في دكستروز 5% في الماء (D5W) أو D5NS لحماية الكاتيكولامين من الأكسدة وفقدان الفعالية.',
        infusionRateNote: 'Infuse via dedicated lumen of a central venous catheter; never administer bolus medications through the vasopressor lumen.',
        compatibilityNote: 'Incompatible with alkaline solutions (Sodium Bicarbonate) which inactivate norepinephrine.'
      }
    ],
    linkedTopicIds: ['topic-heart-failure', 'topic-dka'],
    linkedCalculatorIds: ['crcl', 'qtc_calc'],
    primaryCitations: [
      {
        bookId: 'accp-cardiology-2026',
        bookTitle: 'ACCP Cardiology Pharmacy Preparatory Review & Recertification Course (2026)',
        chapterId: 'accp-cardio-2026-ch1-adhf-shock',
        chapterTitle: 'Chapter 1: Acute Decompensated Heart Failure & Cardiogenic Shock',
        sectionId: 'bccp-c1-s3',
        pageRange: 'BCCP pp. 1-45 to 1-74',
        evidenceGrade: 'ACCP 2026 / SOAP II Trial',
        verbatimExcerpt: 'Norepinephrine (0.02–1 mcg/kg/min): First-line vasopressor in cardiogenic shock with severe hypotension (SBP < 80–90 mmHg); superior to dopamine (fewer arrhythmias and lower mortality in SOAP II cardiogenic shock subgroup).'
      },
      {
        bookId: 'dipiro-13th-ed',
        bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
        chapterId: 'dipiro-ch15-hf',
        chapterTitle: 'Chapter 15: Heart Failure',
        sectionId: 'dipiro-hf-sec7',
        pageRange: 'pp. 230–248',
        evidenceGrade: 'Class I / IIa',
        verbatimExcerpt: 'If SBP < 90 mmHg with end-organ hypoperfusion (cardiogenic shock), initiate Norepinephrine (preferred vasopressor over dopamine due to lower arrhythmia mortality in SOAP II trial) alongside inotropic support.'
      }
    ]
  },
  {
    id: 'drug-sacubitril-valsartan',
    slug: 'sacubitril-valsartan-entresto',
    genericName: 'Sacubitril / Valsartan',
    genericNameAr: 'ساكوبيتريل / فالسارتان (Sacubitril/Valsartan - Entresto)',
    brandNames: ['Entresto'],
    pharmacologicClass: 'Angiotensin Receptor–Neprilysin Inhibitor (ARNI)',
    pharmacologicClassAr: 'مثبط مستقبلات الأنجيوتنسين والنبرليسين (ARNI)',
    therapeuticCategory: 'First-Line Pillar 1 HFrEF Guideline-Directed Medical Therapy (GDMT)',
    therapeuticCategoryAr: 'الركيزة الأولى المفضلة في العلاج الموجه بالإرشادات لقصور القلب (HFrEF)',
    atcCode: 'C09DX04',
    rxNormCui: '1656340',
    isHighAlertMedication: false,
    isPriorityPhase4Drug: true,
    overviewSummary: 'First-in-class Angiotensin Receptor-Neprilysin Inhibitor (ARNI) and preferred Pillar 1 RAAS modulator in HFrEF (LVEF ≤ 40%), reducing cardiovascular death and HF hospitalization by 20% over enalapril (PARADIGM-HF) and safe for in-hospital initiation after ADHF stabilization (PIONEER-HF).',
    overviewSummaryAr: 'الخيار الأول المفضل من الركيزة الأولى لعلاج قصور القلب انقباضي البطين (HFrEF)، حيث يخفض الوفيات القلبية والاستشفاء بنسبة 20% مقارنة بـ إينالابريل (دراسة PARADIGM-HF)، مع إلزامية فترة غسيل 36 ساعة عند التحويل من مثبطات ACE.',
    mechanismOfAction: 'Dual neurohormonal modulation: Sacubitril (prodrug metabolized to LBQ657) inhibits neprilysin, preventing degradation of vasoactive natriuretic peptides (ANP, BNP, CNP) and bradykinin to promote natriuresis, diuresis, vasodilation, and anti-fibrotic remodeling; Valsartan selectively blocks AT1 receptors to inhibit vasoconstriction, aldosterone release, and maladaptive cardiac hypertrophy.',
    mechanismOfActionAr: 'تعديل عصبي هرموني مزدوج: يثبط ساكوبيتريل إنزيم النبرليسين فيزيد الببتيدات المدرة للصوديوم (BNP/ANP) ويوسع الأوعية، بينما يحجب فالسارتان مستقبلات الأنجيوتنسين AT1 لمنع التقبض الوعائي وإفراز الألدوستيرون.',
    pharmacokinetics: {
      onset: 'Neprilysin inhibition & AT1 blockade within 1–2 hours; hemodynamic NT-proBNP reduction within 1 week (PIONEER-HF)',
      peak: 'Sacubitril: 0.5 hr (active LBQ657: 2 hr); Valsartan: 1.5–2 hours',
      halfLife: 'Sacubitril: ~1.4 hr; LBQ657: ~11.5 hr; Valsartan: ~9.9 hr',
      metabolism: 'Sacubitril rapidly converted by esterases to LBQ657; minimal CYP450 metabolism',
      elimination: 'Sacubitril/LBQ657: 52–68% renal, 37–48% fecal; Valsartan: ~86% fecal/biliary, ~13% renal'
    },
    indications: [
      {
        indication: 'Heart Failure with Reduced Ejection Fraction (HFrEF, LVEF ≤ 40%, NYHA Class II–III)',
        indicationAr: 'قصور القلب ذو الكسر القذفي المنخفض (HFrEF، LVEF ≤ 40%)',
        patientPopulation: 'Adults with symptomatic HFrEF (de novo or transitioning from ACEi/ARB)',
        evidenceStrength: 'Class I, LOE A (PARADIGM-HF & PIONEER-HF)',
        clinicalNotes: 'Preferred first-line RAAS blocker over ACEi or ARB. Can be initiated de novo in hospitalized ADHF patients once hemodynamically stable (SBP ≥ 100 mmHg, no IV vasodilators or IV diuretic escalation for 6 hours, no IV inotropes for 24 hours).',
        clinicalNotesAr: 'يفضل كخط أول على مثبطات ACE وحاصرات ARB. يمكن البدء به داخل المستشفى بعد استقرار حالة قصور القلب الحاد (ضغط انقباضي ≥ 100 مم زئبق وعدم الحاجة لمقويات القلوصية لمدة 24 ساعة).',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch15-hf',
          chapterTitle: 'Chapter 15: Heart Failure',
          sectionId: 'dipiro-hf-sec3',
          pageRange: 'pp. 198–205',
          evidenceGrade: 'Class I (LOE A)',
          verbatimExcerpt: 'ARNI (Sacubitril/Valsartan) is recommended as first-line RAAS inhibition in NYHA class II–III HFrEF to reduce morbidity and mortality (PARADIGM-HF trial demonstrated a 20% relative risk reduction in CV death or HF hospitalization vs. enalapril).'
        }
      },
      {
        indication: 'Heart Failure with Mildly Reduced or Preserved Ejection Fraction (HFmrEF / HFpEF)',
        indicationAr: 'قصور القلب ذو الكسر القذفي المعتدل أو المحفوظ (HFmrEF / HFpEF)',
        patientPopulation: 'Adults with LVEF 41–49% or LVEF ≥ 50% (particularly LVEF below normal)',
        evidenceStrength: 'Class IIb, LOE B-R (PARAGON-HF)',
        clinicalNotes: 'May be considered to decrease HF hospitalizations, particularly among patients with LVEF on the lower end of the spectrum.',
        clinicalNotesAr: 'يمكن النظر في استخدامه لتقليل الاستشفاء بسبب قصور القلب خاصة عند المرضى الذين يقع الكسر القذفي لديهم في الحد الأدنى من الطيف.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch15-hf',
          chapterTitle: 'Chapter 15: Heart Failure',
          sectionId: 'dipiro-hf-sec8',
          pageRange: 'pp. 240–248',
          evidenceGrade: 'Class IIb (LOE B-R)',
          verbatimExcerpt: 'In HFmrEF (LVEF 41%–49%) and HFpEF (LVEF >= 50%): SGLT2 inhibitors (Dapagliflozin, Empagliflozin) carry a Class 2a recommendation (DELIVER and EMPEROR-Preserved trials), while ARNI, MRA, and ARB carry Class 2b recommendations.'
        }
      }
    ],
    adultDosing: [
      {
        id: 'arni-standard-hfref',
        indication: 'HFrEF Standard Initiation (Transitioning from Moderate/High-Dose ACEi or ARB)',
        indicationAr: 'البدء القياسي في HFrEF (عند التحويل من جرعة متوسطة/عالية من ACEi أو ARB)',
        route: 'PO',
        initialDose: '49/51 mg PO twice daily (BID) — MUST observe a strict 36-hour washout after last ACEi dose',
        maintenanceOrTargetDose: '97/103 mg PO twice daily (BID)',
        maxDose: '97/103 mg PO BID',
        titrationSchedule: 'Double the dose every 2 to 4 weeks as tolerated by SBP (≥95–100 mmHg), serum K+ (<5.0–5.2 mEq/L), and renal function.',
        titrationScheduleAr: 'تضاعف الجرعة كل 2 إلى 4 أسابيع حسب تحمل ضغط الدم الانقباضي ووظائف الكلى والبوتاسيوم.',
        clinicalPearl: 'BNP is a substrate of neprilysin and rises pharmacologically on Sacubitril/Valsartan; use NT-proBNP (not BNP) to monitor HF decompensation.',
        clinicalPearlAr: 'يرتفع مستوى BNP دوائياً بسبب تثبيط النبرليسين؛ لذلك اعتمد على فحص NT-proBNP وليس BNP لمتابعة مريض قصور القلب.',
        citation: {
          bookId: 'accp-cardiology-2026',
          bookTitle: 'ACCP Cardiology Pharmacy Course (2026)',
          chapterId: 'accp-cardio-2026-ch2-chronic-hf',
          chapterTitle: 'Chapter 2: Chronic Heart Failure — 4-Pillar GDMT',
          sectionId: 'bccp-c2-s1',
          pageRange: 'BCCP pp. 1-75 to 1-110',
          evidenceGrade: 'Class I (LOE A)',
          verbatimExcerpt: 'Sacubitril/Valsartan (ARNI): Initial 24/26 mg or 49/51 mg PO BID; Target 97/103 mg PO BID. Mandatory 36-hour washout from ACEi.'
        }
      },
      {
        id: 'arni-lowdose-naive',
        indication: 'HFrEF Low-Dose Initiation (ACEi/ARB-Naive, Low Prior RAAS Dose, eGFR < 30, or Moderate Hepatic Child-Pugh B)',
        indicationAr: 'البدء بجرعة منخفضة (غير معالج سابقاً بمثبطات RAAS أو eGFR < 30 أو تليف Child-Pugh B)',
        route: 'PO',
        initialDose: '24/26 mg PO twice daily (BID)',
        maintenanceOrTargetDose: '97/103 mg PO twice daily (titrate via 49/51 mg BID every 2–4 weeks)',
        maxDose: '97/103 mg PO BID',
        titrationSchedule: '24/26 mg PO BID → 49/51 mg PO BID after 2–4 weeks → 97/103 mg PO BID after 2–4 weeks.',
        titrationScheduleAr: '24/26 ملغ مرتين يومياً ← 49/51 ملغ مرتين يومياً بعد 2–4 أسابيع ← 97/103 ملغ مرتين يومياً.',
        clinicalPearl: 'No washout period is required when switching from an ARB (e.g., Losartan, Valsartan, Candesartan); start Sacubitril/Valsartan at the next scheduled ARB dose time.',
        clinicalPearlAr: 'لا يلزم فترة غسيل عند التحويل من حاصرات مستقبلات الأنجيوتنسين (ARB)؛ ابدأ ساكوبيتريل/فالسارتان في موعد الجرعة التالية مباشرة.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch15-hf',
          chapterTitle: 'Chapter 15: Heart Failure',
          sectionId: 'dipiro-hf-sec3',
          pageRange: 'pp. 198–205',
          evidenceGrade: 'Class I (LOE A)',
          verbatimExcerpt: 'Initial dose: 49/51 mg PO BID (or 24/26 mg PO BID in patients not previously taking an ACEi/ARB, on low doses, eGFR < 30 mL/min/1.73 m2, or moderate hepatic impairment Child-Pugh B); titrate every 2–4 weeks to target 97/103 mg PO BID.'
        }
      }
    ],
    pediatricDosing: {
      isSupportedInSources: false,
      summary: 'Pediatric weight-tiered oral suspension/tablet dosing is not detailed in the primary adult DiPiro / ACCP Heart Failure reference chapters in this compendium; consult specialized pediatric cardiology protocols.',
      summaryAr: 'جرعات الأطفال التفصيلية غير مدرجة في فصول مراجع البالغين المعتمدة داخل النظام؛ يرجى الرجوع لبروتوكولات أمراض قلب الأطفال التخصصية.',
      precautions: 'Same absolute contraindication with concomitant ACE inhibitors (36-hour washout) and history of angioedema applies to all age groups.',
      precautionsAr: 'ينطبق نفس التحذير الصارم بعدم الجمع مع مثبطات ACE وفترة الغسيل (36 ساعة) على جميع الفئات العمرية.',
      citation: {
        bookId: 'dipiro-13th-ed',
        bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
        chapterId: 'dipiro-ch15-hf',
        chapterTitle: 'Chapter 15: Heart Failure',
        sectionId: 'dipiro-hf-sec3',
        pageRange: 'pp. 198–205',
        evidenceGrade: 'Class I (LOE A)',
        verbatimExcerpt: 'CRITICAL SAFETY RULE: A mandatory 36-hour washout period is required when switching from an ACE inhibitor to Sacubitril/Valsartan to prevent life-threatening angioedema.'
      }
    },
    renalAdjustments: [
      {
        organSystem: 'renal',
        renalMetric: 'eGFR (CKD-EPI, mL/min/1.73 m²)',
        thresholdLabel: 'Severe Renal Impairment (eGFR < 30 mL/min/1.73 m²)',
        thresholdLabelAr: 'القصور الكلوي الشديد (eGFR < 30 مل/دقيقة/1.73 م²)',
        recommendation: 'Reduce starting dose by 50% to 24/26 mg PO BID when eGFR < 30 mL/min/1.73 m². Titrate every 2–4 weeks to 49/51 mg BID and 97/103 mg BID as tolerated while monitoring SCr and K+ within 1–2 weeks of each dose adjustment. Do not initiate if baseline K+ > 5.2 mEq/L.',
        recommendationAr: 'اخفض جرعة البدء إلى 24/26 ملغ مرتين يومياً عندما يكون eGFR < 30 مل/دقيقة/1.73 م². ترفع تدريجياً كل 2–4 أسابيع مع مراقبة الكرياتينين والبوتاسيوم خلال 1–2 أسبوع من كل تعديل.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch15-hf',
          chapterTitle: 'Chapter 15: Heart Failure',
          sectionId: 'dipiro-hf-sec3',
          pageRange: 'pp. 198–205',
          evidenceGrade: 'Class I (LOE A)',
          verbatimExcerpt: 'Initial dose: 49/51 mg PO BID (or 24/26 mg PO BID in patients not previously taking an ACEi/ARB, on low doses, eGFR < 30 mL/min/1.73 m2, or moderate hepatic impairment Child-Pugh B).'
        }
      }
    ],
    hepaticAdjustments: [
      {
        organSystem: 'hepatic',
        isDocumentedChildPughRule: true,
        thresholdLabel: 'Moderate (Child-Pugh Class B) vs. Severe (Child-Pugh Class C) Hepatic Impairment',
        thresholdLabelAr: 'القصور الكبدي المتوسط (Child-Pugh B) مقابل الشديد (Child-Pugh C)',
        recommendation: 'Child-Pugh Class A (Mild): No adjustment (49/51 mg BID). Child-Pugh Class B (Moderate): Start at reduced dose of 24/26 mg PO BID. Child-Pugh Class C (Severe): AVOID USE (not recommended due to 2-fold increase in LBQ657 and valsartan exposure).',
        recommendationAr: 'الدرجة أ (Child-Pugh A): لا تعديل. الدرجة ب (Child-Pugh B): ابدأ بجرعة مخفضة 24/26 ملغ مرتين يومياً. الدرجة ج (Child-Pugh C): يُتجنب الاستخدام.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch15-hf',
          chapterTitle: 'Chapter 15: Heart Failure',
          sectionId: 'dipiro-hf-sec3',
          pageRange: 'pp. 198–205',
          evidenceGrade: 'Class I (LOE A)',
          verbatimExcerpt: 'Initial dose: 24/26 mg PO BID in moderate hepatic impairment (Child-Pugh B); avoid use in severe hepatic impairment (Child-Pugh C).'
        }
      }
    ],
    contraindicationsAndWarnings: [
      {
        type: 'contraindication',
        severity: 'absolute',
        title: 'Concomitant ACE Inhibitor Use Within 36 Hours (Life-Threatening Angioedema)',
        titleAr: 'الجمع مع مثبطات الإنزيم المحول للأنجيوتنسين (ACEi) خلال 36 ساعة (خطر الوذمة الوعائية القاتلة)',
        description: 'Concurrent inhibition of both ACE and neprilysin causes profound accumulation of bradykinin and substance P, leading to life-threatening laryngeal angioedema.',
        descriptionAr: 'التثبيط المزدوج لإنزيم ACE وإنزيم النبرليسين يؤدي إلى تراكم شديد للبراديكنين وحدوث وذمة وعائية حنجرية تهدد الحياة.',
        clinicalAction: 'Enforce a strict ≥ 36-hour washout period after the last dose of any ACE inhibitor (lisinopril, enalapril, ramipril, captopril) before giving the first dose of Sacubitril/Valsartan.',
        clinicalActionAr: 'يجب الانتظار 36 ساعة كاملة على الأقل بعد آخر جرعة من أي مثبط ACE قبل إعطاء الجرعة الأولى من ساكوبيتريل/فالسارتان.',
        citation: {
          bookId: 'stockleys-drug-interactions',
          bookTitle: "Stockley's Drug Interactions (13th Ed.)",
          chapterId: 'stockleys-sec2-cardiovascular-qtc-raas',
          chapterTitle: 'Section 2: Cardiovascular, Dual RAAS Blockade & Hyperkalemia',
          sectionId: 'stk-2-1',
          pageRange: 'Section 2.1',
          evidenceGrade: 'Stockley Severity: CONTRAINDICATED',
          verbatimExcerpt: 'Management: Strictly contraindicated. A mandatory 36-hour washout period must elapse after the last dose of an ACE inhibitor before initiating Sacubitril/Valsartan (and vice versa).'
        }
      },
      {
        type: 'boxed_warning',
        severity: 'absolute',
        title: 'Fetal Toxicity (Pregnancy) & History of Hereditary/ACEi/ARB Angioedema',
        titleAr: 'السمية الجنينية في الحمل أو سوابق الوذمة الوعائية',
        description: 'Drugs that act directly on the renin-angiotensin system cause fetal renal dysplasia, oligohydramnios, and fetal death in the 2nd and 3rd trimesters. Also contraindicated in patients with any prior history of angioedema.',
        descriptionAr: 'الأدوية المثبطة لنظام الرينين-أنجيوتنسين تسبب تشوهات كلوية جنينية وموت الجنين؛ كما يمنع إعطاؤه لمن لديه سابقة وذمة وعائية.',
        clinicalAction: 'Discontinue immediately as soon as pregnancy is detected.',
        clinicalActionAr: 'أوقف الدواء فوراً عند اكتشاف الحمل.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch15-hf',
          chapterTitle: 'Chapter 15: Heart Failure',
          sectionId: 'dipiro-hf-sec3',
          pageRange: 'pp. 198–205',
          evidenceGrade: 'Class III: Harm',
          verbatimExcerpt: 'Contraindicated in patients with any history of angioedema or pregnancy.'
        }
      }
    ],
    interactions: [
      {
        interactingAgent: 'ACE Inhibitors (Lisinopril, Enalapril, Ramipril, Captopril)',
        interactingAgentAr: 'مثبطات الإنزيم المحول للأنجيوتنسين (ليزينوبريل، إينالابريل، راميبريل، كابتوبريل)',
        severity: 'contraindicated',
        mechanism: 'Dual inhibition of bradykinin degradation via ACE and Neprilysin.',
        mechanismAr: 'تثبيط مزدوج لتحطيم البراديكنين عبر إنزيمي ACE والنبرليسين.',
        clinicalManagement: 'CONTRAINDICATED. Require a minimum 36-hour washout period before switching in either direction.',
        clinicalManagementAr: 'مضاد استطباب مطلق. يجب تطبيق فترة غسيل لا تقل عن 36 ساعة عند التحويل في أي من الاتجاهين.',
        citation: {
          bookId: 'stockleys-drug-interactions',
          bookTitle: "Stockley's Drug Interactions (13th Ed.)",
          chapterId: 'stockleys-sec2-cardiovascular-qtc-raas',
          chapterTitle: 'Section 2: Cardiovascular, Dual RAAS Blockade & Hyperkalemia',
          sectionId: 'stk-2-1',
          pageRange: 'Section 2.1',
          evidenceGrade: 'Stockley Severity: CONTRAINDICATED',
          verbatimExcerpt: 'Sacubitril/Valsartan (ARNI) + ACE Inhibitors (Lisinopril, Enalapril, Ramipril, Captopril): Concurrent inhibition of neprilysin (by sacubitrilat) and angiotensin-converting enzyme (ACE) leads to profound accumulation of bradykinin and substance P, markedly increasing the risk of life-threatening angioedema.'
        }
      },
      {
        interactingAgent: 'Spironolactone / Eplerenone / Potassium Supplements / TMP-SMX',
        interactingAgentAr: 'سبيرونولاكتون / إبليرينون / مكملات البوتاسيوم / كوتريموكسازول',
        severity: 'major',
        mechanism: 'Additive aldosterone suppression and renal potassium retention.',
        mechanismAr: 'تثبيط إضافي للألدوستيرون واحتباس البوتاسيوم الكلوي.',
        clinicalManagement: 'Monitor serum K+ and SCr within 1–2 weeks of initiation or dose escalation; stop exogenous KCl unless hypokalemic.',
        clinicalManagementAr: 'راقب البوتاسيوم والكرياتينين خلال 1–2 أسبوع من البدء أو رفع الجرعة؛ وأوقف مكملات البوتاسيوم.',
        citation: {
          bookId: 'stockleys-drug-interactions',
          bookTitle: "Stockley's Drug Interactions (13th Ed.)",
          chapterId: 'stockleys-sec2-cardiovascular-qtc-raas',
          chapterTitle: 'Section 2: Cardiovascular, Dual RAAS Blockade & Hyperkalemia',
          sectionId: 'stk-2-2',
          pageRange: 'Section 2.2',
          evidenceGrade: 'Stockley Severity: CRITICAL',
          verbatimExcerpt: 'Triple Potassium-Retaining Regimens (ACEi/ARB/ARNI + MRA + KCl or TMP-SMX): Risk of severe, fatal hyperkalemia (K+ > 6.0 mEq/L).'
        }
      }
    ],
    monitoringParameters: [
      {
        parameter: 'Blood Pressure (SBP), Serum Creatinine (SCr / eGFR), and Serum Potassium (K+)',
        parameterAr: 'ضغط الدم الانقباضي، كرياتينين المصل (eGFR)، والبوتاسيوم',
        frequency: 'Baseline, within 1–2 weeks after initiation or each dose doubling, and periodically thereafter',
        targetRange: 'SBP ≥ 95–100 mmHg without orthostatic dizziness; K+ ≤ 5.0 mEq/L; SCr rise < 30% from baseline',
        actionIfAbnormal: 'An acute SCr increase up to 25–30% is expected from efferent arteriolar vasodilation and is NOT an indication to stop ARNI; if SCr rises >30% or K+ >5.5 mEq/L, evaluate volume status and reduce dose.',
        actionIfAbnormalAr: 'الارتفاع الطفيف في الكرياتينين (حتى 25–30%) متوقع ولا يستدعي إيقاف الدواء؛ أما إذا تجاوز 30% أو ارتفع البوتاسيوم > 5.5 فيتم تقييم التروية وتخفيض الجرعة.'
      },
      {
        parameter: 'NT-proBNP (Preferred Biomarker Over BNP)',
        parameterAr: 'الواسم القلبي NT-proBNP (بدلاً من BNP)',
        frequency: 'Baseline and during decompensation or GDMT optimization',
        targetRange: 'Progressive decline in NT-proBNP reflects left ventricular reverse remodeling',
        actionIfAbnormal: 'Do not use BNP to judge decompensation on Entresto because neprilysin inhibition artificially elevates BNP while reducing NT-proBNP.',
        actionIfAbnormalAr: 'لا تعتمد على BNP لتقييم المريض على إنتريستو لأن الدواء يرفع BNP دوائياً بينما يخفض NT-proBNP.'
      }
    ],
    administrationGuidelines: [
      {
        title: 'Administration & ACEi Transition Protocol',
        titleAr: 'طريقة الإعطاء وبروتوكول التحويل من مثبطات ACE',
        instruction: 'Administer orally twice daily with or without food. Document exact timestamp of the last ACEi dose in the MAR and block first ARNI administration until ≥ 36 hours have elapsed.',
        instructionAr: 'يعطى فموياً مرتين يومياً مع الطعام أو بدونه. وثّق ساعة آخر جرعة من مثبط ACE في سجل إعطاء الأدوية (MAR) وامنع صرف أول جرعة من ARNI حتى مرور 36 ساعة كاملة.'
      }
    ],
    linkedTopicIds: ['topic-heart-failure'],
    linkedCalculatorIds: ['crcl', 'childpugh', 'cha2ds2'],
    primaryCitations: [
      {
        bookId: 'dipiro-13th-ed',
        bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
        chapterId: 'dipiro-ch15-hf',
        chapterTitle: 'Chapter 15: Heart Failure',
        sectionId: 'dipiro-hf-sec3',
        pageRange: 'pp. 198–205',
        evidenceGrade: 'Class I (LOE A)',
        verbatimExcerpt: 'ARNI (Sacubitril/Valsartan) is recommended as first-line RAAS inhibition in NYHA class II–III HFrEF to reduce morbidity and mortality (PARADIGM-HF trial demonstrated a 20% relative risk reduction in CV death or HF hospitalization vs. enalapril).'
      },
      {
        bookId: 'stockleys-drug-interactions',
        bookTitle: "Stockley's Drug Interactions (13th Ed.)",
        chapterId: 'stockleys-sec2-cardiovascular-qtc-raas',
        chapterTitle: 'Section 2: Cardiovascular, Dual RAAS Blockade & Hyperkalemia',
        sectionId: 'stk-2-1',
        pageRange: 'Section 2.1',
        evidenceGrade: 'Stockley Severity: CONTRAINDICATED',
        verbatimExcerpt: 'A mandatory 36-hour washout period must elapse after the last dose of an ACE inhibitor before initiating Sacubitril/Valsartan (and vice versa).'
      }
    ]
  },
  {
    id: 'drug-dapagliflozin',
    slug: 'dapagliflozin-farxiga',
    genericName: 'Dapagliflozin',
    genericNameAr: 'داباغليفلوزين (Dapagliflozin - Farxiga)',
    brandNames: ['Farxiga', 'Forxiga'],
    pharmacologicClass: 'Sodium-Glucose Cotransporter-2 (SGLT2) Inhibitor',
    pharmacologicClassAr: 'مثبط الناقل المشترك للصوديوم والجلوكوز-2 (SGLT2i)',
    therapeuticCategory: 'Pillar 4 Heart Failure GDMT (Across All LVEF Spectrums), CKD & T2DM Therapy',
    therapeuticCategoryAr: 'الركيزة الرابعة لعلاج قصور القلب (بجميع أنواعه HFrEF/HFmrEF/HFpEF) وحماية الكلى والسكري',
    atcCode: 'A10BK01',
    rxNormCui: '1488564',
    isHighAlertMedication: false,
    isPriorityPhase4Drug: true,
    overviewSummary: 'Foundational Pillar 4 Heart Failure medication (10 mg PO once daily without titration) proven to reduce CV death and worsening HF in both HFrEF (DAPA-HF) and HFmrEF/HFpEF (DELIVER), regardless of whether the patient has diabetes. Carries a critical warning for SGLT2i-induced Euglycemic DKA (euDKA) with BG < 250 mg/dL.',
    overviewSummaryAr: 'الركيزة الرابعة الأساسية في علاج قصور القلب (10 ملغ مرة واحدة يومياً دون الحاجة لتدرج الجرعة) سواء كان المريض مصاباً بالسكري أم لا (دراستي DAPA-HF وDELIVER). يحمل تحذيراً سريرياً مهماً لخطر الحماض الكيتوني سوي السكر (euDKA).',
    mechanismOfAction: 'Inhibits SGLT2 in the proximal renal tubule to promote osmotic diuresis and natriuresis, restore tubuloglomerular feedback (reducing intraglomerular hypertension and hyperfiltration), shift myocardial energetics toward efficient ketone utilization, inhibit cardiac Na+/H+ exchanger-1 (NHE1), and reduce interstitial congestion without neurohormonal activation or heart rate change.',
    mechanismOfActionAr: 'يثبط ناقل SGLT2 في الأنيبيب الكلوي القريب فيحفز الإدرار التناضحي وإطراح الصوديوم، ويعيد التوازن الكبيبي الأنيبيبي لحماية الكلى، ويحسن استقلاب الطاقة في عضلة القلب دون التأثير على نبض القلب أو إحداث هبوط ضغط شديد.',
    pharmacokinetics: {
      onset: 'Natriuresis/glucosuria after first dose; clinical HF hospitalization separation within 28 days',
      peak: '1–2 hours (fasting)',
      halfLife: '~12.9 hours (supports once-daily dosing)',
      metabolism: 'Hepatic and renal glucuronidation via UGT1A9 to inactive dapagliflozin 3-O-glucuronide',
      elimination: '75% renal (primarily inactive metabolites; <2% unchanged drug), 21% fecal'
    },
    indications: [
      {
        indication: 'Heart Failure with Reduced Ejection Fraction (HFrEF, LVEF ≤ 40%) — With or Without Diabetes',
        indicationAr: 'قصور القلب ذو الكسر القذفي المنخفض (HFrEF) — مع أو بدون مرض السكري',
        patientPopulation: 'Adults with symptomatic HFrEF (NYHA Class II–IV)',
        evidenceStrength: 'Class I, LOE A (DAPA-HF Trial)',
        clinicalNotes: 'Fixed dose of 10 mg PO once daily; requires zero dose titration and does not cause hyperkalemia (may actually attenuate MRA-associated hyperkalemia).',
        clinicalNotesAr: 'جرعة ثابتة 10 ملغ فموياً مرة يومياً؛ لا تتطلب معايرة أو تدرجاً، ولا تسبب ارتفاع البوتاسيوم بل تقلل خطر فرط البوتاسيوم مع سبيرونولاكتون.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch15-hf',
          chapterTitle: 'Chapter 15: Heart Failure',
          sectionId: 'dipiro-hf-sec6',
          pageRange: 'pp. 221–229',
          evidenceGrade: 'Class I (LOE A)',
          verbatimExcerpt: 'Dapagliflozin (DAPA-HF) and Empagliflozin (EMPEROR-Reduced) at a fixed dose of 10 mg PO once daily reduce CV death and worsening HF by ~25% regardless of the presence or absence of type 2 diabetes.'
        }
      },
      {
        indication: 'Heart Failure with Mildly Reduced or Preserved Ejection Fraction (HFmrEF / HFpEF, LVEF > 40%)',
        indicationAr: 'قصور القلب ذو الكسر القذفي المعتدل أو المحفوظ (HFmrEF / HFpEF)',
        patientPopulation: 'Adults with LVEF > 40%',
        evidenceStrength: 'Class IIa, LOE B-R (DELIVER Trial)',
        clinicalNotes: 'Highest-ranked disease-modifying pharmacotherapy in HFmrEF and HFpEF to reduce HF hospitalizations and cardiovascular death.',
        clinicalNotesAr: 'العلاج الدوائي الأعلى تصنيفاً (Class 2a) في قصور القلب ذي الكسر القذفي المحفوظ والمعتدل لتقليل الاستشفاء والوفيات القلبية.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch15-hf',
          chapterTitle: 'Chapter 15: Heart Failure',
          sectionId: 'dipiro-hf-sec8',
          pageRange: 'pp. 240–248',
          evidenceGrade: 'Class IIa (LOE B-R)',
          verbatimExcerpt: 'In HFmrEF (LVEF 41%–49%) and HFpEF (LVEF >= 50%): SGLT2 inhibitors (Dapagliflozin, Empagliflozin) carry a Class 2a recommendation (DELIVER and EMPEROR-Preserved trials).'
        }
      }
    ],
    adultDosing: [
      {
        id: 'dapa-hf-fixed',
        indication: 'Heart Failure (HFrEF, HFmrEF, HFpEF) & Chronic Kidney Disease Protection',
        indicationAr: 'قصور القلب (HFrEF, HFmrEF, HFpEF) وحماية الكلى المزمنة',
        route: 'PO',
        initialDose: '10 mg PO once daily in the morning',
        maintenanceOrTargetDose: '10 mg PO once daily (No titration required — initial dose = target dose)',
        maxDose: '10 mg PO once daily',
        titrationSchedule: 'Fixed 10 mg once-daily regimen; facilitates rapid 4-pillar GDMT sequencing in hospitalized and ambulatory HF patients.',
        titrationScheduleAr: 'جرعة ثابتة 10 ملغ يومياً منذ اليوم الأول دون الحاجة لتدرج الجرعات.',
        clinicalPearl: 'Expect a reversible hemodynamic eGFR dip of 3–5 mL/min/1.73 m² in the first 2–4 weeks due to afferent arteriolar vasoconstriction; DO NOT discontinue dapagliflozin for this physiological dip.',
        clinicalPearlAr: 'يتوقع انخفاض طفيف وعكوس في eGFR بمقدار 3–5 مل/دقيقة خلال أول أسبوعين إلى أربعة أسابيع نتيجة تقليل الضغط داخل الكبيبة؛ لا توقف الدواء لهذا السبب.',
        citation: {
          bookId: 'accp-cardiology-2026',
          bookTitle: 'ACCP Cardiology Pharmacy Course (2026)',
          chapterId: 'accp-cardio-2026-ch2-chronic-hf',
          chapterTitle: 'Chapter 2: Chronic Heart Failure — 4-Pillar GDMT',
          sectionId: 'bccp-c2-s1',
          pageRange: 'BCCP pp. 1-75 to 1-110',
          evidenceGrade: 'Class I (LOE A)',
          verbatimExcerpt: 'Dapagliflozin / Empagliflozin (SGLT2i): Initial 10 mg PO daily; Target 10 mg PO daily (no titration required). Dapagliflozin eGFR >= 25 mL/min/1.73 m2.'
        }
      }
    ],
    pediatricDosing: {
      isSupportedInSources: false,
      summary: 'Pediatric Heart Failure dosing is not established in the primary DiPiro 13th Ed. or ACCP 2026 Heart Failure chapters.',
      summaryAr: 'جرعات قصور القلب لدى الأطفال غير معتمدة في فصول المراجع الأساسية لقصور القلب.',
      precautions: 'Contraindicated in Type 1 Diabetes Mellitus due to high risk of ketoacidosis.',
      precautionsAr: 'يجنب استخدامه في السكري من النوع الأول بسبب الارتفاع الشديد لخطر الحماض الكيتوني.',
      citation: {
        bookId: 'dipiro-13th-ed',
        bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
        chapterId: 'dipiro-ch15-hf',
        chapterTitle: 'Chapter 15: Heart Failure',
        sectionId: 'dipiro-hf-sec6',
        pageRange: 'pp. 221–229',
        evidenceGrade: 'Class I (LOE A)',
        verbatimExcerpt: 'Safety & Perioperative Hold Rule: Hold SGLT2 inhibitors 3 days prior to scheduled surgery or during acute illness/fasting to prevent Euglycemic DKA (euDKA).'
      }
    },
    renalAdjustments: [
      {
        organSystem: 'renal',
        renalMetric: 'eGFR (CKD-EPI, mL/min/1.73 m²)',
        thresholdLabel: 'eGFR ≥ 25 mL/min/1.73 m² (Heart Failure / CKD Indication)',
        thresholdLabelAr: 'معدل الرشح الكبيبي eGFR ≥ 25 مل/دقيقة/1.73 م² (لاستطباب قصور القلب والكلى)',
        recommendation: 'Initiate at full dose 10 mg PO once daily if eGFR ≥ 25 mL/min/1.73 m² (DAPA-HF & DAPA-CKD). Do not initiate if eGFR < 25 mL/min/1.73 m²; however, if already receiving dapagliflozin and eGFR subsequently falls below 25 mL/min/1.73 m², therapy may be continued until dialysis.',
        recommendationAr: 'يبدأ بالجرعة الكاملة 10 ملغ يومياً إذا كان eGFR ≥ 25 مل/دقيقة/1.73 م². لا يبدأ إذا كان أقل من 25، لكن إذا كان المريض يتناوله مسبقاً وانخفض الرشح تحت 25 فيمكن الاستمرار عليه حتى الغسيل الكلوي.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch15-hf',
          chapterTitle: 'Chapter 15: Heart Failure',
          sectionId: 'dipiro-hf-sec6',
          pageRange: 'pp. 221–229',
          evidenceGrade: 'Class I (LOE A)',
          verbatimExcerpt: 'Renal Eligibility Thresholds: Dapagliflozin may be initiated down to eGFR >= 25 mL/min/1.73 m2 (Empagliflozin down to eGFR >= 20 mL/min/1.73 m2). Note: For glycemic control alone in T2DM, efficacy diminishes when eGFR < 45 mL/min/1.73 m2, but cardiovascular and renal protection persist.'
        }
      }
    ],
    hepaticAdjustments: [
      {
        organSystem: 'hepatic',
        isDocumentedChildPughRule: true,
        thresholdLabel: 'Mild/Moderate (Child-Pugh A/B) vs. Severe (Child-Pugh C)',
        thresholdLabelAr: 'القصور الكبدي الخفيف/المتوسط (A/B) مقابل الشديد (C)',
        recommendation: 'No dose adjustment required in mild or moderate hepatic impairment (Child-Pugh A or B). In severe hepatic impairment (Child-Pugh C), assess individualized benefit-risk and volume status (5 mg starting dose may be considered if used).',
        recommendationAr: 'لا يتطلب تعديل الجرعة في القصور الكبدي الخفيف أو المتوسط (Child-Pugh A/B). في القصور الشديد (Child-Pugh C) يقيم الطبيب الفائدة مقابل المخاطر.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch15-hf',
          chapterTitle: 'Chapter 15: Heart Failure',
          sectionId: 'dipiro-hf-sec6',
          pageRange: 'pp. 221–229',
          evidenceGrade: 'Class I (LOE A)',
          verbatimExcerpt: 'Dapagliflozin at a fixed dose of 10 mg PO once daily reduces CV death and worsening HF by ~25%.'
        }
      }
    ],
    contraindicationsAndWarnings: [
      {
        type: 'precaution',
        severity: 'major',
        title: 'Euglycemic Diabetic Ketoacidosis (euDKA) & Mandatory 3-Day Perioperative Hold Rule',
        titleAr: 'الحماض الكيتوني سوي السكر (euDKA) وقاعدة الإيقاف الإلزامي قبل العمليات بـ 3 أيام',
        description: 'SGLT2 inhibitors lower the renal threshold for glucose excretion, clearing blood glucose into urine even during severe insulin deficiency and ketogenesis. Patients present with high anion gap metabolic acidosis (pH < 7.3, HCO3- < 18 mEq/L, beta-hydroxybutyrate > 3 mmol/L) while blood glucose is misleadingly < 250 mg/dL (often 140–200 mg/dL).',
        descriptionAr: 'تسبب مثبطات SGLT2 طرح الجلوكوز في البول حتى أثناء نقص الإنسولين وتراكم الكيتونات، فيصاب المريض بحماض كيتوني شديد بينما يظهر سكر الدم أقل من 250 ملغ/دسل مما قد يؤخر التشخيص.',
        clinicalAction: '1) DISCONTINUE dapagliflozin immediately if DKA/euDKA is suspected and check serum beta-hydroxybutyrate regardless of BG level. 2) Treat euDKA with simultaneous D5W/D10W + 0.9% NaCl + IV Regular Insulin (0.1 units/kg/hr). 3) HOLD dapagliflozin at least 3 days before scheduled surgery (4 days for ertugliflozin) or during acute sepsis/prolonged fasting.',
        clinicalActionAr: '1) أوقف الدواء فوراً عند الاشتباه بـ euDKA وافحص كيتونات الدم (Beta-hydroxybutyrate) بغض النظر عن مستوى السكر. 2) عالج بـ دكستروز 5% أو 10% فوراً مع الإنسولين الوريدي. 3) أوقف داباغليفلوزين قبل العمليات الجراحية المجدولة بـ 3 أيام على الأقل وأثناء الصيام المطول أو الإنتان.',
        citation: {
          bookId: 'accp-2026-vol2',
          bookTitle: 'ACCP Updates in Therapeutics 2026 — Volume 2',
          chapterId: 'accp-v2-cirrhosis-dka',
          chapterTitle: 'Endocrine & Metabolic Critical Care — DKA, HHS & Euglycemic DKA',
          sectionId: 'accp-he-sec8',
          pageRange: 'pp. 350–368',
          evidenceGrade: 'ACCP 2026 / FDA Safety Warning',
          verbatimExcerpt: 'Withhold SGLT2 inhibitors at least 3 days prior to scheduled surgery (4 days for ertugliflozin) and during acute severe illness, prolonged fasting, or sepsis.'
        }
      }
    ],
    interactions: [
      {
        interactingAgent: 'Loop Diuretics (Furosemide, Torsemide, Bumetanide)',
        interactingAgentAr: 'مدرات العروة (فوروسيميد، تورسيميد، بوميتانيد)',
        severity: 'moderate',
        mechanism: 'Additive osmotic diuresis and natriuresis can cause intravascular volume depletion, orthostatic hypotension, and prerenal azotemia in euvolemic or frail elderly patients.',
        mechanismAr: 'الإدرار التناضحي المضاف لمدرات العروة قد يسبب نقص الحجم الوعائي وهبوط الضغط الانتصابي لدى المرضى غير المحتقنين.',
        clinicalManagement: 'Assess volume status at initiation; if patient is already euvolemic on high-dose loop diuretics, consider a proactive 20–25% reduction in loop diuretic dose.',
        clinicalManagementAr: 'قيّم حالة السوائل عند البدء؛ وإذا كان المريض غير محتقن ويتناول جرعات عالية من الفوروسيميد يمكن تخفيض جرعة المدر بنسبة 20–25%.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch15-hf',
          chapterTitle: 'Chapter 15: Heart Failure',
          sectionId: 'dipiro-hf-sec6',
          pageRange: 'pp. 221–229',
          evidenceGrade: 'Class I',
          verbatimExcerpt: 'Counsel patients on genital mycotic infection hygiene and monitor volume status when co-administered with loop diuretics.'
        }
      },
      {
        interactingAgent: 'Insulin & Insulin Secretagogues (Sulfonylureas: Glimepiride, Gliclazide)',
        interactingAgentAr: 'الإنسولين ومحفزات إفرازه (السلفونيل يوريا)',
        severity: 'moderate',
        mechanism: 'Additive glucose lowering increases hypoglycemia risk; however, excessive reduction (>20%) of basal insulin triggers SGLT2i-induced Euglycemic DKA.',
        mechanismAr: 'يزيد خطر هبوط السكر عند الجمع، ولكن التخفيض المفرط لجرعة الإنسولين (> 20%) يحفز حدوث الحماض الكيتوني سوي السكر (euDKA).',
        clinicalManagement: 'Reduce sulfonylurea dose by 50% or reduce basal insulin by no more than 10–20% if HbA1c is near target; NEVER stop basal insulin completely in insulin-dependent patients.',
        clinicalManagementAr: 'اخفض جرعة السلفونيل يوريا للنصف أو اخفض الإنسولين بنسبة لا تتجاوز 10–20%؛ ولا توقف الإنسولين القاعدي كلياً أبداً.',
        citation: {
          bookId: 'accp-2026-vol2',
          bookTitle: 'ACCP Updates in Therapeutics 2026 — Volume 2',
          chapterId: 'accp-v2-cirrhosis-dka',
          chapterTitle: 'Endocrine & Metabolic Critical Care — Euglycemic DKA',
          sectionId: 'accp-he-sec8',
          pageRange: 'pp. 350–368',
          evidenceGrade: 'ACCP 2026 Critical Care',
          verbatimExcerpt: 'Precipitants include surgery, prolonged fasting, ketogenic/very-low-carbohydrate diets, acute infection, or abrupt >20% insulin dose reduction.'
        }
      }
    ],
    monitoringParameters: [
      {
        parameter: 'Renal Function (eGFR & SCr) and Volume Status',
        parameterAr: 'وظائف الكلى (eGFR والكرياتينين) وحالة السوائل',
        frequency: 'Baseline, 2–4 weeks after initiation, and every 3–6 months',
        targetRange: 'eGFR ≥ 25 mL/min/1.73 m² at initiation (initial dip of 3–5 mL/min/1.73 m² is expected and protective)',
        actionIfAbnormal: 'Do not stop therapy for a physiological <25% eGFR dip; evaluate for dehydration or NSAID use if acute rise in SCr >30% occurs.',
        actionIfAbnormalAr: 'لا توقف الدواء للانخفاض الفسيولوجي البسيط في eGFR؛ تحقق من التجفاف أو مضادات الالتهاب إذا ارتفع الكرياتينين > 30%.'
      },
      {
        parameter: 'Ketoacidosis Symptoms & Serum Beta-Hydroxybutyrate + Genital Hygiene',
        parameterAr: 'أعراض الحماض الكيتوني (Beta-hydroxybutyrate) والعدوى الفطرية التناسلية',
        frequency: 'Educate at initiation; check serum ketones & venous blood gas immediately if nausea, vomiting, abdominal pain, or tachypnea occurs',
        targetRange: 'Beta-hydroxybutyrate < 0.6 mmol/L; Anion Gap ≤ 12 mEq/L',
        actionIfAbnormal: 'Remember "Sick Day Rule": stop SGLT2i during acute vomiting/diarrhea, sepsis, or 3 days pre-op, and check blood ketones even if fingerstick glucose is 150 mg/dL.',
        actionIfAbnormalAr: 'تذكر قاعدة أيام المرض: أوقف الدواء عند القيء الحاد أو الإنتان أو قبل الجراحة بـ 3 أيام، وافحص كيتونات الدم حتى لو كان السكر طبيعياً.'
      }
    ],
    administrationGuidelines: [
      {
        title: 'Once-Daily Morning Dosing & Sick-Day Protocol',
        titleAr: 'الجرعة الصباحية اليومية وبروتوكول الإيقاف المؤقت',
        instruction: 'Take 10 mg orally once daily in the morning, with or without food. Provide written "STOP SGLT2i Sick-Day Guidance" instructing patients to hold therapy if unable to eat/drink normally or 72 hours prior to any surgical procedure.',
        instructionAr: 'يؤخذ 10 ملغ فموياً مرة واحدة صباحاً مع الطعام أو بدونه. يزوّد المريض بتعليمات إيقاف الدواء عند الصيام المرضي أو قبل أي إجراء جراحي بـ 72 ساعة.'
      }
    ],
    linkedTopicIds: ['topic-heart-failure', 'topic-dka'],
    linkedCalculatorIds: ['crcl', 'anion_gap'],
    primaryCitations: [
      {
        bookId: 'dipiro-13th-ed',
        bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
        chapterId: 'dipiro-ch15-hf',
        chapterTitle: 'Chapter 15: Heart Failure',
        sectionId: 'dipiro-hf-sec6',
        pageRange: 'pp. 221–229',
        evidenceGrade: 'Class I (LOE A)',
        verbatimExcerpt: 'Dapagliflozin (DAPA-HF) and Empagliflozin (EMPEROR-Reduced) at a fixed dose of 10 mg PO once daily reduce CV death and worsening HF by ~25% regardless of the presence or absence of type 2 diabetes.'
      },
      {
        bookId: 'accp-2026-vol2',
        bookTitle: 'ACCP Updates in Therapeutics 2026 — Volume 2',
        chapterId: 'accp-v2-cirrhosis-dka',
        chapterTitle: 'Endocrine & Metabolic Critical Care — DKA, HHS & Euglycemic DKA',
        sectionId: 'accp-he-sec8',
        pageRange: 'pp. 350–368',
        evidenceGrade: 'ACCP 2026 Critical Care',
        verbatimExcerpt: 'Management of euDKA follows standard DKA principles with ONE critical modification: Dextrose-containing fluids (D5W or D10W alongside 0.9% NaCl) must be initiated IMMEDIATELY with the IV regular insulin infusion (0.1 units/kg/hr).'
      }
    ]
  }
];
