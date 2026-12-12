import { UnifiedDrugMonograph } from './unifiedDrugMonographTypes';

export const UNIFIED_DRUG_MONOGRAPHS_PART_3: UnifiedDrugMonograph[] = [
  {
    id: 'drug-insulin-glargine',
    slug: 'insulin-glargine-lantus',
    genericName: 'Insulin Glargine',
    genericNameAr: 'إنسولين غلارجين القاعدي (Insulin Glargine - Lantus / Toujeo)',
    brandNames: ['Lantus', 'Toujeo', 'Basaglar', 'Semglee'],
    pharmacologicClass: 'Long-Acting Basal Insulin Analog',
    pharmacologicClassAr: 'نظير إنسولين قاعدي طويل المفعول',
    therapeuticCategory: 'Basal Glycemic Control; Post-DKA IV-to-SubQ Transition Protocol',
    therapeuticCategoryAr: 'الضبط القاعدي لسكر الدم؛ بروتوكول التحويل من الإنسولين الوريدي بعد شفاء DKA',
    atcCode: 'A10AE04',
    rxNormCui: '274783',
    isHighAlertMedication: true,
    highAlertNote: 'ISMP High-Alert Medication: Administer strictly by SUBCUTANEOUS injection only (NEVER IV). In DKA transition, administer SubQ glargine 2 to 4 hours BEFORE stopping IV regular insulin.',
    highAlertNoteAr: 'دواء عالي الخطورة: يعطى حقناً تحت الجلد فقط (يمنع إعطاؤه وريدياً). وفي بروتوكول DKA يجب إعطاؤه قبل 2–4 ساعات من إيقاف الإنسولين الوريدي.',
    isPriorityPhase4Drug: false,
    overviewSummary: 'Long-acting peakless basal insulin analog providing 24-hour background insulin coverage. Essential in the DKA resolution transition protocol where a mandatory 2–4 hour overlap prior to stopping IV regular insulin prevents rebound ketoacidosis.',
    overviewSummaryAr: 'إنسولين قاعدي طويل المفعول يغطي 24 ساعة دون ذروة حادة. يمثل عنصراً حاسماً عند انتقال مريض DKA من الوريدي إلى تحت الجلد بشرط التداخل لمدة 2–4 ساعات قبل إيقاف المضخة الوريدية.',
    mechanismOfAction: 'Recombinant human insulin analog (A21-glycine and two B-chain arginines) soluble at acidic pH 4.0 that forms microprecipitates in neutral subcutaneous tissue (pH 7.4), slowly releasing insulin hexamers/monomers to suppress hepatic gluconeogenesis and ketogenesis over 24 hours.',
    mechanismOfActionAr: 'نظير إنسولين بشري يترسب على شكل بلورات دقيقة في النسيج تحت الجلد المتعادل (pH 7.4) ليطلق الإنسولين ببطء وثبات على مدار 24 ساعة لتثبيط استحداث الجلوكوز الكبدي وتكوين الكيتونات.',
    pharmacokinetics: {
      onset: 'SubQ: 2–4 hours (explains why a 2–4h overlap with IV insulin is mandatory in DKA)',
      peak: 'Minimal / Peakless profile',
      halfLife: '~12 hours (duration of action ~20–24 hours for U-100)',
      metabolism: 'Sequential proteolytic cleavage to active M1 (21A-Gly-insulin) and M2 metabolites',
      elimination: 'Hepatic and renal clearance'
    },
    indications: [
      {
        indication: 'Post-DKA Resolution IV-to-Subcutaneous Transition Protocol',
        indicationAr: 'بروتوكول الانتقال من الإنسولين الوريدي إلى تحت الجلد بعد انغلاق الفجوة الأنيونية في DKA',
        patientPopulation: 'Adults & Pediatrics after DKA resolution (BG < 200 mg/dL + AG ≤ 12 mEq/L + pH > 7.3 + HCO3- ≥ 15–18 mEq/L + able to eat)',
        evidenceStrength: 'Class I (Strong)',
        clinicalNotes: 'Administer first dose of SubQ Insulin Glargine 2–4 hours BEFORE discontinuing continuous IV regular insulin.',
        clinicalNotesAr: 'تعطى الجرعة الأولى من إنسولين غلارجين تحت الجلد قبل 2–4 ساعات من إيقاف التسريب الوريدي للإنسولين النظامي.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch83-endocrine-dka',
          chapterTitle: 'Chapter 83: Hyperglycemic Crises — DKA & HHS',
          sectionId: 'dipiro-endo-sec2',
          pageRange: 'pp. 1228–1255',
          evidenceGrade: 'ADA / DiPiro Class I',
          verbatimExcerpt: 'MANDATORY OVERLAP RULE: Administer subcutaneous basal insulin (e.g., insulin glargine or detemir) 2 to 4 hours BEFORE discontinuing the continuous IV regular insulin infusion. Stopping IV insulin without a 2–4 hour overlap results in rapid rebound ketoacidosis.'
        }
      }
    ],
    adultDosing: [
      {
        id: 'glargine-dka-transition',
        indication: 'DKA Transition to Subcutaneous Basal-Bolus Regimen',
        indicationAr: 'التحويل إلى نظام الإنسولين القاعدي-الوجبي بعد شفاء DKA',
        route: 'Subcutaneous (SubQ)',
        initialDose: 'Insulin-naive: Total Daily Dose (TDD) 0.5–0.6 units/kg/day (give 50% as Insulin Glargine 0.25–0.3 units/kg SubQ once daily + 50% divided as rapid-acting insulin before 3 meals). Known insulin user: Resume home basal dose (or 80% of last 24h IV insulin requirement).',
        maintenanceOrTargetDose: 'Titrate basal dose by 10–20% every 2–3 days to target fasting blood glucose 90–130 mg/dL (inpatient 140–180 mg/dL)',
        maxDose: 'Individualized per glycemic response',
        titrationSchedule: 'Give first SubQ glargine dose 2–4 hours prior to stopping IV regular insulin pump.',
        titrationScheduleAr: 'أعطِ أول جرعة غلارجين تحت الجلد قبل 2–4 ساعات من إغلاق مضخة الإنسولين الوريدي.',
        clinicalPearl: 'Early co-administration of low-dose SubQ glargine (0.15–0.25 units/kg) within the first 12 hours of IV insulin in DKA safely accelerates anion gap closure and prevents rebound hyperglycemia.',
        clinicalPearlAr: 'إعطاء جرعة مبكرة من الغلارجين تحت الجلد بالتزامن مع الوريدي يسرع إغلاق الفجوة الأنيونية ويمنع ارتداد السكر.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch83-endocrine-dka',
          chapterTitle: 'Chapter 83: Hyperglycemic Crises — DKA & HHS',
          sectionId: 'dipiro-endo-sec2',
          pageRange: 'pp. 1228–1255',
          evidenceGrade: 'ADA / DiPiro Class I',
          verbatimExcerpt: 'Insulin-naive patients: Initiate multi-dose basal-bolus regimen at total daily dose (TDD) of 0.5–0.6 units/kg/day (give 50% as basal insulin glargine once daily and 50% divided into 3 rapid-acting prandial doses before meals).'
        }
      }
    ],
    pediatricDosing: {
      isSupportedInSources: true,
      summary: 'In pediatric DKA transition: administer SubQ Insulin Glargine (0.3–0.5 units/kg/day once daily) at least 2–4 hours before stopping continuous IV regular insulin.',
      summaryAr: 'في انتقال أطفال DKA: يعطى غلارجين تحت الجلد (0.3–0.5 وحدة/كجم/يوم) قبل 2–4 ساعات على الأقل من إيقاف الإنسولين الوريدي.',
      weightBasedDose: '0.3–0.5 units/kg/day SubQ once daily as basal component of basal-bolus regimen',
      precautions: 'Never mix Insulin Glargine in the same syringe with any other insulin due to acidic pH 4.0 diluent.',
      precautionsAr: 'لا تخلط إنسولين غلارجين في نفس المحقنة مع أي نوع إنسولين آخر بسبب حموضة المحلول (pH 4.0).',
      citation: {
        bookId: 'dipiro-13th-ed',
        bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
        chapterId: 'dipiro-ch83-endocrine-dka',
        chapterTitle: 'Chapter 83: Hyperglycemic Crises — DKA & HHS',
        sectionId: 'dipiro-endo-sec2',
        pageRange: 'pp. 1228–1255',
        evidenceGrade: 'ADA / DiPiro Class I',
        verbatimExcerpt: 'Administer subcutaneous basal insulin 2 to 4 hours BEFORE discontinuing the continuous IV regular insulin infusion.'
      }
    },
    renalAdjustments: [
      {
        organSystem: 'renal',
        renalMetric: 'eGFR (CKD-EPI, mL/min/1.73 m²)',
        thresholdLabel: 'eGFR < 45 mL/min/1.73 m² or AKI / ESRD',
        thresholdLabelAr: 'انخفاض الرشح الكبيبي eGFR < 45 مل/دقيقة/1.73 م² أو القصور الكلوي',
        recommendation: 'Reduce initial total daily insulin dose by 25–50% (e.g., TDD 0.25–0.3 units/kg/day) in patients with eGFR < 45 mL/min/1.73 m² to prevent nocturnal and fasting hypoglycemia.',
        recommendationAr: 'اخفض إجمالي جرعة الإنسولين اليومية بنسبة 25–50% لدى مرضى القصور الكلوي لتجنب هبوط السكر الليلي.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch83-endocrine-dka',
          chapterTitle: 'Chapter 83: Hyperglycemic Crises — DKA & HHS',
          sectionId: 'dipiro-endo-sec2',
          pageRange: 'pp. 1228–1255',
          evidenceGrade: 'ADA Guideline',
          verbatimExcerpt: 'Monitor blood glucose before meals, at bedtime, and at 03:00 AM during initial transition.'
        }
      }
    ],
    hepaticAdjustments: [
      {
        organSystem: 'hepatic',
        isDocumentedChildPughRule: false,
        thresholdLabel: 'Hepatic Impairment / Cirrhosis (No Child-Pugh Dose Table — Titrate by Fasting Glucose)',
        thresholdLabelAr: 'القصور الكبدي (لا يوجد جدول Child-Pugh ثابت — تضبط الجرعة حسب سكر الصيام)',
        recommendation: 'No formal Child-Pugh dose adjustment table exists; however, reduced hepatic glycogen reserves increase fasting hypoglycemia risk. Reduce initial basal glargine dose by ~25% and monitor fasting/bedtime glucose.',
        recommendationAr: 'لا يوجد جدول خاص بتصنيف Child-Pugh؛ ولكن نقص مخزون الجليكوجين الكبدي يزيد خطر هبوط السكر الصباحي؛ اخفض جرعة البدء بنسبة 25% وراقب سكر الصيام.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch83-endocrine-dka',
          chapterTitle: 'Chapter 83: Hyperglycemic Crises — DKA & HHS',
          sectionId: 'dipiro-endo-sec2',
          pageRange: 'pp. 1228–1255',
          evidenceGrade: 'ADA Guideline',
          verbatimExcerpt: 'Initiate multi-dose basal-bolus regimen at total daily dose (TDD) of 0.5–0.6 units/kg/day.'
        }
      }
    ],
    contraindicationsAndWarnings: [
      {
        type: 'contraindication',
        severity: 'absolute',
        title: 'NEVER Administer Intravenously or Mix With Other Insulins',
        titleAr: 'يُمنع منعاً باتاً إعطاؤه وريدياً أو خلطه مع أنواع الإنسولين الأخرى',
        description: 'IV administration of insulin glargine abolishes its subcutaneous microprecipitate depot mechanism, causing immediate, severe hypoglycemia. Mixing with other insulins alters its pH (4.0) and causes erratic precipitation.',
        descriptionAr: 'الحقن الوريدي للغلارجين يلغي خاصية الإطلاق البطيء ويسبب هبوط سكر فوري حاد، وخلطه مع إنسولين آخر يفسد تركيبته.',
        clinicalAction: 'Administer SubQ only in abdomen, thigh, or deltoid, rotating injection sites.',
        clinicalActionAr: 'يعطى تحت الجلد فقط مع تدوير مواضع الحقن.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch83-endocrine-dka',
          chapterTitle: 'Chapter 83: Hyperglycemic Crises — DKA & HHS',
          sectionId: 'dipiro-endo-sec2',
          pageRange: 'pp. 1228–1255',
          evidenceGrade: 'ADA / DiPiro Class I',
          verbatimExcerpt: 'Administer subcutaneous basal insulin (e.g., insulin glargine or detemir) 2 to 4 hours BEFORE discontinuing the continuous IV regular insulin infusion.'
        }
      }
    ],
    interactions: [
      {
        interactingAgent: 'SGLT2 Inhibitors (Dapagliflozin, Empagliflozin)',
        interactingAgentAr: 'مثبطات SGLT2 (داباغليفلوزين، إمباغليفلوزين)',
        severity: 'major',
        mechanism: 'Abruptly stopping or reducing basal insulin dose by >20% when starting an SGLT2 inhibitor removes lipolysis suppression and precipitates Euglycemic DKA (euDKA).',
        mechanismAr: 'التخفيض المفرط (> 20%) أو الإيقاف المفاجئ للإنسولين القاعدي عند تناول مثبطات SGLT2 يحفز الحماض الكيتوني سوي السكر.',
        clinicalManagement: 'Never discontinue basal insulin glargine in insulin-dependent patients taking SGLT2 inhibitors.',
        clinicalManagementAr: 'لا توقف الإنسولين القاعدي أبداً لدى المرضى المعتمدين على الإنسولين والذين يتناولون مثبطات SGLT2.',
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
        parameter: 'Fasting, Pre-Meal, Bedtime & 03:00 AM Capillary Blood Glucose + Anion Gap post-IV stop',
        parameterAr: 'سكر الدم الصباحي وقبل الوجبات وعند النوم، والفجوة الأنيونية بعد إيقاف الوريدي',
        frequency: 'Before meals, bedtime, and 4 hours after discontinuing IV insulin pump',
        targetRange: 'Inpatient glucose 140–180 mg/dL; Anion Gap remains ≤ 12 mEq/L',
        actionIfAbnormal: 'If Anion Gap re-opens (>12 mEq/L) after stopping IV insulin, restart IV regular insulin infusion and repeat 2–4h overlap.',
        actionIfAbnormalAr: 'إذا عادت الفجوة الأنيونية للاتساع (> 12) بعد إيقاف الوريدي، أعد تشغيل مضخة الإنسولين الوريدي.'
      }
    ],
    administrationGuidelines: [
      {
        title: 'Subcutaneous Administration & Do-Not-Mix Rule',
        titleAr: 'الحقن تحت الجلد وعدم الخلط',
        instruction: 'Inject subcutaneously once daily at the same time each day. Do not dilute or mix with any other insulin or solution.',
        instructionAr: 'يحقن تحت الجلد مرة واحدة يومياً في نفس الموعد، ولا يخفف أو يخلط مع أي دواء آخر.'
      }
    ],
    linkedTopicIds: ['topic-dka'],
    linkedCalculatorIds: ['anion_gap', 'crcl', 'peds_dosing'],
    primaryCitations: [
      {
        bookId: 'dipiro-13th-ed',
        bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
        chapterId: 'dipiro-ch83-endocrine-dka',
        chapterTitle: 'Chapter 83: Hyperglycemic Crises — DKA & HHS',
        sectionId: 'dipiro-endo-sec2',
        pageRange: 'pp. 1228–1255',
        evidenceGrade: 'ADA / DiPiro Class I',
        verbatimExcerpt: 'MANDATORY OVERLAP RULE: Administer subcutaneous basal insulin (e.g., insulin glargine or detemir) 2 to 4 hours BEFORE discontinuing the continuous IV regular insulin infusion.'
      }
    ]
  },
  {
    id: 'drug-vancomycin',
    slug: 'vancomycin-iv-tdm',
    genericName: 'Vancomycin Hydrochloride (IV)',
    genericNameAr: 'فانكومايسين وريدي (Vancomycin IV)',
    brandNames: ['Vancocin'],
    pharmacologicClass: 'Glycopeptide Antibacterial (Cell Wall Peptidoglycan Synthesis Inhibitor)',
    pharmacologicClassAr: 'مضاد حيوي من الببتيدات السكرية (مثبط بناء جدار الخلية البكتيرية)',
    therapeuticCategory: 'MRSA & Serious Gram-Positive Infections; AUC24/MIC Therapeutic Drug Monitoring (TDM)',
    therapeuticCategoryAr: 'علاج عدوى المكورات العنقودية المقاومة للميثيسيلين (MRSA)؛ المراقبة الدوائية العلاجية (AUC24/MIC)',
    atcCode: 'J01XA01',
    rxNormCui: '11124',
    isHighAlertMedication: true,
    highAlertNote: 'TDM Required (ASHP/IDSA/SIDP 2020 Consensus): Target AUC24/MIC 400–600 mg·h/L (assuming MIC = 1 mg/L). AUC24 > 600 mg·h/L or trough > 20 mcg/mL markedly increases acute kidney injury (AKI).',
    highAlertNoteAr: 'يتطلب مراقبة دوائية علاجية (TDM): الهدف AUC24/MIC بين 400–600 ملغ·ساعة/لتر. تجاوز 600 يضاعف خطر القصور الكلوي الحاد.',
    isPriorityPhase4Drug: false,
    overviewSummary: 'Cornerstone intravenous glycopeptide antibiotic for serious MRSA infections (bacteremia, endocarditis, pneumonia, osteomyelitis, meningitis). Dosed and monitored using 2020 ASHP/IDSA/SIDP AUC24/MIC-guided pharmacokinetic modeling (target 400–600 mg·h/L).',
    overviewSummaryAr: 'المضاد الحيوي الوريدي الأساسي لعدوى MRSA الخطيرة. تضبط جرعته عبر الحركية الدوائية الموجهة بمساحة تحت المنحنى AUC24/MIC (الهدف 400–600 ملغ·ساعة/لتر) لتعظيم الفعالية وتقليل السمية الكلوية.',
    mechanismOfAction: 'Binds with high affinity to the D-alanyl-D-alanine C-terminus of cell wall peptidoglycan precursors, sterically hindering transglycosylase and transpeptidase cross-linking in Gram-positive bacteria. Exhibits time- and concentration-dependent bactericidal activity best correlated with 24-hour Area Under the Curve to MIC ratio (AUC24/MIC ≥ 400).',
    mechanismOfActionAr: 'يرتبط بنهايات D-Ala-D-Ala لطلائع الببتيدوغليكان فيمنع تشابك جدار الخلية البكتيرية موجبة الغرام، ويرتبط نشاطه القاتل للبكتيريا بنسبة AUC24/MIC ≥ 400.',
    pharmacokinetics: {
      onset: 'Immediate post-IV infusion peak; steady state achieved after 3–4 half-lives (24–48 hours in normal renal function)',
      peak: 'End of 1–2 hour IV infusion (25–40 mcg/mL)',
      halfLife: 'Normal renal function: 4–6 hours; severe CKD/ESRD: 48–150+ hours; Vd ≈ 0.7 L/kg actual body weight',
      metabolism: 'No hepatic metabolism',
      elimination: 'Renal (>80–90% excreted unchanged by glomerular filtration; CLvanc ≈ 0.75–0.8 × CrCl)'
    },
    indications: [
      {
        indication: 'Serious Invasive MRSA Infections (Bacteremia, Infective Endocarditis, HAP/VAP, Meningitis, Osteomyelitis)',
        indicationAr: 'عدوى MRSA الغازية الخطيرة (تجرثم الدم، التهاب الشغاف، ذات الرئة المشفوية، التهاب السحايا)',
        patientPopulation: 'Adults & Pediatrics with suspected or confirmed MRSA',
        evidenceStrength: 'ASHP/IDSA/SIDP 2020 Grade A-I',
        clinicalNotes: 'Target AUC24/MIC of 400–600 mg·h/L (replacing legacy trough-only 15–20 mcg/mL targets, which caused higher nephrotoxicity without improved cure).',
        clinicalNotesAr: 'يستهدف AUC24/MIC بين 400–600 ملغ·ساعة/لتر بدلاً من الاعتماد القديم على القاع 15–20 ميكروغرام/مل فقط لتقليل السمية الكلوية.',
        citation: {
          bookId: 'accp-2026-vol1',
          bookTitle: 'ACCP Updates in Therapeutics 2026 — Volume 1',
          chapterId: 'accp-v1-critical-care-sepsis',
          chapterTitle: 'Critical Care: Severe Sepsis, Septic Shock & Vancomycin AUC/MIC Monitoring',
          sectionId: 'accp-sepsis-sec7',
          pageRange: 'pp. 68–142',
          evidenceGrade: 'IDSA/ASHP/SIDP Consensus Guidelines',
          verbatimExcerpt: 'Target PK/PD Parameter: 24-hour Area Under the Curve to Minimum Inhibitory Concentration ratio (AUC24/MIC) of 400 to 600 mg*hr/L (assuming an institutional broth microdilution MIC <= 1 mg/L).'
        }
      }
    ],
    adultDosing: [
      {
        id: 'vanco-auc-adult',
        indication: 'Serious MRSA Infection — Loading + AUC24-Guided Maintenance',
        indicationAr: 'عدوى MRSA الخطيرة — جرعة التحميل + جرعة الصيانة الموجهة بـ AUC24',
        route: 'IV Intermittent Infusion',
        initialDose: 'Loading Dose (Critically Ill / Sepsis / Meningitis / Endocarditis): 25–35 mg/kg Actual Body Weight IV × 1 dose (capped at 2,000–3,000 mg) infused at ≤ 1,000 mg/hr',
        maintenanceOrTargetDose: '15–20 mg/kg IV every 8–12 hours (for normal renal function), guided by calculated Cockcroft-Gault CrCl and Bayesian/2-point PK to target AUC24/MIC 400–600 mg·h/L',
        maxDose: 'Max single loading dose 3,000 mg; max routine single maintenance dose 2,000 mg',
        titrationSchedule: 'Obtain steady-state levels at 24–48 hours (Bayesian single level or 2-point peak 1–2h post-infusion + trough within 30 min prior to next dose) and adjust daily dose proportionally: New Dose = Current Dose × (Target AUC 500 / Measured AUC24).',
        titrationScheduleAr: 'تسحب مستويات الحالة المستقرة خلال 24–48 ساعة وتعدل الجرعة خطياً للوصول إلى AUC24 = 400–600.',
        clinicalPearl: 'Loading dose is determined by Volume of Distribution (Vd ≈ 0.7 L/kg Actual Body Weight) and should NOT be reduced for renal impairment; only the maintenance dose/interval is adjusted for Cockcroft-Gault CrCl.',
        clinicalPearlAr: 'جرعة التحميل تعتمد على حجم التوزع (Vd) والوزن الفعلي، لذلك لا تخفض جرعة التحميل الأولى في القصور الكلوي بل تعدل جرعات الصيانة اللاحقة فقط حسب CrCl.',
        citation: {
          bookId: 'accp-2026-vol1',
          bookTitle: 'ACCP Updates in Therapeutics 2026 — Volume 1',
          chapterId: 'accp-v1-critical-care-sepsis',
          chapterTitle: 'Critical Care: Severe Sepsis, Septic Shock & Vancomycin AUC/MIC Monitoring',
          sectionId: 'accp-sepsis-sec7',
          pageRange: 'pp. 68–142',
          evidenceGrade: 'IDSA/ASHP/SIDP Consensus Guidelines',
          verbatimExcerpt: 'Weight-Based Loading Dose: In critically ill septic patients, administer an initial loading dose of 25 to 35 mg/kg (based on actual body weight, capped at 2000–3000 mg) infused at a rate not exceeding 1000 mg/hour to avert vancomycin infusion reaction ("Red Man Syndrome"). Empirical Maintenance Dosing: 15 to 20 mg/kg IV every 8 to 12 hours in patients with normal renal function, guided by calculated Cockcroft-Gault CrCl.'
        }
      }
    ],
    pediatricDosing: {
      isSupportedInSources: true,
      summary: 'In pediatric serious MRSA infections (age ≥ 3 months): 15 mg/kg/dose IV every 6 hours (60–80 mg/kg/day) to achieve target AUC24/MIC of 400–600 mg·h/L (which typically corresponds to troughs of 10–15 mcg/mL in children due to faster renal clearance).',
      summaryAr: 'في عدوى MRSA الخطيرة لدى الأطفال: 15 ملغ/كجم/جرعة وريدياً كل 6 ساعات (60–80 ملغ/كجم/يوم) لتحقيق AUC24/MIC بين 400–600.',
      weightBasedDose: '15 mg/kg/dose IV q6h (60–80 mg/kg/day total)',
      precautions: 'Use AUC24/MIC monitoring in pediatrics; targeting troughs > 15 mcg/mL in children frequently causes unnecessary nephrotoxicity (AUC > 700).',
      precautionsAr: 'اعتمد على AUC24 لدى الأطفال؛ لأن رفع القاع فوق 15 ميكروغرام/مل في الأطفال يسبب سمية كلوية غير مبررة.',
      citation: {
        bookId: 'accp-2026-vol1',
        bookTitle: 'ACCP Updates in Therapeutics 2026 — Volume 1',
        chapterId: 'accp-v1-critical-care-sepsis',
        chapterTitle: 'Critical Care: Vancomycin AUC/MIC Bayesian Monitoring',
        sectionId: 'accp-sepsis-sec7',
        pageRange: 'pp. 68–142',
        evidenceGrade: 'IDSA/ASHP/PIDS/SIDP 2020 Guideline',
        verbatimExcerpt: 'The 2020 ASHP/IDSA/PIDS/SIDP Consensus Guidelines fundamentally revised Vancomycin therapeutic drug monitoring (TDM): Target PK/PD Parameter: 24-hour Area Under the Curve to Minimum Inhibitory Concentration ratio (AUC24/MIC) of 400 to 600 mg*hr/L.'
      }
    },
    renalAdjustments: [
      {
        organSystem: 'renal',
        renalMetric: 'CrCl (Cockcroft-Gault, mL/min)',
        thresholdLabel: 'Cockcroft-Gault CrCl 30–59 mL/min, CrCl 15–29 mL/min, CRRT (20–25 mL/kg/h), & Intermittent Hemodialysis (IHD)',
        thresholdLabelAr: 'تصفية الكرياتينين (Cockcroft-Gault CrCl) 30–59، و15–29، والغسيل المستمر (CRRT) أو المتقطع (IHD)',
        recommendation: 'CrCl > 60 mL/min: 15–20 mg/kg q8–12h. CrCl 30–59 mL/min: 15 mg/kg q12–24h. CrCl 15–29 mL/min: 15 mg/kg q24–48h. CRRT (effluent 20–25 mL/kg/h ≈ CrCl 25–50 mL/min): Load 25 mg/kg ABW then 10–15 mg/kg q12–24h guided by TDM. Intermittent Hemodialysis (IHD): Load 20–25 mg/kg ABW, then redose 7.5–10 mg/kg AFTER each hemodialysis session.',
        recommendationAr: 'تصفية CrCl > 60: كل 8–12 ساعة. تصفية 30–59: 15 ملغ/كجم كل 12–24 ساعة. تصفية 15–29: كل 24–48 ساعة. في الغسيل المستمر CRRT: تحسب كأن التصفية 25–50 مل/دقيقة. في الغسيل المتقطع IHD: تعطى جرعة الصيانة بعد انتهاء جلسة الغسيل مباشرة.',
        citation: {
          bookId: 'hospital-compendium',
          bookTitle: 'Hospital Dosing, Electrolytes & Critical Care Protocols',
          chapterId: 'hospital-compendium-antimicrobial-crrt',
          chapterTitle: 'Section E: Extended-Infusion Beta-Lactam Protocols, CRRT / Hemodialysis Dosing Matrix & Nephrotoxin Stewardship',
          sectionId: 'hc-e-s1',
          pageRange: 'Compendium Sec. E (pp. 125–160)',
          evidenceGrade: 'Hospital P&T Renal Dosing Standard',
          verbatimExcerpt: 'Continuous Renal Replacement Therapy (CRRT — CVVH, CVVHD, CVVHDF at standard effluent flow rates of 20–25 mL/kg/hour) provides continuous 24-hour solute clearance equivalent to an endogenous Creatinine Clearance of approximately 25 to 50 mL/min! For dialyzable antimicrobials (Beta-lactams, Aminoglycosides, Vancomycin, Fluconazole, Acyclovir, Metronidazole), always administer the daily maintenance dose AFTER the hemodialysis session.'
        }
      }
    ],
    hepaticAdjustments: [
      {
        organSystem: 'hepatic',
        isDocumentedChildPughRule: false,
        thresholdLabel: 'Hepatic Impairment (No Child-Pugh Dose Adjustment Required — 0% Hepatic Metabolism)',
        thresholdLabelAr: 'القصور الكبدي (لا يوجد تعديل خاص بتصنيف Child-Pugh — لا يستقلب في الكبد)',
        recommendation: 'No Child-Pugh hepatic dose adjustment is required or documented (vancomycin undergoes 0% hepatic metabolism and is eliminated >80–90% unchanged by glomerular filtration). Clinical caution: in frail cirrhotic patients with sarcopenia, low serum creatinine may overestimate true Cockcroft-Gault CrCl; verify with two-point AUC24 TDM.',
        recommendationAr: 'لا يتطلب أي تعديل كبدي وفق تصنيف Child-Pugh لأن الفانكومايسين لا يستقلب كبدياً ويطرح عبر الكلى؛ ولكن انتبه لانخفاض الكتلة العضلية لدى مرضى التليف عند حساب CrCl واعتمد على قياس AUC24.',
        citation: {
          bookId: 'accp-2026-vol1',
          bookTitle: 'ACCP Updates in Therapeutics 2026 — Volume 1',
          chapterId: 'accp-v1-critical-care-sepsis',
          chapterTitle: 'Critical Care: Vancomycin AUC/MIC Bayesian Monitoring',
          sectionId: 'accp-sepsis-sec7',
          pageRange: 'pp. 68–142',
          evidenceGrade: 'IDSA/ASHP/SIDP Consensus Guidelines',
          verbatimExcerpt: 'Empirical Maintenance Dosing: 15 to 20 mg/kg IV every 8 to 12 hours in patients with normal renal function, guided by calculated Cockcroft-Gault CrCl.'
        }
      }
    ],
    contraindicationsAndWarnings: [
      {
        type: 'boxed_warning',
        severity: 'major',
        title: 'Nephrotoxicity (AUC24 > 600 mg·h/L or Concomitant Piperacillin-Tazobactam / Aminoglycosides)',
        titleAr: 'السمية الكلوية (عند تجاوز AUC24 > 600 أو الجمع مع بيبيراسيلين-تازوباكتام أو الأمينوغليكوزيدات)',
        description: 'Vancomycin-associated AKI risk increases 2.5- to 3.5-fold when AUC24 exceeds 600 mg·h/L, troughs exceed 15–20 mcg/mL, or when co-administered with Piperacillin-Tazobactam or Aminoglycosides.',
        descriptionAr: 'يرتفع خطر القصور الكلوي الحاد بمقدار 2.5 إلى 3.5 أضعاف عند تجاوز AUC24 حاجز 600 ملغ·ساعة/لتر أو عند الجمع مع بيبيراسيلين-تازوباكتام أو الأمينوغليكوزيدات.',
        clinicalAction: 'Use AUC24/MIC-guided dosing (target 400–600 mg·h/L) and prefer Cefepime or Meropenem over Piperacillin-Tazobactam when empiric anti-pseudomonal + MRSA coverage is needed.',
        clinicalActionAr: 'اضبط الجرعة عبر حاسبة AUC24/MIC (400–600) ويفضل سيفيبيم أو ميروبينيم على تازوسين عند الحاجة لتغطية مشتركة.',
        citation: {
          bookId: 'stockleys-drug-interactions',
          bookTitle: "Stockley's Drug Interactions (13th Ed.)",
          chapterId: 'stockleys-sec3-antimicrobials-cns-chelation',
          chapterTitle: 'Section 3: Antimicrobials & Synergistic Nephrotoxicity',
          sectionId: 'stk-3-1',
          pageRange: 'pp. 710–945',
          evidenceGrade: 'Stockley Severity: MAJOR',
          verbatimExcerpt: 'Vancomycin + Piperacillin/Tazobactam or Aminoglycosides: Clinical meta-analyses demonstrate a 2.5- to 3.5-fold higher incidence of acute kidney injury (AKI) with Vancomycin + Piperacillin/Tazobactam compared to Vancomycin + Cefepime or Meropenem (attributable to both true synergistic tubular toxicity and competitive inhibition of tubular creatinine secretion via OAT1/OAT3).'
        }
      }
    ],
    interactions: [
      {
        interactingAgent: 'Piperacillin-Tazobactam (Zosyn / Tazocin) & Aminoglycosides (Gentamicin, Amikacin)',
        interactingAgentAr: 'بيبيراسيلين-تازوباكتام (تازوسين) والأمينوغليكوزيدات (جنتاميسين، أميكاسين)',
        severity: 'major',
        mechanism: 'Synergistic proximal tubular oxidative stress and competitive organic anion transporter (OAT1/OAT3) creatinine secretion inhibition increase clinical AKI incidence 2.5- to 3.5-fold.',
        mechanismAr: 'إجهاد تأكسدي أنيبيبي مشترك وتنافس على نواقل OAT1/OAT3 يضاعف خطر القصور الكلوي الحاد 2.5–3.5 مرات.',
        clinicalManagement: 'Prefer Cefepime or Meropenem with Vancomycin; monitor SCr daily, maintain Vancomycin AUC24 strictly 400–600 mg·h/L, and de-escalate within 48 hours if MRSA nasal PCR / cultures are negative.',
        clinicalManagementAr: 'يفضل سيفيبيم أو ميروبينيم مع الفانكومايسين، راقب الكرياتينين يومياً، وحافظ على AUC24 ضمن 400–600، وأوقف التغطية التجريبية خلال 48 ساعة إذا كانت مسحة الأنف لـ MRSA سلبية.',
        citation: {
          bookId: 'hospital-compendium',
          bookTitle: 'Hospital Dosing, Electrolytes & Critical Care Protocols',
          chapterId: 'hospital-compendium-antimicrobial-crrt',
          chapterTitle: 'Section E: Extended-Infusion Beta-Lactam Protocols, CRRT / Hemodialysis Dosing Matrix & Nephrotoxin Stewardship',
          sectionId: 'hc-e-s2',
          pageRange: 'Compendium Sec. E (pp. 125–160)',
          evidenceGrade: 'Clinical Nephropharmacology Standard',
          verbatimExcerpt: 'Co-administration of Vancomycin + Piperacillin-Tazobactam increases measured Serum Creatinine elevation (20–30% incidence) compared to Vancomycin + Cefepime or Vancomycin + Meropenem.'
        }
      }
    ],
    monitoringParameters: [
      {
        parameter: 'Steady-State Vancomycin AUC24/MIC (Peak & Trough or Bayesian TDM) & Daily SCr',
        parameterAr: 'المساحة تحت المنحنى (AUC24/MIC) وكرياتينين المصل اليومي',
        frequency: 'At 24–48 hours (steady state), then at least weekly or with any change in renal function',
        targetRange: 'AUC24/MIC: 400–600 mg·h/L (with trough typically 10–15 mcg/mL)',
        actionIfAbnormal: 'If AUC24 > 600 mg·h/L, extend dosing interval or reduce maintenance dose immediately using the Contextual Vancomycin AUC24 Calculator.',
        actionIfAbnormalAr: 'إذا تجاوزت AUC24 حاجز 600، باعد الفترة الزمنية أو اخفض الجرعة فوراً باستخدام حاسبة الفانكومايسين السياقية.'
      }
    ],
    administrationGuidelines: [
      {
        title: 'Maximum Infusion Rate (≤ 1,000 mg/hour or ≤ 10–15 mg/min) to Prevent Vancomycin Infusion Reaction',
        titleAr: 'سرعة التسريب القصوى (≤ 1000 ملغ/ساعة أو ≤ 10–15 ملغ/دقيقة) لمنع تفاعل احمرار الجلد والهبوط الوعائي',
        instruction: 'Infuse at a rate not exceeding 1,000 mg/hour (≤ 10–15 mg/min: e.g., 1,000 mg over at least 60 minutes; 1,500 mg over at least 90 minutes; 2,000 mg over 120 minutes) to prevent histamine-mediated Vancomycin Infusion Reaction ("Red Man Syndrome").',
        instructionAr: 'يسرب بسرعة لا تتجاوز 1000 ملغ/ساعة (1 غرام خلال 60 دقيقة على الأقل؛ 1.5–2 غرام خلال 90–120 دقيقة) لمنع تحرر الهيستامين واحمرار الجسم وهبوط الضغط.'
      }
    ],
    linkedTopicIds: [],
    linkedCalculatorIds: ['vanco', 'crcl', 'peds_dosing'],
    primaryCitations: [
      {
        bookId: 'accp-2026-vol1',
        bookTitle: 'ACCP Updates in Therapeutics 2026 — Volume 1',
        chapterId: 'accp-v1-critical-care-sepsis',
        chapterTitle: 'Critical Care: Severe Sepsis, Septic Shock & Vancomycin AUC/MIC Monitoring',
        sectionId: 'accp-sepsis-sec7',
        pageRange: 'pp. 68–142',
        evidenceGrade: 'IDSA/ASHP/SIDP Consensus Guidelines',
        verbatimExcerpt: 'Target PK/PD Parameter: 24-hour Area Under the Curve to Minimum Inhibitory Concentration ratio (AUC24/MIC) of 400 to 600 mg*hr/L (assuming an institutional broth microdilution MIC <= 1 mg/L).'
      },
      {
        bookId: 'stockleys-drug-interactions',
        bookTitle: "Stockley's Drug Interactions (13th Ed.)",
        chapterId: 'stockleys-sec3-antimicrobials-cns-chelation',
        chapterTitle: 'Section 3: Antimicrobials & Synergistic Nephrotoxicity',
        sectionId: 'stk-3-1',
        pageRange: 'pp. 710–945',
        evidenceGrade: 'Stockley Severity: MAJOR',
        verbatimExcerpt: 'Vancomycin + Piperacillin/Tazobactam or Aminoglycosides: Clinical meta-analyses demonstrate a 2.5- to 3.5-fold higher incidence of acute kidney injury (AKI) with Vancomycin + Piperacillin/Tazobactam compared to Vancomycin + Cefepime or Meropenem.'
      }
    ]
  },
  {
    id: 'drug-gentamicin-aminoglycoside',
    slug: 'gentamicin-tobramycin-aminoglycosides',
    genericName: 'Gentamicin / Tobramycin (Aminoglycosides)',
    genericNameAr: 'جنتاميسين / توبراميسين (الأمينوغليكوزيدات - Aminoglycosides)',
    brandNames: ['Garamycin', 'Nebcin'],
    pharmacologicClass: 'Aminoglycoside Antibacterial (30S Ribosomal Subunit Inhibitor)',
    pharmacologicClassAr: 'مضاد حيوي من الأمينوغليكوزيدات (مثبط الوحدة الريبوسومية 30S)',
    therapeuticCategory: 'Concentration-Dependent Gram-Negative Bactericidal Therapy & Extended-Interval PK Dosing',
    therapeuticCategoryAr: 'علاج قاتل للبكتيريا سالبة الغرام يعتمد على التركيز؛ نظام الجرعات المتباعدة بالحركية الدوائية',
    atcCode: 'J01GB03',
    rxNormCui: '4750',
    isHighAlertMedication: true,
    highAlertNote: 'TDM & PK Required: Use Adjusted Body Weight (AdjBW = IBW + 0.4 × [TBW - IBW]) in obese patients (TBW > 120% IBW). Extended-interval (7 mg/kg) requires strict random level nomogram (Hartford) or peak/trough TDM.',
    highAlertNoteAr: 'يتطلب مراقبة دوائية (TDM) وحساب الوزن المعدل (AdjBW) لدى البدينين. نظام الجرعة العالية المتباعدة (7 ملغ/كجم) يتطلب مراقبة المستوى العشوائي (مخطط هارتفورد).',
    isPriorityPhase4Drug: false,
    overviewSummary: 'Concentration-dependent bactericidal aminoglycosides exhibiting a prolonged Post-Antibiotic Effect (PAE). Administered via High-Dose Extended-Interval Dosing (7 mg/kg q24–48h per Hartford Nomogram) for Gram-negative infections to maximize Cmax/MIC (≥8–10) while allowing drug-free trough intervals (<1 mcg/mL) to saturate less into renal proximal tubules and cochlear hair cells.',
    overviewSummaryAr: 'مضادات حيوية قاتلة للبكتيريا تعتمد على ذروة التركيز (Cmax/MIC ≥ 8–10) وتتمتع بتأثير ما بعد المضاد الحيوي (PAE). تعطى بنظام الجرعة العالية المتباعدة (7 ملغ/كجم كل 24–48 ساعة وفق مخطط هارتفورد) لتعظيم الفعالية وتقليل السمية الكلوية والسمعية.',
    mechanismOfAction: 'Irreversibly binds to the 30S ribosomal subunit of aerobic Gram-negative bacilli (and synergistically with cell-wall-active agents against Gram-positive cocci), causing misreading of mRNA and bactericidal cell membrane disruption.',
    mechanismOfActionAr: 'يرتبط بشكل غير عكوس بالوحدة الريبوسومية 30S للبكتيريا الهوائية سالبة الغرام مما يؤدي لقراءة خاطئة للـ mRNA وتدمير الغشاء الخلوي البكتيري.',
    pharmacokinetics: {
      onset: 'Immediate post-30-min IV infusion peak',
      peak: '30 minutes after completion of 30-min infusion: Extended-interval 20–30 mcg/mL; Traditional Gram-negative 6–10 mcg/mL; Gram-positive synergy 3–4 mcg/mL',
      halfLife: 'Normal renal function: 2–3 hours; severe CKD: 24–60 hours; Vd ≈ 0.25 L/kg (hydrophilic extracellular distribution)',
      metabolism: 'No hepatic metabolism',
      elimination: 'Renal (>95% excreted unchanged via glomerular filtration)'
    },
    indications: [
      {
        indication: 'Serious Aerobic Gram-Negative Bacillary Infections — Extended-Interval PK Dosing (Hartford Nomogram)',
        indicationAr: 'العدوى الخطيرة بالعصيات سالبة الغرام — نظام الجرعة العالية المتباعدة (Hartford Nomogram)',
        patientPopulation: 'Adults with CrCl ≥ 20 mL/min (excluding pregnancy, burns >20%, ascites, or Gram-positive endocarditis synergy)',
        evidenceStrength: 'Hartford PK Standard / IDSA Grade A',
        clinicalNotes: 'Administer 7 mg/kg IV (using IBW, or Adjusted Body Weight = IBW + 0.4×[TBW-IBW] if obese) and obtain a single random serum concentration 6 to 14 hours after the start of the infusion to determine q24h, q36h, or q48h interval.',
        clinicalNotesAr: 'يعطى 7 ملغ/كجم وريدياً (باستخدام الوزن المثالي أو الوزن المعدل في السمنة) ويسحب مستوى عشوائي واحد بعد 6–14 ساعة لتحديد التكرار كل 24 أو 36 أو 48 ساعة.',
        citation: {
          bookId: 'accp-2026-vol2',
          bookTitle: 'ACCP Updates in Therapeutics 2026 — Volume 2',
          chapterId: 'accp-v2-nephrology-aki-ckd',
          chapterTitle: 'Chapter 6: Nephrology: Acute Kidney Injury, Drug-Induced Nephrotoxicity & Severe Electrolyte Emergencies',
          sectionId: 'accp-neph-sec3',
          pageRange: 'pp. 215–288',
          evidenceGrade: 'Hartford Extended-Interval PK Protocol',
          verbatimExcerpt: 'Utilize once-daily consolidated high-dose extended-interval dosing (5-7 mg/kg) which maximizes peak concentration (Cmax/MIC) while allowing trough concentrations to drop to undetectable levels (< 0.5 mcg/mL), clearing intracellular aminoglycoside accumulation.'
        }
      },
      {
        indication: 'Gram-Positive Infective Endocarditis Synergy (Enterococcal / Streptococcal)',
        indicationAr: 'التآزر الدوائي في التهاب الشغاف البكتيري بالمكورات المعوية أو العقدية',
        patientPopulation: 'Adults with Enterococcal or Streptococcal infective endocarditis',
        evidenceStrength: 'AHA Endocarditis Guideline Class I',
        clinicalNotes: 'Use low synergy dose: 1 mg/kg IV q8h (or 3 mg/kg q24h for streptococcal IE) targeting peak 3–4 mcg/mL and trough < 1 mcg/mL.',
        clinicalNotesAr: 'تستخدم جرعة التآزر المنخفضة: 1 ملغ/كجم كل 8 ساعات بهدف ذروة 3–4 ميكروغرام/مل وقاع < 1 ميكروغرام/مل.',
        citation: {
          bookId: 'accp-2026-vol2',
          bookTitle: 'ACCP Updates in Therapeutics 2026 — Volume 2',
          chapterId: 'accp-v2-nephrology-aki-ckd',
          chapterTitle: 'Chapter 6: Nephrology: Drug-Induced Nephrotoxicity Mechanisms',
          sectionId: 'accp-neph-sec3',
          pageRange: 'pp. 215–288',
          evidenceGrade: 'AHA Endocarditis / PK Protocol',
          verbatimExcerpt: 'Aminoglycosides (Gentamicin, Tobramycin, Amikacin): Polybasic molecules bind to megalin-cubilin receptor complexes on the brush border of proximal tubular cells.'
        }
      }
    ],
    adultDosing: [
      {
        id: 'aminoglycoside-hartford',
        indication: 'High-Dose Extended-Interval Regimen (Hartford Nomogram)',
        indicationAr: 'نظام الجرعة العالية المتباعدة (مخطط هارتفورد)',
        route: 'IV Infusion over 30–60 minutes',
        initialDose: 'Gentamicin / Tobramycin: 5–7 mg/kg IV (Amikacin: 15–20 mg/kg IV) based on IBW (or AdjBW = IBW + 0.4 × [TBW - IBW] if TBW > 1.2 × IBW)',
        maintenanceOrTargetDose: 'CrCl ≥ 60 mL/min: q24h; CrCl 40–59 mL/min: q36h; CrCl 20–39 mL/min: q48h (verified by 6–14h serum level)',
        maxDose: '7 mg/kg/dose (Gentamicin/Tobramycin)',
        titrationSchedule: 'Draw random serum level 6–14 hours after start of first infusion and plot on Hartford Nomogram; ensure trough < 0.5–1 mcg/mL prior to next dose.',
        titrationScheduleAr: 'اسحب تركيز المصل بعد 6–14 ساعة من بداية التسريب الأول وطابقه على مخطط هارتفورد؛ وتأكد أن القاع < 0.5–1 ميكروغرام/مل.',
        clinicalPearl: 'Because aminoglycosides are hydrophilic (Vd ≈ 0.25 L/kg) and poorly penetrate adipose tissue, using Actual Body Weight in obese patients causes severe overdose and nephrotoxicity/ototoxicity—always calculate Adjusted Body Weight: AdjBW = IBW + 0.4 × (TBW - IBW).',
        clinicalPearlAr: 'الأمينوغليكوزيدات محبة للماء ولا تدخل النسيج الدهني بسهولة؛ لذلك فإن استخدام الوزن الفعلي في السمنة يسبب تسمماً شديداً، ويجب دائماً حساب الوزن المعدل (AdjBW).',
        citation: {
          bookId: 'accp-2026-vol2',
          bookTitle: 'ACCP Updates in Therapeutics 2026 — Volume 2',
          chapterId: 'accp-v2-nephrology-aki-ckd',
          chapterTitle: 'Chapter 6: Nephrology: Drug-Induced Nephrotoxicity Mechanisms',
          sectionId: 'accp-neph-sec3',
          pageRange: 'pp. 215–288',
          evidenceGrade: 'Hartford PK Standard',
          verbatimExcerpt: 'Utilize once-daily consolidated high-dose extended-interval dosing (5-7 mg/kg) which maximizes peak concentration (Cmax/MIC) while allowing trough concentrations to drop to undetectable levels (< 0.5 mcg/mL).'
        }
      }
    ],
    pediatricDosing: {
      isSupportedInSources: true,
      summary: 'Pediatric Traditional Dosing: 2.5 mg/kg/dose IV every 8 hours (or Extended-Interval 4.5–7.5 mg/kg/dose IV every 24 hours in children ≥ 3 months with normal renal function). Perform peak and trough TDM.',
      summaryAr: 'في الأطفال: الجرعة التقليدية 2.5 ملغ/كجم وريدياً كل 8 ساعات (أو الجرعة المتباعدة 4.5–7.5 ملغ/كجم كل 24 ساعة للأطفال ذوي وظائف الكلى الطبيعية) مع مراقبة القمة والقاع.',
      weightBasedDose: '2.5 mg/kg/dose IV q8h (traditional) or 5–7.5 mg/kg/dose IV q24h (extended-interval)',
      precautions: 'Neonates have an expanded extracellular fluid volume (Vd 0.4–0.5 L/kg) and reduced GFR requiring extended intervals (q24–48h).',
      precautionsAr: 'حديثو الولادة لديهم حجم توزع أكبر ورشح كبيبي أقل مما يتطلب فترات متباعدة (كل 24–48 ساعة).',
      citation: {
        bookId: 'accp-2026-vol2',
        bookTitle: 'ACCP Updates in Therapeutics 2026 — Volume 2',
        chapterId: 'accp-v2-nephrology-aki-ckd',
        chapterTitle: 'Chapter 6: Nephrology: Drug-Induced Nephrotoxicity',
        sectionId: 'accp-neph-sec3',
        pageRange: 'pp. 215–288',
        evidenceGrade: 'Pediatric PK Standard',
        verbatimExcerpt: 'Utilize once-daily consolidated high-dose extended-interval dosing (5-7 mg/kg) which maximizes peak concentration (Cmax/MIC).'
      }
    },
    renalAdjustments: [
      {
        organSystem: 'renal',
        renalMetric: 'CrCl (Cockcroft-Gault, mL/min)',
        thresholdLabel: 'Cockcroft-Gault CrCl 40–59 mL/min, CrCl 20–39 mL/min, & CrCl < 20 mL/min / IHD',
        thresholdLabelAr: 'تصفية الكرياتينين (CrCl) 40–59، و20–39، وأقل من 20 مل/دقيقة أو الغسيل الدموي',
        recommendation: 'Extended-Interval (5–7 mg/kg): CrCl ≥ 60 mL/min → q24h; CrCl 40–59 mL/min → q36h; CrCl 20–39 mL/min → q48h. CrCl < 20 mL/min or Dialysis: DO NOT use high-dose extended-interval (7 mg/kg); use traditional loading dose (2 mg/kg) and redose AFTER hemodialysis based on serum levels (< 2 mcg/mL).',
        recommendationAr: 'في نظام 5–7 ملغ/كجم: تصفية CrCl ≥ 60 كل 24 ساعة؛ تصفية 40–59 كل 36 ساعة؛ تصفية 20–39 كل 48 ساعة. أما إذا كانت التصفية < 20 مل/دقيقة فيُمنع نظام الجرعة العالية وتستخدم الجرعة التقليدية بعد الغسيل.',
        citation: {
          bookId: 'hospital-compendium',
          bookTitle: 'Hospital Dosing, Electrolytes & Critical Care Protocols',
          chapterId: 'hospital-compendium-antimicrobial-crrt',
          chapterTitle: 'Section E: Extended-Infusion Beta-Lactam Protocols & CRRT/IHD Dosing',
          sectionId: 'hc-e-s1',
          pageRange: 'Compendium Sec. E (pp. 125–160)',
          evidenceGrade: 'Hospital P&T Renal Dosing Standard',
          verbatimExcerpt: 'For dialyzable antimicrobials (Beta-lactams, Aminoglycosides, Vancomycin, Fluconazole, Acyclovir, Metronidazole), always administer the daily maintenance dose AFTER the hemodialysis session on dialysis days.'
        }
      }
    ],
    hepaticAdjustments: [
      {
        organSystem: 'hepatic',
        isDocumentedChildPughRule: false,
        thresholdLabel: 'Hepatic Impairment / Cirrhosis with Ascites (No Child-Pugh Dose Table — Avoid due to HRS Risk)',
        thresholdLabelAr: 'القصور الكبدي / الحبن (لا يوجد جدول Child-Pugh — يُتجنب بسبب خطر المتلازمة الكبدية الكلوية)',
        recommendation: 'No Child-Pugh metabolic dose adjustment table exists (0% hepatic metabolism), but aminoglycosides should be avoided in decompensated cirrhosis with ascites due to extreme susceptibility to nephrotoxicity/Hepatorenal Syndrome and expanded extracellular Vd.',
        recommendationAr: 'لا يستقلب كبدياً، ولكن يجب تجنب الأمينوغليكوزيدات في تليف الكبد اللاتعاوضي بسبب الخطر الشديد للمتلازمة الكبدية الكلوية وتوسع حجم التوزع في الحبن.',
        citation: {
          bookId: 'accp-2026-vol2',
          bookTitle: 'ACCP Updates in Therapeutics 2026 — Volume 2',
          chapterId: 'accp-v2-nephrology-aki-ckd',
          chapterTitle: 'Chapter 6: Nephrology: Drug-Induced Nephrotoxicity',
          sectionId: 'accp-neph-sec3',
          pageRange: 'pp. 215–288',
          evidenceGrade: 'Nephrology Consensus',
          verbatimExcerpt: 'Aminoglycosides (Gentamicin, Tobramycin, Amikacin): Polybasic molecules bind to megalin-cubilin receptor complexes on the brush border of proximal tubular cells, undergo endocytosis, and accumulate inside lysosomes, causing lysosomal rupture, mitochondrial dysfunction, and non-oliguric ATN.'
        }
      }
    ],
    contraindicationsAndWarnings: [
      {
        type: 'boxed_warning',
        severity: 'major',
        title: 'Irreversible Vestibular/Cochlear Ototoxicity, Nephrotoxicity & Neuromuscular Blockade',
        titleAr: 'السمية السمعية والدهليزية غير العكوسة، والسمية الكلوية، والحصار العصبي العضلي',
        description: 'Aminoglycosides cause proximal renal tubular necrosis (usually reversible) and destruction of cochlear/vestibular hair cells (often permanent), and can aggravate neuromuscular weakness in Myasthenia Gravis.',
        descriptionAr: 'تسبب الأمينوغليكوزيدات نخر الأنيبيبات الكلوية وتلف الخلايا الشعرية السمعية والدهليزية (قد يكون دائماً)، كما تزيد الضعف العضلي في الوهن العضلي الوبيل.',
        clinicalAction: 'Ensure trough < 0.5–1 mcg/mL (extended-interval) or < 2 mcg/mL (traditional) and limit therapy duration to the shortest effective course.',
        clinicalActionAr: 'تأكد من أن تركيز القاع < 0.5–1 ميكروغرام/مل واقتصر على أقصر مدة علاجية فعالة.',
        citation: {
          bookId: 'stockleys-drug-interactions',
          bookTitle: "Stockley's Drug Interactions (13th Ed.)",
          chapterId: 'stockleys-sec3-antimicrobials-cns-chelation',
          chapterTitle: 'Section 3: Antimicrobials & Synergistic Nephrotoxicity',
          sectionId: 'stk-3-1',
          pageRange: 'pp. 710–945',
          evidenceGrade: 'Stockley Severity: MAJOR',
          verbatimExcerpt: 'Vancomycin + Piperacillin/Tazobactam or Aminoglycosides: Clinical meta-analyses demonstrate a 2.5- to 3.5-fold higher incidence of acute kidney injury (AKI).'
        }
      }
    ],
    interactions: [
      {
        interactingAgent: 'Loop Diuretics (Furosemide, Bumetanide) & Vancomycin',
        interactingAgentAr: 'مدرات العروة (فوروسيميد، بوميتانيد) وفانكومايسين',
        severity: 'major',
        mechanism: 'Additive cochlear hair-cell damage and proximal renal tubular nephrotoxicity.',
        mechanismAr: 'تآزر السمية القوقعية السمعية والسمية الكلوية الأنيبيبية.',
        clinicalManagement: 'Avoid concomitant nephrotoxins/ototoxins where possible; monitor serum creatinine every 24–48 hours and perform strict TDM.',
        clinicalManagementAr: 'تجنب الجمع مع الأدوية السامة للكلى والأذن قدر الإمكان، وراقب الكرياتينين والتراكيز الدوائية بدقة.',
        citation: {
          bookId: 'stockleys-drug-interactions',
          bookTitle: "Stockley's Drug Interactions (13th Ed.)",
          chapterId: 'stockleys-sec3-antimicrobials-cns-chelation',
          chapterTitle: 'Section 3: Antimicrobials & Synergistic Nephrotoxicity',
          sectionId: 'stk-3-1',
          pageRange: 'pp. 710–945',
          evidenceGrade: 'Stockley Severity: MAJOR',
          verbatimExcerpt: 'Vancomycin + Piperacillin/Tazobactam or Aminoglycosides: Clinical meta-analyses demonstrate a 2.5- to 3.5-fold higher incidence of acute kidney injury (AKI).'
        }
      }
    ],
    monitoringParameters: [
      {
        parameter: 'Serum Aminoglycoside Concentrations (6–14h Hartford Random Level or Peak/Trough) & SCr',
        parameterAr: 'تركيز الأمينوغليكوزيد في المصل (مستوى هارتفورد 6–14 ساعة أو القمة والقاع) والكرياتينين',
        frequency: '6–14h after first extended-interval dose (or prior to 3rd/4th traditional dose); SCr every 24–48h',
        targetRange: 'Extended-interval: Peak 20–30 mcg/mL, Trough < 0.5–1 mcg/mL; Traditional: Peak 6–10 mcg/mL, Trough < 2 mcg/mL',
        actionIfAbnormal: 'Extend dosing interval from q24h to q36h or q48h if random level falls in the extended zone or if trough ≥ 1–2 mcg/mL.',
        actionIfAbnormalAr: 'باعد الفترة الزمنية إلى كل 36 أو 48 ساعة إذا ارتفع المستوى العشوائي أو كان القاع ≥ 1–2 ميكروغرام/مل.'
      }
    ],
    administrationGuidelines: [
      {
        title: 'Separate IV Infusion From Beta-Lactam Antibiotics',
        titleAr: 'فصل التسريب الوريدي عن مضادات البيتا-لاكتام',
        instruction: 'Infuse over 30–60 minutes. Do NOT co-infuse through the same IV lumen simultaneously with penicillins or cephalosporins (e.g., piperacillin-tazobactam, cefepime), as beta-lactams chemically inactivate aminoglycosides in vitro; flush line with 0.9% NaCl before and after.',
        instructionAr: 'يسرب خلال 30–60 دقيقة، ولا يعطى في نفس الخط الوريدي بالتزامن مع البنسلينات أو السيفالوسبورينات لأنها تثبط الأمينوغليكوزيدات كيميائياً؛ اشطف الخط بمحلول ملحي قبل وبعد الإعطاء.'
      }
    ],
    linkedTopicIds: [],
    linkedCalculatorIds: ['crcl', 'vanco', 'peds_dosing'],
    primaryCitations: [
      {
        bookId: 'accp-2026-vol2',
        bookTitle: 'ACCP Updates in Therapeutics 2026 — Volume 2',
        chapterId: 'accp-v2-nephrology-aki-ckd',
        chapterTitle: 'Chapter 6: Nephrology: Acute Kidney Injury & Drug-Induced Nephrotoxicity',
        sectionId: 'accp-neph-sec3',
        pageRange: 'pp. 215–288',
        evidenceGrade: 'Hartford Extended-Interval PK Protocol',
        verbatimExcerpt: 'Utilize once-daily consolidated high-dose extended-interval dosing (5-7 mg/kg) which maximizes peak concentration (Cmax/MIC) while allowing trough concentrations to drop to undetectable levels (< 0.5 mcg/mL), clearing intracellular aminoglycoside accumulation.'
      }
    ]
  },
  {
    id: 'drug-phenytoin',
    slug: 'phenytoin-dilantin-winter-tozer',
    genericName: 'Phenytoin / Fosphenytoin',
    genericNameAr: 'فينيتوين (Phenytoin - Dilantin)',
    brandNames: ['Dilantin', 'Epanutin', 'Cerebyx (Fosphenytoin)'],
    pharmacologicClass: 'Hydantoin Anticonvulsant (Voltage-Gated Sodium Channel Blocker; Non-Linear Michaelis-Menten PK)',
    pharmacologicClassAr: 'مضاد اختلاج (حاصر قنوات الصوديوم؛ حركية دوائية غير خطية Michaelis-Menten)',
    therapeuticCategory: 'Status Epilepticus & Focal/Generalized Tonic-Clonic Seizures; Winter-Tozer Albumin/Renal TDM',
    therapeuticCategoryAr: 'علاج الحالة الصرعية والاختلاجات؛ المراقبة الدوائية عبر معادلة Winter-Tozer للألبومين والكلى',
    atcCode: 'N03AB02',
    rxNormCui: '8183',
    isHighAlertMedication: true,
    highAlertNote: 'Narrow Therapeutic Index (Total 10–20 mcg/mL; Free 1–2 mcg/mL) & Non-Linear Saturable PK: Always correct total phenytoin for hypoalbuminemia (<3.5 g/dL) and renal failure (CrCl < 10 mL/min) using the Sheiner-Tozer (Winter-Tozer) equation.',
    highAlertNoteAr: 'نافذة علاجية ضيقة (الإجمالي 10–20 ميكروغرام/مل؛ الحر 1–2 ميكروغرام/مل) وحركية غير خطية: يجب تصحيح المستوى الإجمالي عند نقص الألبومين أو القصور الكلوي بمعادلة Winter-Tozer.',
    isPriorityPhase4Drug: false,
    overviewSummary: 'Narrow-therapeutic-index voltage-gated sodium channel blocker highly bound (~90%) to serum albumin and exhibiting saturable Michaelis-Menten hepatic metabolism (CYP2C9/2C19). Requires mandatory Sheiner-Tozer (Winter-Tozer) correction whenever serum albumin is low (<3.5 g/dL) or in ESRD/uremia.',
    overviewSummaryAr: 'مضاد اختلاج ذو نافذة علاجية ضيقة يرتبط بالألبومين بنسبة ~90% ويخضع لاستقلاب كبدي قابل للتشبع (Michaelis-Menten). يتطلب تصحيح مستواه الإجمالي بمعادلة Winter-Tozer لدى مرضى نقص الألبومين أو الفشل الكلوي.',
    mechanismOfAction: 'Stabilizes neuronal membranes in the motor cortex by prolonging the inactivated state of voltage-dependent Na+ channels, limiting repetitive high-frequency action potential firing. Exhibits capacity-limited (Michaelis-Menten) hepatic hydroxylation where small dose increases above Km (~4–6 mg/L) produce disproportionate, toxic increases in serum concentration.',
    mechanismOfActionAr: 'يثبت الأغشية العصبية عبر إطالة طور عدم التفعيل لقنوات الصوديوم المعتمدة على الفولتية. يخضع لاستقلاب كبدي محدود السعة بحيث تؤدي الزيادات البسيطة في الجرعة إلى ارتفاعات غير خطية وسامة في تركيز الدم.',
    pharmacokinetics: {
      onset: 'IV loading: 15–30 minutes; PO: 2–24 hours',
      peak: 'PO prompt-release: 1.5–3 hours; PO extended-release (Dilantin Kapseals): 4–12 hours',
      halfLife: 'Concentration-dependent (non-linear): averages 22 hours (range 7 to 42+ hours as hepatic CYP2C9 saturates)',
      metabolism: 'Saturable hepatic parahydroxylation via CYP2C9 (major) and CYP2C19 (minor) to inactive HPPH',
      elimination: 'Renal excretion of glucuronide metabolites (<5% unchanged); 90% protein-bound to albumin'
    },
    indications: [
      {
        indication: 'Status Epilepticus (Second-Line Antiseizure Loading After Benzodiazepines) & Seizure Prophylaxis',
        indicationAr: 'الحالة الصرعية (الخط الثاني بعد البنزوديازيبينات) والوقاية من الاختلاجات',
        patientPopulation: 'Adults & Pediatrics with benzodiazepine-refractory seizures',
        evidenceStrength: 'Neurocritical Care / AES Class I',
        clinicalNotes: 'Target Total Phenytoin 10–20 mcg/mL (or Free Phenytoin 1.0–2.0 mcg/mL). In hypoalbuminemia, use the Winter-Tozer equation: C_corrected = C_measured / [(k × Albumin) + 0.1], where k = 0.2 (normal renal function) or k = 0.1 (CrCl < 10 mL/min / ESRD due to uremic displacement from albumin).',
        clinicalNotesAr: 'الهدف العلاجي الإجمالي 10–20 ميكروغرام/مل (أو الحر 1–2 ميكروغرام/مل). في نقص الألبومين تطبق معادلة Winter-Tozer بمعامل 0.2 (أو 0.1 في الفشل الكلوي المتقدم).',
        citation: {
          bookId: 'clinical-casebook-guide',
          bookTitle: 'Pharmacotherapy Casebook: A Patient-Focused Approach (13th Ed.)',
          chapterId: 'casebook-section3-benchmark-cases',
          chapterTitle: 'Section III: Benchmark Clinical Cases & OSCE Rubric',
          sectionId: 'cb3-s4',
          pageRange: 'pp. 176–245',
          evidenceGrade: 'TDM Clinical Standard',
          verbatimExcerpt: 'Calculates CrCl, Corrected Ca/Na/Phenytoin, & allergy type.'
        }
      }
    ],
    adultDosing: [
      {
        id: 'phenytoin-loading-maint',
        indication: 'Status Epilepticus IV Loading & Oral/IV Maintenance Dosing',
        indicationAr: 'جرعة التحميل الوريدية في الحالة الصرعية وجرعة الصيانة',
        route: 'IV Infusion (max 50 mg/min) or PO',
        initialDose: 'Status Epilepticus Loading Dose: 15–20 mg/kg IV (max single load 1,500 mg) infused at ≤ 50 mg/min (≤ 25 mg/min in elderly or cardiac disease). Incremental Reloading Dose: Dose (mg) = Vd (0.7 L/kg × Weight) × (Target_Css - Corrected_Current_Css) / (S × F), where S = 0.92 for phenytoin sodium.',
        maintenanceOrTargetDose: '300 mg/day PO/IV (or 4–6 mg/kg/day) given once daily (extended-release capsule) or divided q8–12h',
        maxDose: 'Adjust strictly in small 25–30 mg/day increments when corrected serum level is > 7–8 mcg/mL due to Michaelis-Menten saturation',
        titrationSchedule: 'Check post-load level 2 hours after IV infusion completion; check steady-state trough 5–7 days after maintenance initiation or dose adjustment.',
        titrationScheduleAr: 'يفحص المستوى بعد ساعتين من انتهاء جرعة التحميل الوريدية، وبعد 5–7 أيام من تعديل جرعة الصيانة.',
        clinicalPearl: 'Never increase maintenance dose linearly when corrected phenytoin is ≥ 8–10 mcg/mL; a 300 mg → 400 mg/day increase can cause serum concentration to jump from 9 mcg/mL to > 25 mcg/mL (nystagmus, ataxia, coma).',
        clinicalPearlAr: 'لا ترفع جرعة الصيانة بشكل خطي كبير عندما يقترب التركيز من 8–10 ميكروغرام/مل لأن تشبع الإنزيمات قد يقفز بالتركيز إلى مستويات سامة (> 25 ميكروغرام/مل).',
        citation: {
          bookId: 'hospital-compendium',
          bookTitle: 'Hospital Dosing, Electrolytes & Critical Care Protocols',
          chapterId: 'notebooklm-icu-stewardship-hub',
          chapterTitle: 'Section D: ICU Daily Rounding Checklist & Tube Feeding Rules',
          sectionId: 'hc-d-s3',
          pageRange: 'Compendium Sec. D (pp. 93–124)',
          evidenceGrade: 'TDM Clinical Standard',
          verbatimExcerpt: 'Phenytoin Suspension, Ciprofloxacin, and Levofloxacin bind to enteral nutrition proteins and divalent cations inside nasogastric/orogastric tubes, reducing bioavailability by 50–70%.'
        }
      }
    ],
    pediatricDosing: {
      isSupportedInSources: true,
      summary: 'Pediatric Status Epilepticus IV Load: 15–20 mg/kg IV infused at ≤ 1 mg/kg/min (max 50 mg/min). Pediatric Maintenance: 5–8 mg/kg/day PO/IV divided every 8–12 hours.',
      summaryAr: 'في الأطفال: جرعة التحميل الوريدية 15–20 ملغ/كجم بسرعة لا تتجاوز 1 ملغ/كجم/دقيقة (بحد أقصى 50 ملغ/دقيقة)، وجرعة الصيانة 5–8 ملغ/كجم/يوم مقسمة كل 8–12 ساعة.',
      weightBasedDose: 'Load: 15–20 mg/kg IV (max rate 1 mg/kg/min); Maintenance: 5–8 mg/kg/day divided q8–12h',
      precautions: 'Continuous ECG and BP monitoring required during IV loading in children.',
      precautionsAr: 'تخطيط القلب المستمر ومراقبة ضغط الدم إلزاميان أثناء إعطاء جرعة التحميل الوريدية للأطفال.',
      citation: {
        bookId: 'hospital-compendium',
        bookTitle: 'Hospital Dosing, Electrolytes & Critical Care Protocols',
        chapterId: 'hospital-compendium-protocols',
        chapterTitle: 'Pediatric & Adult Dosing Protocols',
        sectionId: 'hosp-sec1',
        pageRange: 'pp. 1–42',
        evidenceGrade: 'PALS / AES Guideline',
        verbatimExcerpt: 'High-alert medications carry a heightened risk of causing catastrophic patient harm when used in error.'
      }
    },
    renalAdjustments: [
      {
        organSystem: 'renal',
        renalMetric: 'CrCl (Cockcroft-Gault, mL/min)',
        thresholdLabel: 'Cockcroft-Gault CrCl < 10 mL/min or ESRD / Uremia (Winter-Tozer Coefficient k = 0.1)',
        thresholdLabelAr: 'تصفية الكرياتينين (CrCl) < 10 مل/دقيقة أو الفشل الكلوي المتقدم (معامل Winter-Tozer = 0.1)',
        recommendation: 'Endogenous uremic toxins in CrCl < 10 mL/min displace phenytoin from albumin binding sites, doubling the unbound free fraction (~20% instead of 10%). When calculating Corrected Phenytoin in CrCl < 10 mL/min, use the uremic Winter-Tozer denominator: C_corrected = C_measured / [(0.1 × Albumin) + 0.1], or measure Free Phenytoin directly (target 1–2 mcg/mL).',
        recommendationAr: 'تزيح السموم اليوريمية الفينيتوين عن الألبومين في الفشل الكلوي المتقدم فتتضاعف النسبة الحرة؛ لذا يستخدم المعامل 0.1 بدلاً من 0.2 في معادلة Winter-Tozer، أو يقاس الفينيتوين الحر مباشرة.',
        citation: {
          bookId: 'clinical-casebook-guide',
          bookTitle: 'Pharmacotherapy Casebook: A Patient-Focused Approach (13th Ed.)',
          chapterId: 'casebook-section3-benchmark-cases',
          chapterTitle: 'Section III: Benchmark Clinical Cases & OSCE Rubric',
          sectionId: 'cb3-s4',
          pageRange: 'pp. 176–245',
          evidenceGrade: 'TDM Clinical Standard',
          verbatimExcerpt: 'Calculates exact CrCl (Cockcroft-Gault IBW/AdjBW), Child-Pugh, CHA2DS2-VASc, or Corrected Labs.'
        }
      }
    ],
    hepaticAdjustments: [
      {
        organSystem: 'hepatic',
        isDocumentedChildPughRule: true,
        thresholdLabel: 'Cirrhosis / Child-Pugh B & C with Hypoalbuminemia (Albumin < 3.5 g/dL)',
        thresholdLabelAr: 'تليف الكبد (Child-Pugh B/C) ونقص ألبومين الدم (< 3.5 غ/دسل)',
        recommendation: 'Both reduced CYP2C9 intrinsic clearance and hypoalbuminemia occur in Child-Pugh B/C cirrhosis. Reduce maintenance dose by 25–50% in Child-Pugh B/C and ALWAYS correct measured total phenytoin for serum albumin before adjusting doses to avoid toxic overdosing of a patient whose free phenytoin is already therapeutic.',
        recommendationAr: 'في تليف الكبد ينخفض الاستقلاب الكبدي وينخفض الألبومين معاً؛ صحح المستوى الإجمالي للألبومين دائماً قبل تعديل الجرعة لتجنب التسمم.',
        citation: {
          bookId: 'clinical-casebook-guide',
          bookTitle: 'Pharmacotherapy Casebook: A Patient-Focused Approach (13th Ed.)',
          chapterId: 'casebook-section3-benchmark-cases',
          chapterTitle: 'Section III: Benchmark Clinical Cases & OSCE Rubric',
          sectionId: 'cb3-s4',
          pageRange: 'pp. 176–245',
          evidenceGrade: 'TDM Clinical Standard',
          verbatimExcerpt: 'Calculates exact CrCl (Cockcroft-Gault IBW/AdjBW), Child-Pugh, CHA2DS2-VASc, or Corrected Labs.'
        }
      }
    ],
    contraindicationsAndWarnings: [
      {
        type: 'boxed_warning',
        severity: 'major',
        title: 'Cardiovascular Collapse & Arrhythmias with Rapid IV Infusion (> 50 mg/min) & Purple Glove Syndrome',
        titleAr: 'الوهط الدوراني واضطرابات النظم عند التسريب السريع (> 50 ملغ/دقيقة) ومتلازمة القفاز الأرجواني',
        description: 'IV phenytoin contains propylene glycol and ethanol at pH 12; rapid IV infusion (>50 mg/min in adults or >25 mg/min in elderly/cardiac patients) causes severe hypotension, bradycardia, and ventricular fibrillation. Extravasation causes Purple Glove Syndrome.',
        descriptionAr: 'يحتوي الفينيتوين الوريدي على البروبيلين غليكول بدرجة قلوية عالية (pH 12)؛ التسريب السريع يسبب هبوط ضغط حاد ورجفان بطيني، والتسرب يسبب نخر الأنسجة (متلازمة القفاز الأرجواني).',
        clinicalAction: 'Never exceed 50 mg/min IV (≤25 mg/min in elderly/CVD) with continuous ECG/BP telemetry; dilute ONLY in 0.9% NaCl (precipitates in D5W) and infuse through a 0.22-micron inline filter.',
        clinicalActionAr: 'لا تتجاوز سرعة 50 ملغ/دقيقة (25 ملغ/دقيقة لكبار السن ومرضى القلب)، وخففه حصرياً في محلول ملحي 0.9% (يترسب في الدكستروز) مع مرشح 0.22 ميكرون.',
        citation: {
          bookId: 'hospital-compendium',
          bookTitle: 'Hospital Dosing, Electrolytes & Critical Care Protocols',
          chapterId: 'hospital-compendium-protocols',
          chapterTitle: 'High-Alert Medications & Infusion Safety',
          sectionId: 'hosp-sec1',
          pageRange: 'pp. 1–42',
          evidenceGrade: 'ISMP High-Alert Standard',
          verbatimExcerpt: 'High-alert medications carry a heightened risk of causing catastrophic patient harm when used in error.'
        }
      }
    ],
    interactions: [
      {
        interactingAgent: 'Warfarin, DOACs (Apixaban, Rivaroxaban, Dabigatran, Edoxaban), & CYP3A4/2C9 Substrates',
        interactingAgentAr: 'وارفارين، مضادات التخثر المباشرة (أبيكسابان، ريفاروكسابان)، وأدوية CYP3A4',
        severity: 'contraindicated',
        mechanism: 'Phenytoin is a potent inducer of CYP3A4, CYP2C9, CYP2C19, and P-glycoprotein (P-gp), reducing plasma concentrations of DOACs by 50–66%.',
        mechanismAr: 'الفينيتوين محرض قوي لإنزيمات CYP3A4 وCYP2C9 ومضخة P-gp مما يخفض تراكيز مضادات التخثر المباشرة بنسبة 50–66% ويفقدها فعاليتها.',
        clinicalManagement: 'Avoid concomitant DOACs with phenytoin (contraindicated due to stroke/VTE treatment failure); monitor INR closely if combined with warfarin.',
        clinicalManagementAr: 'تجنب الجمع مع مضادات التخثر المباشرة (DOACs) بسبب خطر الجلطات، وراقب INR بدقة مع الوارفارين.',
        citation: {
          bookId: 'stockleys-drug-interactions',
          bookTitle: "Stockley's Drug Interactions (13th Ed.)",
          chapterId: 'stockleys-sec1-anticoagulants-antiplatelets',
          chapterTitle: 'Section 1: Anticoagulants & Enzyme Inducers',
          sectionId: 'stk-1-2',
          pageRange: 'pp. 210–388',
          evidenceGrade: 'Stockley Severity: CONTRAINDICATED',
          verbatimExcerpt: 'Strong Inducers (Phenytoin, Carbamazepine, Phenobarbital, Rifampicin, St John’s Wort) reduce DOAC plasma concentrations by 50–66% and are contraindicated with all DOACs due to stroke/VTE treatment failure.'
        }
      },
      {
        interactingAgent: 'Continuous Enteral Tube Feedings (Tube Feeds)',
        interactingAgentAr: 'التغذية الأنبوبية المعوية المستمرة (Enteral Tube Feeds)',
        severity: 'major',
        mechanism: 'Enteral nutrition formulas chelate/bind oral phenytoin suspension in the GI tract, reducing phenytoin bioavailability by 50–70% and causing breakthrough seizures.',
        mechanismAr: 'ترتبط مستحضرات التغذية الأنبوبية بمعلق الفينيتوين الفموي في الأمعاء وتقلل امتصاصه بنسبة 50–70% مما يسبب اختلاجات اختراقية.',
        clinicalManagement: 'Hold enteral tube feedings for 1 to 2 hours BEFORE and 1 to 2 hours AFTER each oral/enteral phenytoin dose, and flush feeding tube with water.',
        clinicalManagementAr: 'أوقف التغذية الأنبوبية لمدة ساعة إلى ساعتين قبل وساعة إلى ساعتين بعد إعطاء جرعة الفينيتوين مع شطف الأنبوب بالماء.',
        citation: {
          bookId: 'hospital-compendium',
          bookTitle: 'Hospital Dosing, Electrolytes & Critical Care Protocols',
          chapterId: 'notebooklm-icu-stewardship-hub',
          chapterTitle: 'Section D: Hospital-Wide 1:1 Bioequivalent IV-to-PO Conversion & Tube Feeding Rules',
          sectionId: 'hc-d-s3',
          pageRange: 'Compendium Sec. D (pp. 93–124)',
          evidenceGrade: 'Hospital P&T Stewardship Policy',
          verbatimExcerpt: 'Phenytoin Suspension, Ciprofloxacin, and Levofloxacin bind to enteral nutrition proteins and divalent cations inside nasogastric/orogastric tubes, reducing bioavailability by 50–70%. Hold continuous enteral tube feeds for 1 to 2 hours BEFORE and 1 to 2 hours AFTER administering enteral Phenytoin or Fluoroquinolones!'
        }
      }
    ],
    monitoringParameters: [
      {
        parameter: 'Measured & Winter-Tozer Corrected Total Phenytoin + Serum Albumin & CrCl',
        parameterAr: 'تركيز الفينيتوين الإجمالي والمصحح بمعادلة Winter-Tozer مع الألبومين',
        frequency: '2 hours post-IV load; 5–7 days after maintenance initiation or dose change',
        targetRange: 'Corrected Total Phenytoin: 10–20 mcg/mL; Free Phenytoin: 1.0–2.0 mcg/mL',
        actionIfAbnormal: 'Concentration-dependent neurotoxicity milestones: >20 mcg/mL = far-lateral nystagmus; >30 mcg/mL = ataxia & slurred speech; >40 mcg/mL = lethargy, coma & paradoxical seizures.',
        actionIfAbnormalAr: 'علامات التسمم العصبي التدريجية: > 20 رأرأة العين؛ > 30 رنح وثقل اللسان؛ > 40 سبات واختلاجات.'
      }
    ],
    administrationGuidelines: [
      {
        title: '0.9% NaCl Diluent Only & 0.22-Micron Filter Rule',
        titleAr: 'التخفيف في محلول ملحي 0.9% حصرياً واستخدام مرشح 0.22 ميكرون',
        instruction: 'Dilute IV phenytoin ONLY in 0.9% Sodium Chloride (NEVER in Dextrose D5W, which causes immediate acid-base crystallization of phenytoin free acid). Administer through an inline 0.22-micron filter at ≤ 50 mg/min (≤ 25 mg/min in elderly/cardiac patients).',
        instructionAr: 'يخفف الفينيتوين الوريدي في محلول ملحي 0.9% فقط (ويمنع تخفيفه في الدكستروز D5W لأنه يترسب فوراً)، ويعطى عبر فلتر 0.22 ميكرون بسرعة لا تتجاوز 50 ملغ/دقيقة.'
      }
    ],
    linkedTopicIds: [],
    linkedCalculatorIds: ['phenytoin_tdm', 'crcl', 'childpugh', 'peds_dosing'],
    primaryCitations: [
      {
        bookId: 'hospital-compendium',
        bookTitle: 'Hospital Dosing, Electrolytes & Critical Care Protocols',
        chapterId: 'notebooklm-icu-stewardship-hub',
        chapterTitle: 'Section D: Hospital-Wide 1:1 Bioequivalent IV-to-PO Conversion & Tube Feeding Rules',
        sectionId: 'hc-d-s3',
        pageRange: 'Compendium Sec. D (pp. 93–124)',
        evidenceGrade: 'Hospital P&T Stewardship Policy',
        verbatimExcerpt: 'Hold continuous enteral tube feeds for 1 to 2 hours BEFORE and 1 to 2 hours AFTER administering enteral Phenytoin or Fluoroquinolones!'
      },
      {
        bookId: 'stockleys-drug-interactions',
        bookTitle: "Stockley's Drug Interactions (13th Ed.)",
        chapterId: 'stockleys-sec1-anticoagulants-antiplatelets',
        chapterTitle: 'Section 1: Anticoagulants & Enzyme Inducers',
        sectionId: 'stk-1-2',
        pageRange: 'pp. 210–388',
        evidenceGrade: 'Stockley Severity: CONTRAINDICATED',
        verbatimExcerpt: 'Strong Inducers (Phenytoin, Carbamazepine, Phenobarbital, Rifampicin, St John’s Wort) reduce DOAC plasma concentrations by 50–66% and are contraindicated with all DOACs.'
      }
    ]
  }
];
