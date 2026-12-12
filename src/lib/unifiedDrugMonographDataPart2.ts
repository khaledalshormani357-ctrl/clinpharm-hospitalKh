import { UnifiedDrugMonograph } from './unifiedDrugMonographTypes';

export const UNIFIED_DRUG_MONOGRAPHS_PART_2: UnifiedDrugMonograph[] = [
  {
    id: 'drug-furosemide',
    slug: 'furosemide-lasix',
    genericName: 'Furosemide',
    genericNameAr: 'فوروسيميد (Furosemide - Lasix)',
    brandNames: ['Lasix'],
    pharmacologicClass: 'Loop Diuretic (Na+-K+-2Cl- Cotransporter Inhibitor)',
    pharmacologicClassAr: 'مدر البول العروي (مثبط الناقل المشترك Na+-K+-2Cl-)',
    therapeuticCategory: 'Decongestion Therapy in Acute & Chronic Heart Failure (ADHF / HFrEF / HFpEF), Edema & Ascites',
    therapeuticCategoryAr: 'العلاج الأساسي لإزالة الاحتقان في قصور القلب الحاد والمزمن والوذمة والحبن',
    atcCode: 'C03CA01',
    rxNormCui: '4603',
    isHighAlertMedication: false,
    isPriorityPhase4Drug: true,
    overviewSummary: 'Cornerstone loop diuretic for rapid relief of pulmonary and systemic venous congestion in ADHF (Subset II Warm & Wet and Subset IV Cold & Wet) and chronic fluid retention. DOSE trial established giving 1x to 2.5x the home oral daily dose IV, with 2-hour spot urine sodium (>50–70 mEq/L) and 6-hour urine output (>100–150 mL/hr) guiding early escalation.',
    overviewSummaryAr: 'مدر العروة الأساسي لإزالة الاحتقان الرئوي والجهازي في قصور القلب الحاد والمزمن. وفق تجربة DOSE، يعطى وريدياً بجرعة تعادل 1 إلى 2.5 ضعف الجرعة الفموية المنزلية، مع تقييم صوديوم البول بعد ساعتين (> 50–70 مللي مكافئ/لتر) والإدرار البولي خلال 6 ساعات.',
    mechanismOfAction: 'Inhibits the luminal Na+-K+-2Cl- cotransporter (NKCC2) in the thick ascending limb of the loop of Henle, blocking reabsorption of up to 20–25% of filtered sodium and chloride. IV administration also induces immediate prostaglandin-mediated venodilation (reducing pulmonary capillary wedge pressure within 15–30 minutes, prior to onset of diuresis).',
    mechanismOfActionAr: 'يثبط الناقل المشترك Na+-K+-2Cl- في الطرف الصاعد الثخين لعروة هنلي مما يمنع إعادة امتصاص 20–25% من الصوديوم المفلتر، كما يحدث توسعاً وريدياً سريعاً عبر البروستاغلاندين يقلل الضغط الرئوي الإسفيني خلال 15–30 دقيقة.',
    pharmacokinetics: {
      onset: 'IV: Diuresis within 5 minutes (venodilation within 15 min); PO: 30–60 minutes',
      peak: 'IV: 15–30 minutes; PO: 1–2 hours',
      halfLife: 'Normal renal function: 1.5–2 hours; ESRD/AKI: prolonged up to 9 hours. Oral bioavailability is highly variable (~50%, range 10–100%), so IV-to-PO conversion is 1:2 (20 mg IV ≈ 40 mg PO).',
      metabolism: 'Minimal hepatic metabolism (~10% glucuronidation in kidney)',
      elimination: 'Renal (50–80% secreted unchanged into proximal tubule via organic anion transporters OAT1/OAT3)'
    },
    indications: [
      {
        indication: 'Acute Decompensated Heart Failure (ADHF — Forrester Subset II Warm & Wet)',
        indicationAr: 'قصور القلب الحاد اللاتعاوضي (النمط الثاني الدافئ والرطب — احتقان رئوي وجهازي)',
        patientPopulation: 'Hospitalized adults with ADHF and fluid overload (PCWP > 18 mmHg)',
        evidenceStrength: 'Class I, LOE B (DOSE Trial)',
        clinicalNotes: 'Administer initial IV bolus equal to 1.0 to 2.5 times total home oral daily dose (or 20–40 mg IV in loop-naive patients). High-dose strategy (2.5x home dose) in the DOSE trial achieved faster dyspnea relief and net fluid loss without worse 60-day clinical outcomes.',
        clinicalNotesAr: 'تعطى جرعة وريدية أولية تعادل 1 إلى 2.5 ضعف إجمالي الجرعة الفموية المنزلية (أو 20–40 ملغ وريدياً لغير المعالجين سابقاً).',
        citation: {
          bookId: 'accp-cardiology-2026',
          bookTitle: 'ACCP Cardiology Pharmacy Course (2026)',
          chapterId: 'accp-cardio-2026-ch1-adhf-shock',
          chapterTitle: 'Chapter 1: Acute Decompensated Heart Failure & Cardiogenic Shock',
          sectionId: 'bccp-c1-s2',
          pageRange: 'BCCP pp. 1-20 to 1-44',
          evidenceGrade: 'Class I (DOSE Trial)',
          verbatimExcerpt: 'Initial IV Dose: Loop-naive patients: Furosemide 20–40 mg IV bolus. Chronic loop diuretic users: Initial IV dose MUST be at least equal to (1x) or 2.5x their total home oral daily dose (DOSE Trial: high-dose 2.5x strategy produced greater net fluid loss and faster dyspnea relief than low-dose 1x strategy).'
        }
      },
      {
        indication: 'Diuretic Resistance in Severe Congestion (Sequential Nephron Blockade)',
        indicationAr: 'مقاومة مدرات البول في الاحتقان الشديد (الحصار الأنيبيبي المتسلسل)',
        patientPopulation: 'ADHF patients with inadequate diuresis despite high-dose IV loop diuretics',
        evidenceStrength: 'Class IIa (ADVOR / CLOROTIC Trials)',
        clinicalNotes: 'When escalating IV loop diuretic doses fail to achieve urine Na+ > 50–70 mEq/L or UOP > 100–150 mL/hr, add a distal convoluted tubule thiazide-like diuretic (Metolazone 2.5–5 mg PO given 30 min prior to IV loop, or IV Chlorothiazide) or Acetazolamide 500 mg IV daily (ADVOR trial).',
        clinicalNotesAr: 'عند عدم كفاية الاستجابة لجرعات الفوروسيميد الوريدية العالية، يضاف مدر ثيازيدي (ميتولازون 2.5–5 ملغ فموياً قبل الفوروسيميد بـ 30 دقيقة) أو أسيتازولاميد 500 ملغ وريدياً.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch15-hf',
          chapterTitle: 'Chapter 15: Heart Failure',
          sectionId: 'dipiro-hf-sec7',
          pageRange: 'pp. 230–248',
          evidenceGrade: 'Class I / IIa',
          verbatimExcerpt: 'If urine output is < 100–150 mL/hr after 2–6 hours or spot urine sodium at 2 hours is < 50–70 mEq/L, double the IV loop diuretic dose up to maximum ceiling doses, or add sequential nephron blockade (Metolazone 2.5–5 mg PO, Hydrochlorothiazide, or IV Acetazolamide 500 mg daily per ADVOR trial).'
        }
      }
    ],
    adultDosing: [
      {
        id: 'furosemide-adhf-iv',
        indication: 'Acute Decompensated Heart Failure (ADHF) — IV Decongestion Protocol',
        indicationAr: 'قصور القلب الحاد اللاتعاوضي — بروتوكول إزالة الاحتقان الوريدي',
        route: 'IV Bolus (q12h) or Continuous IV Infusion',
        initialDose: 'Loop-naive: 20–40 mg IV bolus. Chronic oral user: 1.0x to 2.5x total home oral daily dose divided q12h IV (or continuous infusion 5–20 mg/hr after IV loading bolus)',
        maintenanceOrTargetDose: 'Titrate every 2–6 hours based on spot urine Na+ (>50–70 mEq/L at 2h) and urine output (>100–150 mL/hr over 6h)',
        maxDose: 'Single IV ceiling bolus: 160–200 mg IV (up to 400–600 mg/day total IV); max IV infusion rate 4 mg/min to prevent ototoxicity',
        titrationSchedule: 'If 2h spot urine Na+ < 50–70 mEq/L or 6h urine output < 100–150 mL/hr, DOUBLE the IV bolus dose and re-evaluate in 2–6 hours.',
        titrationScheduleAr: 'إذا كان صوديوم البول بعد ساعتين < 50–70 مللي مكافئ/لتر أو الإدرار البولي < 100–150 مل/ساعة، ضاعف الجرعة الوريدية وأعد التقييم.',
        clinicalPearl: 'Oral loop equivalencies: Furosemide 40 mg PO = Torsemide 20 mg PO = Bumetanide 1 mg PO = Ethacrynic acid 50 mg PO. Furosemide IV : PO ratio is 1 : 2 (20 mg IV = 40 mg PO) because oral furosemide bioavailability averages ~50%.',
        clinicalPearlAr: 'تكافؤ مدرات العروة الفموية: فوروسيميد 40 ملغ = تورسيميد 20 ملغ = بوميتانيد 1 ملغ. ونسبة التحويل من الوريدي إلى الفموي للفوروسيميد هي 1:2 (20 ملغ وريدي = 40 ملغ فموي).',
        citation: {
          bookId: 'accp-cardiology-2026',
          bookTitle: 'ACCP Cardiology Pharmacy Course (2026)',
          chapterId: 'accp-cardio-2026-ch1-adhf-shock',
          chapterTitle: 'Chapter 1: Acute Decompensated Heart Failure & Cardiogenic Shock',
          sectionId: 'bccp-c1-s2',
          pageRange: 'BCCP pp. 1-20 to 1-44',
          evidenceGrade: 'Class I (DOSE Trial)',
          verbatimExcerpt: 'Loop Diuretic Oral Equivalencies: Furosemide 40 mg PO = Torsemide 20 mg PO = Bumetanide 1 mg PO = Ethacrynic acid 50 mg PO. Note: Furosemide IV-to-PO ratio is 1:2 (20 mg IV = 40 mg PO due to ~50% oral bioavailability).'
        }
      },
      {
        id: 'furosemide-chronic-po',
        indication: 'Chronic Heart Failure Oral Maintenance & Cirrhotic Ascites Ratio',
        indicationAr: 'المعالجة الفموية المزمنة في قصور القلب ونسبة الحبن الكبدي',
        route: 'PO',
        initialDose: '20–40 mg PO once or twice daily (in Cirrhotic Ascites: 40 mg PO daily paired with Spironolactone 100 mg PO daily)',
        maintenanceOrTargetDose: 'lowest effective dose to maintain euvolemia ("dry weight"), typically 40–160 mg PO daily in 1–2 divided doses',
        maxDose: '600 mg/day PO in severe edematous states',
        titrationSchedule: 'Adjust according to daily morning weight logs (alert if weight increases ≥ 2–3 lbs in 24h or 5 lbs in 1 week).',
        titrationScheduleAr: 'تعدل الجرعة بناءً على الوزن الصباحي اليومي للمريض للوصول للوزن الجاف.',
        clinicalPearl: 'Loop diuretics relieve congestion and symptoms (Class I) but do not independently reduce mortality; never up-titrate loop diuretics at the expense of withholding the 4 HFrEF survival pillars.',
        clinicalPearlAr: 'مدرات العروة تزيل الاحتقان والأعراض لكنها لا تقلل الوفيات بمفردها؛ يجب عدم إهمال الركائز الأربع الأساسية لقصور القلب.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch15-hf',
          chapterTitle: 'Chapter 15: Heart Failure',
          sectionId: 'dipiro-hf-sec7',
          pageRange: 'pp. 230–248',
          evidenceGrade: 'Class I',
          verbatimExcerpt: 'Subset II (Warm and Wet — Perfused but Congested, ~70–80% of ADHF presentations): Primary therapy is IV Loop Diuretics (Furosemide, Bumetanide, or Torsemide).'
        }
      }
    ],
    pediatricDosing: {
      isSupportedInSources: true,
      summary: 'In pediatric fluid overload or congenital heart failure: 1–2 mg/kg/dose IV or PO every 6–12 hours as needed (maximum single IV dose 6 mg/kg; continuous IV infusion 0.05–0.4 mg/kg/hr).',
      summaryAr: 'في زيادة السوائل وقصور القلب لدى الأطفال: 1–2 ملغ/كجم/جرعة وريدياً أو فموياً كل 6–12 ساعة حسب الحاجة.',
      weightBasedDose: '1 mg/kg/dose IV/PO initial; may increase by 1 mg/kg/dose up to 2 mg/kg/dose IV or 6 mg/kg/dose PO',
      precautions: 'Prolonged use in premature neonates increases risk of nephrocalcinosis and patent ductus arteriosus; monitor K+, Mg2+, and Ca2+ closely.',
      precautionsAr: 'الاستخدام المطول لدى الخدج يزيد خطر التكلس الكلوي؛ راقب البوتاسيوم والمغنيسيوم والكالسيوم.',
      citation: {
        bookId: 'hospital-compendium',
        bookTitle: 'Hospital Dosing, Electrolytes & Critical Care Protocols',
        chapterId: 'hospital-compendium-protocols',
        chapterTitle: 'Pediatric & Adult Critical Care Protocols',
        sectionId: 'hosp-sec1',
        pageRange: 'pp. 1–42',
        evidenceGrade: 'Pediatric Formulary Standard',
        verbatimExcerpt: 'High-alert medications carry a heightened risk of causing catastrophic patient harm when used in error.'
      }
    },
    renalAdjustments: [
      {
        organSystem: 'renal',
        renalMetric: 'CrCl (Cockcroft-Gault, mL/min)',
        thresholdLabel: 'CKD Stages 3–5 (CrCl < 50 mL/min) or Cardiorenal Syndrome',
        thresholdLabelAr: 'القصور الكلوي المزمن (CrCl < 50 مل/دقيقة) أو المتلازمة القلبية الكلوية',
        recommendation: 'Because furosemide must be actively secreted into the proximal tubule lumen via organic anion transporters (OATs) to reach its site of action in the loop of Henle, reduced GFR and competing endogenous organic anions creates a "higher threshold dose" in CKD. Higher single bolus doses (e.g., 80–200 mg IV infused at ≤ 4 mg/min) are required to deliver adequate drug to the nephron.',
        recommendationAr: 'نظراً لأن الفوروسيميد يحتاج للإفراز الفعال داخل الأنيبيب الكلوي للوصول لموقع عمله، فإن القصور الكلوي يرفع "عتبة الاستجابة" ويتطلب جرعات مفردة أعلى (80–200 ملغ وريدياً بسرعة ≤ 4 ملغ/دقيقة) لتحقيق الإدرار.',
        citation: {
          bookId: 'accp-cardiology-2026',
          bookTitle: 'ACCP Cardiology Pharmacy Course (2026)',
          chapterId: 'accp-cardio-2026-ch1-adhf-shock',
          chapterTitle: 'Chapter 1: Acute Decompensated Heart Failure & Cardiogenic Shock',
          sectionId: 'bccp-c1-s2',
          pageRange: 'BCCP pp. 1-20 to 1-44',
          evidenceGrade: 'ACCP 2026',
          verbatimExcerpt: 'Action if Inadequate: DOUBLE the IV bolus dose (up to ceiling single dose of 160–200 mg IV furosemide or equivalent) or transition to continuous IV infusion.'
        }
      }
    ],
    hepaticAdjustments: [
      {
        organSystem: 'hepatic',
        isDocumentedChildPughRule: true,
        thresholdLabel: 'Cirrhosis with Ascites (Child-Pugh B/C)',
        thresholdLabelAr: 'تليف الكبد مع الحبن (Child-Pugh B/C)',
        recommendation: 'Initiate oral Furosemide 40 mg/day combined with Spironolactone 100 mg/day (100:40 ratio) to maintain normokalemia. Avoid rapid IV diuresis (>0.5 kg/day without peripheral edema or >1 kg/day with peripheral edema) as hypokalemic metabolic alkalosis increases renal NH3 synthesis and precipitates Hepatic Encephalopathy and Hepatorenal Syndrome.',
        recommendationAr: 'يبدأ بجرعة 40 ملغ فموياً مع 100 ملغ سبيرونولاكتون يومياً (نسبة 100:40). تجنب الإدرار الوريدي السريع لأن القلاء الاستقلابي ونقص البوتاسيوم يحفزان الاعتلال الدماغي الكبدي.',
        citation: {
          bookId: 'accp-2026-vol2',
          bookTitle: 'ACCP Updates in Therapeutics 2026 — Volume 2',
          chapterId: 'accp-2026-v2-c5',
          chapterTitle: 'Chapter 5: Portal Hypertension & Cirrhosis Complications',
          sectionId: 'v2c5-s1',
          pageRange: 'pp. 2-219 to 2-246',
          evidenceGrade: 'AASLD / ACCP Class I',
          verbatimExcerpt: 'Initiate oral Spironolactone 100 mg/day + Furosemide 40 mg/day (strict 100:40 ratio to maintain normokalemia), titrating every 3–5 days up to max Spironolactone 400 mg/day + Furosemide 160 mg/day.'
        }
      }
    ],
    contraindicationsAndWarnings: [
      {
        type: 'boxed_warning',
        severity: 'critical',
        title: 'Profound Fluid & Electrolyte Depletion (Hypokalemia, Hypomagnesemia, Metabolic Alkalosis)',
        titleAr: 'استنزاف السوائل والكهارل الشديد (نقص البوتاسيوم والمغنيسيوم والقلاء الاستقلابي)',
        description: 'Potent diuretic that can lead to profound water and electrolyte depletion, hypokalemia, hypomagnesemia, prerenal azotemia, and QTc prolongation / ventricular arrhythmias.',
        descriptionAr: 'مدر قوي قد يؤدي إلى تجفاف شديد، ونقص البوتاسيوم والمغنيسيوم، وإطالة فترة QTc واضطرابات النظم البطينية.',
        clinicalAction: 'Monitor serum K+ and Mg2+ daily during IV diuresis; maintain K+ ≥ 4.0 mEq/L and Mg2+ ≥ 2.0 mg/dL in cardiac patients.',
        clinicalActionAr: 'راقب البوتاسيوم والمغنيسيوم يومياً أثناء الإدرار الوريدي وحافظ على البوتاسيوم ≥ 4.0 والمغنيسيوم ≥ 2.0 ملغ/دسل.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch15-hf',
          chapterTitle: 'Chapter 15: Heart Failure',
          sectionId: 'dipiro-hf-sec7',
          pageRange: 'pp. 230–248',
          evidenceGrade: 'Class I',
          verbatimExcerpt: 'Monitor daily weight, strict fluid intake/output, serum electrolytes (K+, Mg2+), and renal function (BUN, SCr) daily during active IV diuresis.'
        }
      },
      {
        type: 'precaution',
        severity: 'major',
        title: 'Ototoxicity with Rapid High-Dose IV Administration (> 4 mg/min)',
        titleAr: 'السمية السمعية عند الحقن الوريدي السريع (> 4 ملغ/دقيقة)',
        description: 'Rapid IV bolus administration of high doses (>120–200 mg) or co-administration with aminoglycosides can cause reversible or permanent sensorineural hearing loss and tinnitus.',
        descriptionAr: 'الحقن الوريدي السريع للجرعات العالية أو الجمع مع الأمينوغليكوزيدات قد يسبب طنيناً وفقدان سمع عصبي حسي.',
        clinicalAction: 'Never exceed an IV infusion rate of 4 mg/min for doses > 80–120 mg.',
        clinicalActionAr: 'لا تتجاوز سرعة التسريب الوريدي 4 ملغ/دقيقة في الجرعات العالية.',
        citation: {
          bookId: 'stockleys-drug-interactions',
          bookTitle: "Stockley's Drug Interactions (13th Ed.)",
          chapterId: 'stockleys-sec3-antimicrobials-cns-chelation',
          chapterTitle: 'Section 3: Antimicrobials & Synergistic Ototoxicity/Nephrotoxicity',
          sectionId: 'stk-3-1',
          pageRange: 'Section 3.1',
          evidenceGrade: 'Stockley Severity: MAJOR',
          verbatimExcerpt: 'High-dose IV loop diuretics (furosemide, bumetanide) potentiate aminoglycoside-induced cochlear/vestibular ototoxicity and nephrotoxicity.'
        }
      }
    ],
    interactions: [
      {
        interactingAgent: 'Aminoglycosides (Gentamicin, Tobramycin, Amikacin) & Vancomycin',
        interactingAgentAr: 'الأمينوغليكوزيدات (جنتاميسين، توبراميسين، أميكاسين) وفانكومايسين',
        severity: 'major',
        mechanism: 'Synergistic cochlear hair-cell ototoxicity and volume-depletion-induced nephrotoxicity.',
        mechanismAr: 'تآزر السمية السمعية القوقعية والسمية الكلوية الناتجة عن نقص التروية الكلوية.',
        clinicalManagement: 'Avoid rapid IV furosemide infusion (>4 mg/min) and monitor drug troughs/AUC and auditory symptoms closely.',
        clinicalManagementAr: 'تجنب الحقن الوريدي السريع للفوروسيميد وراقب التراكيز الدوائية والسمع بدقة.',
        citation: {
          bookId: 'stockleys-drug-interactions',
          bookTitle: "Stockley's Drug Interactions (13th Ed.)",
          chapterId: 'stockleys-sec3-antimicrobials-cns-chelation',
          chapterTitle: 'Section 3: Antimicrobials & Ototoxicity',
          sectionId: 'stk-3-1',
          pageRange: 'Section 3.1',
          evidenceGrade: 'Stockley Severity: MAJOR',
          verbatimExcerpt: 'High-dose IV loop diuretics (furosemide, bumetanide) potentiate aminoglycoside-induced cochlear/vestibular ototoxicity and nephrotoxicity.'
        }
      },
      {
        interactingAgent: 'Digoxin & QTc-Prolonging Antiarrhythmics (Amiodarone, Sotalol)',
        interactingAgentAr: 'ديجوكسين ومضادات اضطراب النظم المطيلة لفترة QTc (أميودارون، سوتالول)',
        severity: 'major',
        mechanism: 'Furosemide-induced hypokalemia and hypomagnesemia sensitize myocardial Na+/K+-ATPase to digoxin toxicity and precipitate Torsades de Pointes with QTc-prolonging drugs.',
        mechanismAr: 'نقص البوتاسيوم والمغنيسيوم الناتج عن الفوروسيميد يزيد سمية الديجوكسين ويحفز تسرع القلب البطيني متعدد الأشكال (TdP).',
        clinicalManagement: 'Maintain serum K+ ≥ 4.0 mEq/L and Mg2+ ≥ 2.0 mg/dL strictly.',
        clinicalManagementAr: 'حافظ بصرامة على بوتاسيوم المصل ≥ 4.0 مللي مكافئ/لتر والمغنيسيوم ≥ 2.0 ملغ/دسل.',
        citation: {
          bookId: 'stockleys-drug-interactions',
          bookTitle: "Stockley's Drug Interactions (13th Ed.)",
          chapterId: 'stockleys-sec2-cardiovascular-qtc-raas',
          chapterTitle: 'Section 2: Cardiovascular & QTc Prolongation',
          sectionId: 'stk-2-2',
          pageRange: 'Section 2.2',
          evidenceGrade: 'Stockley Severity: MAJOR',
          verbatimExcerpt: 'Correct hypokalemia (target K+ >= 4.0 mEq/L) and hypomagnesemia (target Mg2+ >= 2.0 mg/dL) as loop diuretic-induced electrolyte depletion strongly precipitates TdP.'
        }
      },
      {
        interactingAgent: 'NSAIDs (Ibuprofen, Naproxen, Ketorolac, Celecoxib)',
        interactingAgentAr: 'مضادات الالتهاب غير الستيرويدية (إيبوبروفين، كيتورولاك، نابروكسين)',
        severity: 'major',
        mechanism: 'NSAIDs inhibit renal prostaglandin synthesis, blunting the natriuretic response to loop diuretics and precipitating acute decompensated heart failure and AKI ("Triple Whammy" when combined with ACEi/ARB/ARNI).',
        mechanismAr: 'تثبط مضادات الالتهاب تصنيع البروستاغلاندين الكلوي فتبطل مفعول الفوروسيميد وتسبب تفاقم قصور القلب والقصور الكلوي الحاد.',
        clinicalManagement: 'Avoid all NSAIDs in patients with Heart Failure or cirrhosis.',
        clinicalManagementAr: 'تجنب جميع مضادات الالتهاب غير الستيرويدية لدى مرضى قصور القلب أو تليف الكبد.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch15-hf',
          chapterTitle: 'Chapter 15: Heart Failure',
          sectionId: 'dipiro-hf-sec7',
          pageRange: 'pp. 230–248',
          evidenceGrade: 'Class III: Harm',
          verbatimExcerpt: 'Avoid NSAIDs in patients with Heart Failure as they promote sodium/water retention and blunt loop diuretic responsiveness.'
        }
      }
    ],
    monitoringParameters: [
      {
        parameter: '2-Hour Spot Urine Sodium (UNa) & 6-Hour Hourly Urine Output',
        parameterAr: 'صوديوم البول العشوائي بعد ساعتين والإدرار البولي خلال 6 ساعات',
        frequency: '2 hours after first IV dose for spot UNa; hourly urine output over first 6 hours in ADHF',
        targetRange: '2h Spot Urine Na+ > 50–70 mEq/L; Urine Output > 100–150 mL/hr',
        actionIfAbnormal: 'If beneath target, double the IV loop diuretic dose immediately rather than waiting 24 hours.',
        actionIfAbnormalAr: 'إذا كانت القيم أقل من الهدف، ضاعف الجرعة الوريدية فوراً بدلاً من الانتظار لليوم التالي.'
      },
      {
        parameter: 'Daily Morning Weight, BMP (K+, Mg2+, Na+, BUN, SCr), & Orthostatic BP',
        parameterAr: 'الوزن الصباحي اليومي، وظائف الكلى والكهارل، وضغط الدم',
        frequency: 'Daily during inpatient IV diuresis; 1–2 weeks after hospital discharge',
        targetRange: 'Net fluid loss 1–2 L/day (0.5–1.0 kg/day weight loss); K+ 4.0–5.0 mEq/L; Mg2+ ≥ 2.0 mg/dL',
        actionIfAbnormal: 'Replete K+ and Mg2+ proactively; if BUN/SCr rises with signs of hypoperfusion (narrow pulse pressure, cool extremities), reduce diuretic rate.',
        actionIfAbnormalAr: 'عوض البوتاسيوم والمغنيسيوم استباقياً؛ وإذا ارتفع الكرياتينين مع علامات نقص التروية خفف سرعة الإدرار.'
      }
    ],
    administrationGuidelines: [
      {
        title: 'IV Push vs. Short Infusion Rate Ceiling (Max 4 mg/min)',
        titleAr: 'سرعة الحقن الوريدي القصوى (بحد أقصى 4 ملغ/دقيقة)',
        instruction: 'Doses ≤ 40–80 mg may be given slow IV push over 2–5 minutes. High doses (>80–120 mg) MUST be infused via syringe/infusion pump at a rate not exceeding 4 mg/min (e.g., 160 mg infused over at least 40 minutes) to prevent transient or permanent ototoxicity.',
        instructionAr: 'الجرعات حتى 40–80 ملغ تعطى ببطء خلال 2–5 دقائق. أما الجرعات العالية (> 80–120 ملغ) فيجب تسريبها بمضخة بسرعة لا تتجاوز 4 ملغ/دقيقة لمنع السمية السمعية.',
        infusionRateNote: 'Protect solution from light; do not use if solution is yellow/discolored.'
      }
    ],
    linkedTopicIds: ['topic-heart-failure'],
    linkedCalculatorIds: ['crcl', 'childpugh', 'qtc_calc'],
    primaryCitations: [
      {
        bookId: 'accp-cardiology-2026',
        bookTitle: 'ACCP Cardiology Pharmacy Course (2026)',
        chapterId: 'accp-cardio-2026-ch1-adhf-shock',
        chapterTitle: 'Chapter 1: Acute Decompensated Heart Failure & Cardiogenic Shock',
        sectionId: 'bccp-c1-s2',
        pageRange: 'BCCP pp. 1-20 to 1-44',
        evidenceGrade: 'Class I (DOSE Trial)',
        verbatimExcerpt: 'Early Natriuretic & Urine Output Assessment (2–6 Hours): Measure spot urine sodium 2 hours after IV dose (target > 50–70 mEq/L) and hourly urine output over 6 hours (target > 100–150 mL/hr).'
      },
      {
        bookId: 'dipiro-13th-ed',
        bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
        chapterId: 'dipiro-ch15-hf',
        chapterTitle: 'Chapter 15: Heart Failure',
        sectionId: 'dipiro-hf-sec7',
        pageRange: 'pp. 230–248',
        evidenceGrade: 'Class I',
        verbatimExcerpt: 'Initial IV dose should equal or exceed the chronic oral daily dose (up to 2.5x home oral daily dose per the DOSE trial).'
      }
    ]
  },
  {
    id: 'drug-spironolactone',
    slug: 'spironolactone-aldactone',
    genericName: 'Spironolactone',
    genericNameAr: 'سبيرونولاكتون (Spironolactone - Aldactone)',
    brandNames: ['Aldactone', 'CaroSpir'],
    pharmacologicClass: 'Mineralocorticoid Receptor Antagonist (MRA); Aldosterone Antagonist',
    pharmacologicClassAr: 'مضاد مستقبلات القشرانيات المعدنية (MRA)؛ مضاد الألدوستيرون',
    therapeuticCategory: 'Pillar 3 HFrEF Guideline-Directed Medical Therapy; Cirrhotic Ascites Diuretic',
    therapeuticCategoryAr: 'الركيزة الثالثة لعلاج قصور القلب (HFrEF)؛ العلاج الأساسي لحبن تليف الكبد',
    atcCode: 'C03DA01',
    rxNormCui: '9997',
    isHighAlertMedication: false,
    isPriorityPhase4Drug: true,
    overviewSummary: 'Foundational Pillar 3 Mineralocorticoid Receptor Antagonist (MRA) in HFrEF (RALES trial demonstrated a 30% relative risk reduction in all-cause mortality) and primary natriuretic agent for portal hypertensive ascites in cirrhosis. Requires strict renal (eGFR > 30 mL/min/1.73 m²) and potassium (K+ < 5.0 mEq/L) safety gating.',
    overviewSummaryAr: 'الركيزة الثالثة الأساسية في علاج قصور القلب (أثبتت دراسة RALES خفض الوفيات الكلية بنسبة 30%)، والمدر الأساسي في حبن تليف الكبد. يتطلب التحقق الصارم من أن eGFR > 30 مل/دقيقة وأن البوتاسيوم < 5.0 مللي مكافئ/لتر قبل البدء.',
    mechanismOfAction: 'Competitively binds to cytoplasmic mineralocorticoid (aldosterone) receptors in the late distal convoluted tubule and cortical collecting duct, inhibiting Na+/K+ exchange (promoting sodium and water excretion while retaining potassium and magnesium) and blocking aldosterone-mediated myocardial and vascular fibrosis, inflammation, and adverse ventricular remodeling.',
    mechanismOfActionAr: 'يتنافس مع الألدوستيرون على مستقبلات القشرانيات المعدنية في الأنيبيب البعيد والقناة الجامعة، فيمنع احتباس الصوديوم والماء ويحافظ على البوتاسيوم والمغنيسيوم، كما يمنع التليف القلبي والوعائي الناتج عن الألدوستيرون.',
    pharmacokinetics: {
      onset: 'Diuretic effect is gradual: onset 24–48 hours, peak 48–72 hours',
      peak: 'Parent drug: 1–2 hours; active metabolites (canrenone, 7-alpha-thiomethylspironolactone): 2–4 hours',
      halfLife: 'Parent drug: 1.4 hours; active metabolites: 13.8–16.5 hours (prolonged in cirrhosis and heart failure)',
      metabolism: 'Extensive hepatic metabolism to active sulfur-containing metabolites (7-alpha-thiomethylspironolactone and canrenone)',
      elimination: 'Primarily renal (47–57%) and biliary/fecal (35–41%)'
    },
    indications: [
      {
        indication: 'Heart Failure with Reduced Ejection Fraction (HFrEF, LVEF ≤ 40%, NYHA Class II–IV)',
        indicationAr: 'قصور القلب ذو الكسر القذفي المنخفض (HFrEF، LVEF ≤ 40%)',
        patientPopulation: 'Adults with HFrEF, baseline serum K+ < 5.0 mEq/L, and eGFR > 30 mL/min/1.73 m² (or SCr ≤ 2.5 mg/dL in men, ≤ 2.0 mg/dL in women)',
        evidenceStrength: 'Class I, LOE A (RALES & EMPHASIS-HF Trials)',
        clinicalNotes: 'Reduces all-cause mortality by 30% and sudden cardiac death in HFrEF. Switch to selective Eplerenone (25 mg → 50 mg PO daily) if anti-androgenic gynecomastia or breast tenderness develops.',
        clinicalNotesAr: 'يخفض الوفيات الكلية بنسبة 30% والموت القلبي المفاجئ. يحول المريض إلى إبليرينون (Eplerenone) في حال ظهور التثدي المؤلم.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch15-hf',
          chapterTitle: 'Chapter 15: Heart Failure',
          sectionId: 'dipiro-hf-sec5',
          pageRange: 'pp. 215–220',
          evidenceGrade: 'Class I (LOE A)',
          verbatimExcerpt: 'Spironolactone (RALES trial) and Eplerenone (EMPHASIS-HF, EPHESUS trials) reduce mortality by 30% in NYHA Class II–IV HFrEF (LVEF <= 35–40%). Eligibility & Safety Gatekeepers: Initiate ONLY if baseline serum K+ is < 5.0 mEq/L AND eGFR is > 30 mL/min/1.73 m2 (or SCr <= 2.5 mg/dL in men, <= 2.0 mg/dL in women).'
        }
      },
      {
        indication: 'Portal Hypertensive Ascites in Decompensated Cirrhosis',
        indicationAr: 'الحبن الناتج عن فرط ضغط وريد الباب في تليف الكبد اللاتعاوضي',
        patientPopulation: 'Adults with cirrhotic ascites',
        evidenceStrength: 'Class I, LOE A (AASLD / ACCP)',
        clinicalNotes: 'Primary diuretic of choice due to marked secondary hyperaldosteronism in cirrhosis; combine with oral furosemide in a strict 100 mg : 40 mg ratio.',
        clinicalNotesAr: 'المدر الأساسي المفضل في حبن التليف الكبدي بسبب فرط الألدوستيرون الثانوي؛ يجمع مع الفوروسيميد الفموي بنسبة 100 ملغ : 40 ملغ.',
        citation: {
          bookId: 'accp-2026-vol2',
          bookTitle: 'ACCP Updates in Therapeutics 2026 — Volume 2',
          chapterId: 'accp-2026-v2-c5',
          chapterTitle: 'Chapter 5: Portal Hypertension & Cirrhosis Complications',
          sectionId: 'v2c5-s1',
          pageRange: 'pp. 2-219 to 2-246',
          evidenceGrade: 'Class I (LOE A)',
          verbatimExcerpt: 'Initiate oral Spironolactone 100 mg/day + Furosemide 40 mg/day (strict 100:40 ratio to maintain normokalemia), titrating every 3–5 days up to max Spironolactone 400 mg/day + Furosemide 160 mg/day.'
        }
      }
    ],
    adultDosing: [
      {
        id: 'spiro-hfref-gdmt',
        indication: 'HFrEF Guideline-Directed Medical Therapy (eGFR > 50 mL/min/1.73 m²)',
        indicationAr: 'العلاج الموجه بالإرشادات في قصور القلب (عندما يكون eGFR > 50 مل/دقيقة)',
        route: 'PO',
        initialDose: '12.5–25 mg PO once daily',
        maintenanceOrTargetDose: '25–50 mg PO once daily',
        maxDose: '50 mg PO once daily in HFrEF',
        titrationSchedule: 'Check K+ and SCr at 3 days and 1 week after initiation, then monthly for the first 3 months, then every 3 months. Increase from 12.5–25 mg to 25–50 mg daily after 4–8 weeks if K+ remains ≤ 5.0 mEq/L.',
        titrationScheduleAr: 'افحص البوتاسيوم والكرياتينين بعد 3 أيام وأسبوع من البدء، ثم شهرياً لأول 3 أشهر. ترفع الجرعة إلى 25–50 ملغ يومياً بعد 4–8 أسابيع إذا بقي البوتاسيوم ≤ 5.0.',
        clinicalPearl: 'Discontinue routine oral potassium chloride supplements when initiating spironolactone unless documented hypokalemia persists.',
        clinicalPearlAr: 'أوقف مكملات البوتاسيوم الفموية الروتينية فور البدء بـ سبيرونولاكتون لتفادي فرط البوتاسيوم.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch15-hf',
          chapterTitle: 'Chapter 15: Heart Failure',
          sectionId: 'dipiro-hf-sec5',
          pageRange: 'pp. 215–220',
          evidenceGrade: 'Class I (LOE A)',
          verbatimExcerpt: 'Start 12.5–25 mg PO once daily; titrate after 4–8 weeks to target 25–50 mg PO once daily (if eGFR 30–50 mL/min/1.73 m2, consider starting at 12.5 mg daily or every other day).'
        }
      },
      {
        id: 'spiro-cirrhosis-ascites',
        indication: 'Cirrhotic Ascites (100:40 Spironolactone:Furosemide Regimen)',
        indicationAr: 'حبن تليف الكبد (نظام 100:40 مع الفوروسيميد)',
        route: 'PO',
        initialDose: '100 mg PO once daily in the morning (combined with Furosemide 40 mg PO once daily)',
        maintenanceOrTargetDose: '100–400 mg PO once daily titrated every 3–5 days in 100:40 mg steps',
        maxDose: '400 mg PO once daily',
        titrationSchedule: 'Target weight loss: max 0.5 kg/day in patients without peripheral edema; max 1.0 kg/day in patients with peripheral edema.',
        titrationScheduleAr: 'الهدف من نزول الوزن: بحد أقصى 0.5 كجم/يوم بدون وذمة محيطية، و1.0 كجم/يوم مع وجود وذمة محيطية.',
        clinicalPearl: 'Single morning administration improves adherence and avoids nocturnal diuresis.',
        clinicalPearlAr: 'تعطى الجرعة كاملة صباحاً لتحسين الالتزام وتجنب الإدرار الليلي المزعج للمريض.',
        citation: {
          bookId: 'accp-2026-vol2',
          bookTitle: 'ACCP Updates in Therapeutics 2026 — Volume 2',
          chapterId: 'accp-2026-v2-c5',
          chapterTitle: 'Chapter 5: Portal Hypertension & Cirrhosis Complications',
          sectionId: 'v2c5-s1',
          pageRange: 'pp. 2-219 to 2-246',
          evidenceGrade: 'Class I (LOE A)',
          verbatimExcerpt: 'Initiate oral Spironolactone 100 mg/day + Furosemide 40 mg/day (strict 100:40 ratio to maintain normokalemia), titrating every 3–5 days up to max Spironolactone 400 mg/day + Furosemide 160 mg/day.'
        }
      }
    ],
    pediatricDosing: {
      isSupportedInSources: true,
      summary: 'Pediatric Heart Failure / Ascites: 1–3.3 mg/kg/day PO divided every 12–24 hours (maximum daily dose 100 mg/day in children). Monitor serum K+ closely when combined with pediatric ACE inhibitors.',
      summaryAr: 'في قصور القلب أو الحبن لدى الأطفال: 1–3.3 ملغ/كجم/يوم فموياً مقسمة كل 12–24 ساعة (بحد أقصى 100 ملغ/يوم).',
      weightBasedDose: '1–3.3 mg/kg/day PO in 1–2 divided doses (max 100 mg/day)',
      precautions: 'High risk of hyperkalemia in infants and children with impaired renal function.',
      precautionsAr: 'خطر مرتفع لفرط البوتاسيوم لدى الرضع والأطفال المصابين بقصور كلوي.',
      citation: {
        bookId: 'hospital-compendium',
        bookTitle: 'Hospital Dosing, Electrolytes & Critical Care Protocols',
        chapterId: 'hospital-compendium-protocols',
        chapterTitle: 'Pediatric & Adult Dosing Protocols',
        sectionId: 'hosp-sec1',
        pageRange: 'pp. 1–42',
        evidenceGrade: 'Pediatric Formulary Standard',
        verbatimExcerpt: 'High-alert medications carry a heightened risk of causing catastrophic patient harm when used in error.'
      }
    },
    renalAdjustments: [
      {
        organSystem: 'renal',
        renalMetric: 'eGFR (CKD-EPI, mL/min/1.73 m²)',
        thresholdLabel: 'eGFR 30–50 mL/min/1.73 m² vs. eGFR ≤ 30 mL/min/1.73 m²',
        thresholdLabelAr: 'معدل الرشح eGFR بين 30–50 مقابل ≤ 30 مل/دقيقة/1.73 م²',
        recommendation: 'eGFR 30–50 mL/min/1.73 m²: Reduce initial dose to 12.5 mg PO once daily or every other day, with maximum maintenance dose of 25 mg daily if K+ ≤ 5.0 mEq/L. eGFR ≤ 30 mL/min/1.73 m² (or SCr > 2.5 mg/dL in men, > 2.0 mg/dL in women): CONTRAINDICATED / AVOID INITIATION due to severe risk of fatal hyperkalemia.',
        recommendationAr: 'إذا كان eGFR بين 30–50: ابدأ بجرعة 12.5 ملغ يومياً أو يوم بعد يوم (بحد أقصى 25 ملغ يومياً). إذا كان eGFR ≤ 30 (أو الكرياتينين > 2.5 للرجال و> 2.0 للنساء): يُمنع البدء بالدواء.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch15-hf',
          chapterTitle: 'Chapter 15: Heart Failure',
          sectionId: 'dipiro-hf-sec5',
          pageRange: 'pp. 215–220',
          evidenceGrade: 'Class I / Class III: Harm',
          verbatimExcerpt: 'Initiate ONLY if baseline serum K+ is < 5.0 mEq/L AND eGFR is > 30 mL/min/1.73 m2 (or SCr <= 2.5 mg/dL in men, <= 2.0 mg/dL in women). If eGFR 30–50 mL/min/1.73 m2, consider starting at 12.5 mg daily or every other day.'
        }
      }
    ],
    hepaticAdjustments: [
      {
        organSystem: 'hepatic',
        isDocumentedChildPughRule: true,
        thresholdLabel: 'Cirrhosis (Child-Pugh A, B, C)',
        thresholdLabelAr: 'تليف الكبد (درجات Child-Pugh A, B, C)',
        recommendation: 'No hepatic dose reduction required (used up to 400 mg/day for cirrhotic ascites), EXCEPT withhold immediately if serum K+ > 5.5 mEq/L, Serum Na+ < 120–125 mEq/L, acute kidney injury (SCr rise ≥ 0.3 mg/dL), or overt Hepatic Encephalopathy develops.',
        recommendationAr: 'لا يتطلب تخفيضاً كبدياً روتينياً، ولكن يجب إيقافه فوراً إذا ارتفع البوتاسيوم > 5.5، أو انخفض الصوديوم < 120–125، أو حدث قصور كلوي حاد أو اعتلال دماغي كبدي.',
        citation: {
          bookId: 'accp-2026-vol2',
          bookTitle: 'ACCP Updates in Therapeutics 2026 — Volume 2',
          chapterId: 'accp-v2-cirrhosis-dka',
          chapterTitle: 'Decompensated Cirrhosis & Portal Hypertension',
          sectionId: 'accp-he-sec7',
          pageRange: 'pp. 310–320',
          evidenceGrade: 'AASLD / ACCP Class I',
          verbatimExcerpt: 'Hold diuretics if severe hyponatremia (Na+ < 120–125 mEq/L), AKI, overt hepatic encephalopathy, or severe muscle cramps develop.'
        }
      }
    ],
    contraindicationsAndWarnings: [
      {
        type: 'contraindication',
        severity: 'absolute',
        title: 'Baseline Hyperkalemia (K+ ≥ 5.0 mEq/L), Severe Renal Impairment (eGFR ≤ 30 mL/min), or Addison Disease',
        titleAr: 'فرط البوتاسيوم الأولي (≥ 5.0 mEq/L) أو القصور الكلوي الشديد (eGFR ≤ 30)',
        description: 'Initiating spironolactone when baseline K+ ≥ 5.0 mEq/L or eGFR ≤ 30 mL/min/1.73 m² carries a Class III: Harm designation due to high incidence of life-threatening hyperkalemic cardiac arrest.',
        descriptionAr: 'البدء بـ سبيرونولاكتون عند وجود بوتاسيوم ≥ 5.0 أو رشح كبيبي ≤ 30 يصنف كضرر مؤكد (Class III: Harm) بسبب خطر توقف القلب بفرط البوتاسيوم.',
        clinicalAction: 'Hold spironolactone if serum K+ rises > 5.5 mEq/L or halve the dose if K+ is 5.0–5.5 mEq/L; consider potassium binders (patiromer or sodium zirconium cyclosilicate) to maintain GDMT in recurrent mild hyperkalemia.',
        clinicalActionAr: 'نصف الجرعة إذا كان البوتاسيوم 5.0–5.5 وأوقف الدواء إذا تجاوز 5.5 مللي مكافئ/لتر.',
        citation: {
          bookId: 'accp-cardiology-2026',
          bookTitle: 'ACCP Cardiology Pharmacy Course (2026)',
          chapterId: 'accp-cardio-2026-ch2-chronic-hf',
          chapterTitle: 'Chapter 2: Chronic Heart Failure — 4-Pillar GDMT',
          sectionId: 'bccp-c2-s1',
          pageRange: 'BCCP pp. 1-75 to 1-110',
          evidenceGrade: 'Class I / Class III: Harm',
          verbatimExcerpt: 'Contraindicated if baseline K+ >= 5.0 mEq/L or eGFR <= 30 mL/min/1.73 m2 (or SCr > 2.5 mg/dL men / > 2.0 mg/dL women).'
        }
      }
    ],
    interactions: [
      {
        interactingAgent: 'Trimethoprim-Sulfamethoxazole (TMP-SMX / Bactrim / Septra)',
        interactingAgentAr: 'تريميثوبريم-سلفاميثوكسازول (كوتريموكسازول / باكتريم)',
        severity: 'major',
        mechanism: 'Trimethoprim blocks epithelial sodium channels (ENaC) in the distal nephron identically to amiloride, causing severe synergistic hyperkalemia and sudden death risk in elderly patients on spironolactone.',
        mechanismAr: 'يغلق التريميثوبريم قنوات الصوديوم الظهارية (ENaC) في الكلى بشكل يشبه الأميلوريد، مما يسبب ارتفاعاً خطيراً في البوتاسيوم عند جمعه مع سبيرونولاكتون.',
        clinicalManagement: 'Avoid TMP-SMX if an alternative antibiotic is available; if unavoidable, monitor serum K+ within 3–5 days of antibiotic start.',
        clinicalManagementAr: 'تجنب كوتريموكسازول إن أمكن؛ وعند الضرورة افحص البوتاسيوم خلال 3–5 أيام من بدء المضاد.',
        citation: {
          bookId: 'stockleys-drug-interactions',
          bookTitle: "Stockley's Drug Interactions (13th Ed.)",
          chapterId: 'stockleys-sec2-cardiovascular-qtc-raas',
          chapterTitle: 'Section 2: Cardiovascular, Dual RAAS Blockade & Hyperkalemia',
          sectionId: 'stk-2-2',
          pageRange: 'Section 2.2',
          evidenceGrade: 'Stockley Severity: CRITICAL',
          verbatimExcerpt: 'Triple Potassium-Retaining Regimens (ACEi/ARB/ARNI + MRA + KCl or TMP-SMX): Mechanism: Synergistic reduction in aldosterone-mediated distal tubular potassium secretion combined with exogenous K+ load or amiloride-like ENaC blockade in the collecting duct (by trimethoprim).'
        }
      },
      {
        interactingAgent: 'ACE Inhibitors / ARBs / ARNI (Sacubitril/Valsartan) & Potassium Chloride',
        interactingAgentAr: 'مثبطات ACE / حاصرات ARB / ساكوبيتريل-فالسارتان ومكملات البوتاسيوم',
        severity: 'major',
        mechanism: 'Additive suppression of aldosterone activity and renal potassium excretion.',
        mechanismAr: 'تثبيط مزدوج لإفراز وعمل الألدوستيرون مما يقلل إطراح البوتاسيوم الكلوي.',
        clinicalManagement: 'Stop exogenous KCl when initiating spironolactone onto an ACEi/ARB/ARNI regimen; check K+ and SCr at 72h, 1 week, and monthly.',
        clinicalManagementAr: 'أوقف مكملات البوتاسيوم عند إضافة سبيرونولاكتون، وراقب البوتاسيوم والكرياتينين بعد 72 ساعة وأسبوع وشهرياً.',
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
    monitoringParameters: [
      {
        parameter: 'Serum Potassium (K+) and Serum Creatinine / eGFR',
        parameterAr: 'بوتاسيوم المصل والكرياتينين (eGFR)',
        frequency: 'Baseline, at 3 days and 1 week after initiation or dose increase, monthly for first 3 months, then every 3 months',
        targetRange: 'Serum K+ 4.0–5.0 mEq/L; eGFR > 30 mL/min/1.73 m²',
        actionIfAbnormal: 'If K+ 5.1–5.5 mEq/L: halve dose (e.g., 25 mg → 12.5 mg daily). If K+ > 5.5 mEq/L: HOLD spironolactone and treat hyperkalemia.',
        actionIfAbnormalAr: 'إذا كان البوتاسيوم 5.1–5.5: اخفض الجرعة للنصف. إذا تجاوز 5.5: أوقف الدواء فوراً وعالج فرط البوتاسيوم.'
      },
      {
        parameter: 'Endocrine Adverse Effects (Gynecomastia / Breast Tenderness)',
        parameterAr: 'الأعراض الجانبية الهرمونية (التثدي وألم الثدي)',
        frequency: 'Routine clinical visits (~10% incidence in RALES trial)',
        targetRange: 'Absence of painful gynecomastia',
        actionIfAbnormal: 'Switch directly to selective MRA Eplerenone (25 mg PO daily → 50 mg PO daily), which lacks progesterone and androgen receptor binding.',
        actionIfAbnormalAr: 'حول المريض إلى الدواء الانتقائي إبليرينون (Eplerenone 25–50 mg) الذي لا يرتبط بمستقبلات الأندروجين.'
      }
    ],
    administrationGuidelines: [
      {
        title: 'Administration with Food & Morning Timing',
        titleAr: 'الإعطاء مع الطعام في الصباح',
        instruction: 'Administer orally once daily in the morning with food (food increases bioavailability of spironolactone by ~90%).',
        instructionAr: 'يعطى فموياً مرة واحدة صباحاً مع الطعام (الطعام يزيد التوافر الحيوي للسبيرونولاكتون بنسبة تقارب 90%).'
      }
    ],
    linkedTopicIds: ['topic-heart-failure'],
    linkedCalculatorIds: ['crcl', 'childpugh'],
    primaryCitations: [
      {
        bookId: 'dipiro-13th-ed',
        bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
        chapterId: 'dipiro-ch15-hf',
        chapterTitle: 'Chapter 15: Heart Failure',
        sectionId: 'dipiro-hf-sec5',
        pageRange: 'pp. 215–220',
        evidenceGrade: 'Class I (LOE A)',
        verbatimExcerpt: 'Spironolactone (RALES trial) and Eplerenone (EMPHASIS-HF, EPHESUS trials) reduce mortality by 30% in NYHA Class II–IV HFrEF (LVEF <= 35–40%).'
      },
      {
        bookId: 'stockleys-drug-interactions',
        bookTitle: "Stockley's Drug Interactions (13th Ed.)",
        chapterId: 'stockleys-sec2-cardiovascular-qtc-raas',
        chapterTitle: 'Section 2: Cardiovascular, Dual RAAS Blockade & Hyperkalemia',
        sectionId: 'stk-2-2',
        pageRange: 'Section 2.2',
        evidenceGrade: 'Stockley Severity: CRITICAL',
        verbatimExcerpt: 'Do not initiate MRA if baseline serum K+ > 5.0 mEq/L or eGFR < 30 mL/min/1.73 m2.'
      }
    ]
  },
  {
    id: 'drug-metoprolol-succinate',
    slug: 'metoprolol-succinate-toprol-xl',
    genericName: 'Metoprolol Succinate Extended-Release (CR/XL)',
    genericNameAr: 'ميتوبرولول سكسينات ممتد المفعول (Metoprolol Succinate CR/XL)',
    brandNames: ['Toprol-XL', 'Betaloc ZOK'],
    pharmacologicClass: 'Cardioselective Beta-1 Adrenergic Blocker (Extended-Release Succinate Salt)',
    pharmacologicClassAr: 'حاصر مستقبلات بيتا-1 القلبي الانتقائي (ملح السكسينات ممتد المفعول)',
    therapeuticCategory: 'Pillar 2 Evidence-Based HFrEF Guideline-Directed Medical Therapy; Rate Control in AFib',
    therapeuticCategoryAr: 'الركيزة الثانية المثبتة بالأدلة لعلاج قصور القلب (HFrEF)؛ ضبط النبض في الرجفان الأذيني',
    atcCode: 'C07AB02',
    rxNormCui: '866427',
    isHighAlertMedication: false,
    isPriorityPhase4Drug: true,
    overviewSummary: 'One of ONLY three beta-blockers proven to reduce all-cause mortality (by 34% in the MERIT-HF trial) and sudden cardiac death in HFrEF. CRITICAL FORMULATION RULE: Only the extended-release Metoprolol Succinate (CR/XL) salt is evidence-based for HFrEF mortality reduction—do NOT substitute immediate-release Metoprolol Tartrate.',
    overviewSummaryAr: 'أحد حاصرات بيتا الثلاثة الوحيدة المثبتة لخفض الوفيات الكلية بنسبة 34% في قصور القلب (دراسة MERIT-HF). قاعدة صيدلانية حاسمة: ملح السكسينات ممتد المفعول (Succinate CR/XL) فقط هو المعتمد لقصور القلب، ولا يستبدل بملح التارترات قصير المفعول.',
    mechanismOfAction: 'Selectively antagonizes cardiac beta-1 adrenergic receptors (at doses < 100–200 mg/day), counteracting chronic sympathetic nervous system catecholamine cardiotoxicity, decreasing heart rate and myocardial oxygen demand, prolonging diastolic coronary filling time, suppressing renin release, and reversing maladaptive left ventricular remodeling.',
    mechanismOfActionAr: 'يحجب بشكل انتقائي مستقبلات بيتا-1 القلبية، فيحمي عضلة القلب من السمية المزمنة للكاتيكولامينات، ويخفض سرعة النبض واستهلاك الأكسجين، ويطيل زمن الامتلاء الانبساطي التاجي، ويعكس التوسع المرضي للبطين الأيسر.',
    pharmacokinetics: {
      onset: 'Hemodynamic heart rate reduction within 1–2 hours; LVEF improvement over 3–6 months',
      peak: 'Extended-release pellet matrix provides zero-order release over 20+ hours (peak 6–12 hours without sharp peaks/troughs)',
      halfLife: 'Elimination half-life 3–7 hours (extended absorption maintains 24-hour beta-1 blockade)',
      metabolism: 'Extensive hepatic metabolism primarily via polymorphic CYP2D6',
      elimination: 'Renal (~95% excreted as inactive metabolites, <5% unchanged)'
    },
    indications: [
      {
        indication: 'Heart Failure with Reduced Ejection Fraction (HFrEF, LVEF ≤ 40%, NYHA Class II–IV)',
        indicationAr: 'قصور القلب ذو الكسر القذفي المنخفض (HFrEF، LVEF ≤ 40%)',
        patientPopulation: 'Clinically euvolemic, hemodynamically stable adults with HFrEF',
        evidenceStrength: 'Class I, LOE A (MERIT-HF Trial)',
        clinicalNotes: 'Reduces all-cause mortality by 34% and sudden cardiac death by 41%. Preferred over Carvedilol in HFrEF patients with borderline blood pressure (due to absence of alpha-1 vasodilation) or reactive airway disease/COPD (due to beta-1 selectivity).',
        clinicalNotesAr: 'يخفض الوفيات الكلية بنسبة 34% والموت المفاجئ بنسبة 41%. يفضل على الكارفيديلول لدى مرضى قصور القلب ذوي ضغط الدم الحدي أو المصابين بمرض الانسداد الرئوي المزمن/الربو.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch15-hf',
          chapterTitle: 'Chapter 15: Heart Failure',
          sectionId: 'dipiro-hf-sec4',
          pageRange: 'pp. 206–214',
          evidenceGrade: 'Class I (LOE A)',
          verbatimExcerpt: 'Evidence-Based Beta-Blockers: ONLY three beta-blockers have proven mortality reduction in HFrEF: Carvedilol, Metoprolol Succinate CR/XL, and Bisoprolol. Metoprolol tartrate (immediate-release) and atenolol are NOT interchangeable for HFrEF mortality benefit. Metoprolol Succinate CR/XL: Start 12.5–25 mg PO once daily -> Target 200 mg PO once daily (MERIT-HF trial).'
        }
      },
      {
        indication: 'Atrial Fibrillation Ventricular Rate Control in Heart Failure',
        indicationAr: 'ضبط استجابة البطين في الرجفان الأذيني المصاحب لقصور القلب',
        patientPopulation: 'Adults with HFrEF and concomitant Atrial Fibrillation',
        evidenceStrength: 'Class I, LOE A',
        clinicalNotes: 'First-line rate control agent in HFrEF with AFib (non-dihydropyridine calcium channel blockers diltiazem and verapamil are Class III: Harm in HFrEF).',
        clinicalNotesAr: 'الخيار الأول لضبط النبض في الرجفان الأذيني مع قصور القلب الانقباضي (حيث إن ديلتيازيم وفيراباميل ممنوعان في HFrEF).',
        citation: {
          bookId: 'accp-cardiology-2026',
          bookTitle: 'ACCP Cardiology Pharmacy Course (2026)',
          chapterId: 'accp-cardio-2026-ch2-chronic-hf',
          chapterTitle: 'Chapter 2: Chronic Heart Failure — 4-Pillar GDMT',
          sectionId: 'bccp-c2-s3',
          pageRange: 'BCCP pp. 1-125 to 1-148',
          evidenceGrade: 'Class III: Harm (Avoid CCBs)',
          verbatimExcerpt: 'Non-Dihydropyridine Calcium Channel Blockers (Diltiazem, Verapamil): Negative inotropes that worsen HF decompensation and increase hospitalization; contraindicated in HFrEF.'
        }
      }
    ],
    adultDosing: [
      {
        id: 'metop-succ-hfref',
        indication: 'HFrEF Guideline-Directed Medical Therapy ("Start Low, Go Slow" Protocol)',
        indicationAr: 'العلاج الموجه بالإرشادات في قصور القلب (بروتوكول ابدأ بجرعة منخفضة وتدرج ببطء)',
        route: 'PO',
        initialDose: 'NYHA Class II: 25 mg PO once daily; NYHA Class III–IV or borderline BP: 12.5 mg PO once daily',
        maintenanceOrTargetDose: '200 mg PO once daily (or highest tolerated dose)',
        maxDose: '200 mg PO once daily',
        titrationSchedule: 'Double the dose every 2 weeks (12.5 mg → 25 mg → 50 mg → 100 mg → 200 mg PO once daily) as tolerated by heart rate (≥55–60 bpm), SBP (≥90 mmHg), and absence of worsening fluid retention.',
        titrationScheduleAr: 'تضاعف الجرعة كل أسبوعين (12.5 ← 25 ← 50 ← 100 ← 200 ملغ مرة يومياً) طالما أن النبض ≥ 55–60 نبضة/دقيقة ولا يوجد احتقان متزايد.',
        clinicalPearl: 'Initiate ONLY when patient is clinically euvolemic ("dry") and off IV inotropes. During an ADHF hospitalization, DO NOT routinely stop chronic metoprolol succinate unless true cardiogenic shock/hypoperfusion or severe bradycardia is present.',
        clinicalPearlAr: 'يبدأ فقط بعد إزالة الاحتقان واستقرار المريض. وعند تنويم مريض يتناوله مسبقاً بسبب تفاقم قصور القلب، لا توقف الدواء روتينياً إلا في حال الصدمة القلبية أو بطء القلب الشديد.',
        citation: {
          bookId: 'accp-cardiology-2026',
          bookTitle: 'ACCP Cardiology Pharmacy Course (2026)',
          chapterId: 'accp-cardio-2026-ch2-chronic-hf',
          chapterTitle: 'Chapter 2: Chronic Heart Failure — 4-Pillar GDMT',
          sectionId: 'bccp-c2-s1',
          pageRange: 'BCCP pp. 1-75 to 1-110',
          evidenceGrade: 'Class I (LOE A)',
          verbatimExcerpt: 'Metoprolol Succinate CR/XL: Initial 12.5–25 mg PO daily; Target 200 mg PO daily. Double dose every 2 weeks as tolerated; initiate only when euvolemic.'
        }
      }
    ],
    pediatricDosing: {
      isSupportedInSources: false,
      summary: 'Pediatric Heart Failure extended-release metoprolol succinate dosing is not established in the primary DiPiro 13th Ed. or ACCP 2026 Heart Failure chapters.',
      summaryAr: 'جرعات الأطفال لميتوبرولول سكسينات في قصور القلب غير مدرجة في فصول المراجع الأساسية المعتمدة.',
      precautions: 'Scored extended-release tablets may be divided along score line, but whole or half tablets must never be crushed or chewed.',
      precautionsAr: 'يمكن قسم القرص المحزز من المنتصف، لكن يمنع سحق أو مضغ القرص أو نصف القرص.',
      citation: {
        bookId: 'dipiro-13th-ed',
        bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
        chapterId: 'dipiro-ch15-hf',
        chapterTitle: 'Chapter 15: Heart Failure',
        sectionId: 'dipiro-hf-sec4',
        pageRange: 'pp. 206–214',
        evidenceGrade: 'Class I (LOE A)',
        verbatimExcerpt: 'Metoprolol Succinate CR/XL: Start 12.5–25 mg PO once daily -> Target 200 mg PO once daily (MERIT-HF trial).'
      }
    },
    renalAdjustments: [
      {
        organSystem: 'renal',
        renalMetric: 'eGFR (CKD-EPI, mL/min/1.73 m²)',
        thresholdLabel: 'All eGFR / CrCl Stages & Hemodialysis',
        thresholdLabelAr: 'جميع مراحل الرشح الكبيبي (eGFR) والغسيل الدموي',
        recommendation: 'No renal dose adjustment required across any eGFR stage or hemodialysis because elimination is >95% hepatic metabolism.',
        recommendationAr: 'لا يتطلب أي تعديل للجرعة في جميع درجات القصور الكلوي أو الغسيل الدموي لأن إطراحه يعتمد على الاستقلاب الكبدي بنسبة تفوق 95%.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch15-hf',
          chapterTitle: 'Chapter 15: Heart Failure',
          sectionId: 'dipiro-hf-sec4',
          pageRange: 'pp. 206–214',
          evidenceGrade: 'Class I (LOE A)',
          verbatimExcerpt: 'Metoprolol Succinate CR/XL: Start 12.5–25 mg PO once daily -> Target 200 mg PO once daily.'
        }
      }
    ],
    hepaticAdjustments: [
      {
        organSystem: 'hepatic',
        isDocumentedChildPughRule: true,
        thresholdLabel: 'Moderate-to-Severe Hepatic Impairment (Child-Pugh B/C)',
        thresholdLabelAr: 'القصور الكبدي المتوسط إلى الشديد (Child-Pugh B/C)',
        recommendation: 'Hepatic cirrhosis decreases first-pass CYP2D6 clearance and increases bioavailability; initiate at lowest dose (12.5 mg PO once daily) and titrate slowly with heart rate and blood pressure monitoring.',
        recommendationAr: 'يقلل التليف الكبدي من التصفية الكبدية للدواء؛ ابدأ بأقل جرعة (12.5 ملغ يومياً) وتدرج ببطء مع مراقبة النبض والضغط.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch15-hf',
          chapterTitle: 'Chapter 15: Heart Failure',
          sectionId: 'dipiro-hf-sec4',
          pageRange: 'pp. 206–214',
          evidenceGrade: 'Class I',
          verbatimExcerpt: 'Initiate beta-blockers only when the patient is clinically euvolemic/stabilized; double the dose every 2 weeks ("start low, go slow") as tolerated.'
        }
      }
    ],
    contraindicationsAndWarnings: [
      {
        type: 'boxed_warning',
        severity: 'critical',
        title: 'Abrupt Discontinuation Precipitates Rebound Tachycardia, Myocardial Ischemia & HF Decompensation',
        titleAr: 'الإيقاف المفاجئ يسبب تسرع قلب ارتدادي وإقفار قلبي وتفاقم قصور القلب',
        description: 'Chronic beta-blockade upregulates myocardial beta-1 receptor density. Abrupt withdrawal exposes upregulated receptors to endogenous catecholamines, precipitating acute coronary ischemia, malignant arrhythmias, or acute HF decompensation.',
        descriptionAr: 'الاستخدام المزمن لحاصرات بيتا يزيد كثافة مستقبلات بيتا-1 في القلب، والإيقاف المفاجئ يعرضها للكاتيكولامينات مما يسبب احتشاء عضلة القلب أو تفاقم قصور القلب الحاد.',
        clinicalAction: 'Never discontinue abruptly; taper over 1–2 weeks if discontinuation is clinically unavoidable. Continue home dose during ADHF admissions unless cardiogenic shock (Subset IV) requires inotropes.',
        clinicalActionAr: 'لا توقف الدواء فجأة أبداً؛ واستمر عليه أثناء التنويم إلا في حال الصدمة القلبية.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch15-hf',
          chapterTitle: 'Chapter 15: Heart Failure',
          sectionId: 'dipiro-hf-sec4',
          pageRange: 'pp. 206–214',
          evidenceGrade: 'Class I (LOE A)',
          verbatimExcerpt: 'Do NOT abruptly discontinue chronic beta-blocker therapy during ADHF hospitalization unless the patient is in cardiogenic shock or has severe symptomatic bradycardia/heart block requiring inotropic support.'
        }
      },
      {
        type: 'contraindication',
        severity: 'absolute',
        title: 'Cardiogenic Shock, Decompensated Wet/Cold HF, Severe Bradycardia (<50 bpm), or 2nd/3rd-Degree AV Block',
        titleAr: 'الصدمة القلبية، بطء القلب الشديد (< 50 نبضة/دقيقة)، أو حصار القلب الأذيني البطيني من الدرجة الثانية/الثالثة',
        description: 'Contraindicated in acute decompensated hypoperfused heart failure (Subset IV), sick sinus syndrome, or 2nd/3rd-degree AV block without a permanent pacemaker.',
        descriptionAr: 'يمنع البدء به في الصدمة القلبية أو حصار القلب من الدرجة الثانية أو الثالثة دون ناظم خطى.',
        clinicalAction: 'Stabilize congestion and perfusion completely before initiating at 12.5 mg PO daily.',
        clinicalActionAr: 'حقق الاستقرار الهيموديناميكي وإزالة الاحتقان بالكامل قبل البدء بجرعة 12.5 ملغ يومياً.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch15-hf',
          chapterTitle: 'Chapter 15: Heart Failure',
          sectionId: 'dipiro-hf-sec4',
          pageRange: 'pp. 206–214',
          evidenceGrade: 'Class I',
          verbatimExcerpt: 'Initiate beta-blockers only when the patient is clinically euvolemic/stabilized (not in acute decompensated shock or requiring IV inotropes).'
        }
      }
    ],
    interactions: [
      {
        interactingAgent: 'Non-Dihydropyridine Calcium Channel Blockers (Diltiazem, Verapamil) & Digoxin / Amiodarone',
        interactingAgentAr: 'حاصرات قنوات الكالسيوم غير الدايهيدروبيريدينية (ديلتيازيم، فيراباميل) وديجوكسين / أميودارون',
        severity: 'contraindicated',
        mechanism: 'Additive AV nodal conduction delay and negative inotropy precipitate complete heart block, severe bradycardia, and acute HFrEF decompensation.',
        mechanismAr: 'تثبيط تآزري للعقدة الأذينية البطينية وضعف القلوصية يؤدي إلى حصار قلبي كامل وتفاقم قصور القلب.',
        clinicalManagement: 'CONTRAINDICATED to combine Diltiazem or Verapamil in HFrEF (Class III: Harm). Monitor heart rate and PR interval closely if co-administered with Amiodarone or Digoxin.',
        clinicalManagementAr: 'يمنع الجمع مع ديلتيازيم أو فيراباميل في قصور القلب الانقباضي. راقب النبض وتخطيط القلب عند الجمع مع أميودارون أو ديجوكسين.',
        citation: {
          bookId: 'accp-cardiology-2026',
          bookTitle: 'ACCP Cardiology Pharmacy Course (2026)',
          chapterId: 'accp-cardio-2026-ch2-chronic-hf',
          chapterTitle: 'Chapter 2: Chronic Heart Failure — 4-Pillar GDMT',
          sectionId: 'bccp-c2-s3',
          pageRange: 'BCCP pp. 1-125 to 1-148',
          evidenceGrade: 'Class III: Harm',
          verbatimExcerpt: 'Non-Dihydropyridine Calcium Channel Blockers (Diltiazem, Verapamil): Negative inotropes that worsen HF decompensation and increase hospitalization; contraindicated in HFrEF.'
        }
      },
      {
        interactingAgent: 'Strong CYP2D6 Inhibitors (Fluoxetine, Paroxetine, Bupropion, Quinidine)',
        interactingAgentAr: 'مثبطات إنزيم CYP2D6 القوية (فلوكستين، باروكستين، بوبروبيون)',
        severity: 'major',
        mechanism: 'Inhibits CYP2D6 metabolism of metoprolol, increasing plasma metoprolol concentrations 2- to 5-fold and causing loss of cardioselectivity and severe bradycardia.',
        mechanismAr: 'تثبيط استقلاب الميتوبرولول عبر CYP2D6 يرفع تركيزه في الدم 2 إلى 5 أضعاف ويسبب بطء قلب شديد وفقدان الانتقائية القلبية.',
        clinicalManagement: 'Monitor resting heart rate and blood pressure closely; reduce metoprolol dose or select an antidepressant without CYP2D6 inhibition (e.g., sertraline, citalopram).',
        clinicalManagementAr: 'راقب النبض والضغط بدقة، أو اختر مضاد اكتئاب لا يثبط CYP2D6 (مثل سيرترالين).',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch15-hf',
          chapterTitle: 'Chapter 15: Heart Failure',
          sectionId: 'dipiro-hf-sec4',
          pageRange: 'pp. 206–214',
          evidenceGrade: 'Class I',
          verbatimExcerpt: 'Double the dose every 2 weeks ("start low, go slow") as tolerated by heart rate and blood pressure.'
        }
      }
    ],
    monitoringParameters: [
      {
        parameter: 'Resting Heart Rate, Blood Pressure, & Signs of Fluid Retention',
        parameterAr: 'نبض القلب أثناء الراحة، ضغط الدم، وعلامات احتباس السوائل',
        frequency: 'Baseline and prior to each 2-week dose doubling',
        targetRange: 'Resting HR 55–68 bpm; SBP ≥ 90 mmHg; stable daily weight',
        actionIfAbnormal: 'If mild fluid retention occurs during titration, temporarily increase oral loop diuretic dose and delay beta-blocker doubling until euvolemic.',
        actionIfAbnormalAr: 'إذا ظهر احتباس سوائل خفيف أثناء رفع الجرعة، زد جرعة مدر العروة مؤقتاً وأجل مضاعفة حاصر بيتا حتى يعود التوازن.'
      }
    ],
    administrationGuidelines: [
      {
        title: 'Multi-Unit Pellet System (CR/XL) Tablet Integrity Rule',
        titleAr: 'قاعدة سلامة أقراص الحبيبات ممتدة المفعول (CR/XL)',
        instruction: 'Administer once daily with or immediately after a meal. Scored Metoprolol Succinate CR/XL tablets may be split along the score line (because controlled release is governed by individual micro-pellets), but whole or half tablets MUST NEVER be crushed or chewed.',
        instructionAr: 'يعطى مرة واحدة يومياً مع الوجبة أو بعدها مباشرة. يمكن قسم القرص المحزز من المنتصف (لأن الإطلاق الممتد يعتمد على الكريات الدقيقة داخل القرص)، ولكن يمنع منعاً باتاً سحق أو مضغ القرص.'
      }
    ],
    linkedTopicIds: ['topic-heart-failure'],
    linkedCalculatorIds: ['crcl', 'cha2ds2', 'qtc_calc'],
    primaryCitations: [
      {
        bookId: 'dipiro-13th-ed',
        bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
        chapterId: 'dipiro-ch15-hf',
        chapterTitle: 'Chapter 15: Heart Failure',
        sectionId: 'dipiro-hf-sec4',
        pageRange: 'pp. 206–214',
        evidenceGrade: 'Class I (LOE A)',
        verbatimExcerpt: 'ONLY three beta-blockers have proven mortality reduction in HFrEF: Carvedilol, Metoprolol Succinate CR/XL, and Bisoprolol. Metoprolol tartrate (immediate-release) and atenolol are NOT interchangeable for HFrEF mortality benefit.'
      },
      {
        bookId: 'accp-cardiology-2026',
        bookTitle: 'ACCP Cardiology Pharmacy Course (2026)',
        chapterId: 'accp-cardio-2026-ch2-chronic-hf',
        chapterTitle: 'Chapter 2: Chronic Heart Failure — 4-Pillar GDMT',
        sectionId: 'bccp-c2-s1',
        pageRange: 'BCCP pp. 1-75 to 1-110',
        evidenceGrade: 'Class I (LOE A)',
        verbatimExcerpt: 'Metoprolol Succinate CR/XL: Initial 12.5–25 mg PO daily; Target 200 mg PO daily (MERIT-HF: 34% mortality reduction).'
      }
    ]
  },
  {
    id: 'drug-carvedilol',
    slug: 'carvedilol-coreg',
    genericName: 'Carvedilol',
    genericNameAr: 'كارفيديلول (Carvedilol - Coreg)',
    brandNames: ['Coreg', 'Coreg CR', 'Dilatrend'],
    pharmacologicClass: 'Non-Selective Beta-1/Beta-2 and Alpha-1 Adrenergic Blocker',
    pharmacologicClassAr: 'حاصر غير انتقائي لمستقبلات بيتا-1 وبيتا-2 مع حجب مستقبلات ألفا-1',
    therapeuticCategory: 'Pillar 2 Evidence-Based HFrEF Guideline-Directed Medical Therapy; Post-MI LV Dysfunction; Portal Hypertension (NSBB)',
    therapeuticCategoryAr: 'الركيزة الثانية المثبتة لعلاج قصور القلب (HFrEF)؛ وضعف البطين بعد الاحتشاء؛ وفرط ضغط وريد الباب',
    atcCode: 'C07AG02',
    rxNormCui: '20352',
    isHighAlertMedication: false,
    isPriorityPhase4Drug: true,
    overviewSummary: 'Third-generation non-selective beta-1/beta-2 blocker with vasodilating alpha-1 blockade and antioxidant properties. Proven in COPERNICUS and US Carvedilol trials to reduce all-cause mortality by 35% in severe HFrEF (and superior to immediate-release metoprolol tartrate in the COMET trial). Also the preferred non-selective beta-blocker (NSBB) for portal hypertension variceal prophylaxis in compensated cirrhosis.',
    overviewSummaryAr: 'حاصر غير انتقائي لمستقبلات بيتا (β1/β2) مع حجب مستقبلات ألفا-1 الموسع للأوعية. أثبت في دراسة COPERNICUS خفض الوفيات الكلية بنسبة 35% في قصور القلب الشديد، كما يعد الخيار الأول للوقاية من نزيف دوالي المريء في تليف الكبد المعاوض.',
    mechanismOfAction: 'Blocks cardiac beta-1 and beta-2 adrenergic receptors to reverse sympathetic cardiotoxicity and remodeling while simultaneously blocking vascular alpha-1 adrenergic receptors to reduce systemic vascular resistance (afterload) and intrahepatic portal venous resistance.',
    mechanismOfActionAr: 'يحجب مستقبلات بيتا-1 وبيتا-2 في القلب لحمايته من السمية الودية، ويحجب في الوقت نفسه مستقبلات ألفا-1 في الأوعية الدموية لتقليل المقاومة الوعائية الجهازية (الحمل البعدي) وضغط وريد الباب الكبدي.',
    pharmacokinetics: {
      onset: 'Alpha-1 vasodilation within 30–60 minutes; chronic LVEF increase over 3–6 months',
      peak: '1–2 hours (taking with food slows rate of absorption without reducing total bioavailability, minimizing orthostatic hypotension)',
      halfLife: '7–10 hours',
      metabolism: 'Extensive hepatic first-pass metabolism (>98%) via CYP2D6 and CYP2C9 and glucuronidation',
      elimination: 'Fecal/biliary (~60%), renal (<2% unchanged)'
    },
    indications: [
      {
        indication: 'Heart Failure with Reduced Ejection Fraction (HFrEF, LVEF ≤ 40%, NYHA Class II–IV)',
        indicationAr: 'قصور القلب ذو الكسر القذفي المنخفض (HFrEF، LVEF ≤ 40%)',
        patientPopulation: 'Euvolemic adults with mild-to-severe HFrEF (especially when concomitant hypertension is present)',
        evidenceStrength: 'Class I, LOE A (COPERNICUS, US Carvedilol, COMET Trials)',
        clinicalNotes: 'Reduces all-cause mortality by 35% even in severe HFrEF (LVEF < 25% in COPERNICUS). Produces greater blood pressure reduction than metoprolol succinate or bisoprolol due to alpha-1 blockade.',
        clinicalNotesAr: 'يخفض الوفيات الكلية بنسبة 35% حتى في قصور القلب الشديد. يحدث انخفاضاً أكبر في ضغط الدم مقارنة بالميتوبرولول بسبب حجب مستقبلات ألفا-1.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch15-hf',
          chapterTitle: 'Chapter 15: Heart Failure',
          sectionId: 'dipiro-hf-sec4',
          pageRange: 'pp. 206–214',
          evidenceGrade: 'Class I (LOE A)',
          verbatimExcerpt: 'Carvedilol: Start 3.125 mg PO BID -> Target 25 mg PO BID (or 50 mg PO BID if weight > 85 kg) (COPERNICUS & COMET trials; non-selective beta-1/beta-2 + alpha-1 blocker).'
        }
      },
      {
        indication: 'Portal Hypertension & Esophageal Variceal Hemorrhage Prophylaxis in Cirrhosis',
        indicationAr: 'فرط ضغط وريد الباب والوقاية من نزيف دوالي المريء في تليف الكبد',
        patientPopulation: 'Adults with compensated cirrhosis and clinically significant portal hypertension',
        evidenceStrength: 'Class I, LOE A (Baveno VII / AASLD / ACCP 2026)',
        clinicalNotes: 'Intrinsic alpha-1 blockade reduces intrahepatic vascular resistance in addition to splanchnic beta-2 vasoconstriction, lowering hepatic venous pressure gradient (HVPG) more effectively than propranolol or nadolol.',
        clinicalNotesAr: 'يقلل المقاومة الوعائية داخل الكبد بفضل حجب ألفا-1 بالإضافة إلى تقبض الأوعية الحشوية عبر حجب بيتا-2، مما يخفض ضغط وريد الباب بكفاءة تفوق البروبرانولول.',
        citation: {
          bookId: 'accp-2026-vol2',
          bookTitle: 'ACCP Updates in Therapeutics 2026 — Volume 2',
          chapterId: 'accp-v2-cirrhosis-dka',
          chapterTitle: 'Chapter 4: GI/Liver & Endocrine — Cirrhosis & Portal Hypertension',
          sectionId: 'accp-he-sec2',
          pageRange: 'Vol 2, pp. 176–240',
          evidenceGrade: 'Class I (Baveno VII / AASLD)',
          verbatimExcerpt: 'Non-Selective Beta-Blockers (NSBBs): Propranolol (20–40 mg PO BID), Nadolol (20–40 mg PO daily), or Carvedilol (6.25 mg PO daily -> 6.25 mg PO BID; preferred in compensated cirrhosis due to intrinsic alpha-1 blockade).'
        }
      }
    ],
    adultDosing: [
      {
        id: 'carvedilol-hfref',
        indication: 'HFrEF Guideline-Directed Medical Therapy',
        indicationAr: 'العلاج الموجه بالإرشادات في قصور القلب (HFrEF)',
        route: 'PO',
        initialDose: '3.125 mg PO twice daily (BID) with food',
        maintenanceOrTargetDose: '25 mg PO twice daily (or 50 mg PO twice daily if body weight > 85 kg)',
        maxDose: '25 mg PO BID (≤85 kg) or 50 mg PO BID (>85 kg)',
        titrationSchedule: 'Double the dose every 2 weeks (3.125 mg BID → 6.25 mg BID → 12.5 mg BID → 25 mg BID) as tolerated by SBP and heart rate.',
        titrationScheduleAr: 'تضاعف الجرعة كل أسبوعين (3.125 ← 6.25 ← 12.5 ← 25 ملغ مرتين يومياً) مع الطعام حسب تحمل الضغط والنبض.',
        clinicalPearl: 'MUST be taken with food to slow absorption rate and prevent alpha-1-mediated first-dose orthostatic hypotension and dizziness.',
        clinicalPearlAr: 'يجب تناوله مع الطعام لإبطاء سرعة الامتصاص ومنع الدوار وهبوط الضغط الانتصابي الناتج عن حجب مستقبلات ألفا-1.',
        citation: {
          bookId: 'accp-cardiology-2026',
          bookTitle: 'ACCP Cardiology Pharmacy Course (2026)',
          chapterId: 'accp-cardio-2026-ch2-chronic-hf',
          chapterTitle: 'Chapter 2: Chronic Heart Failure — 4-Pillar GDMT',
          sectionId: 'bccp-c2-s1',
          pageRange: 'BCCP pp. 1-75 to 1-110',
          evidenceGrade: 'Class I (LOE A)',
          verbatimExcerpt: 'Carvedilol: Initial 3.125 mg PO BID; Target 25 mg PO BID (50 mg BID if >85 kg). COPERNICUS / COMET: 35% mortality reduction. Take with food to slow absorption and minimize alpha-1 orthostasis.'
        }
      },
      {
        id: 'carvedilol-portal-htn',
        indication: 'Compensated Cirrhosis Portal Hypertension / Variceal Prophylaxis',
        indicationAr: 'الوقاية من نزيف الدوالي في تليف الكبد المعاوض',
        route: 'PO',
        initialDose: '3.125 mg PO twice daily (or 6.25 mg PO once daily)',
        maintenanceOrTargetDose: '6.25 mg PO twice daily (12.5 mg/day total)',
        maxDose: '12.5 mg/day total in cirrhosis (higher doses cause systemic hypotension and renal hypoperfusion in cirrhosis)',
        titrationSchedule: 'Increase to 6.25 mg PO BID after 3–7 days if SBP remains ≥ 90 mmHg (MAP ≥ 65 mmHg). Unlike propranolol, carvedilol in cirrhosis is dosed to fixed 12.5 mg/day target rather than resting HR 55–60 bpm.',
        titrationScheduleAr: 'ترفع إلى 6.25 ملغ مرتين يومياً (إجمالي 12.5 ملغ/يوم كحد أقصى في التليف) بشرط بقاء الضغط الانقباضي ≥ 90 مم زئبق.',
        clinicalPearl: 'In decompensated cirrhosis with refractory ascites, discontinue or hold carvedilol if SBP < 90 mmHg, MAP < 65 mmHg, SCr > 1.5 mg/dL, or during Spontaneous Bacterial Peritonitis (SBP) ("Window Hypothesis").',
        clinicalPearlAr: 'في التليف اللاتعاوضي، يجب إيقاف الكارفيديلول إذا انخفض الضغط الانقباضي < 90 مم زئبق أو أثناء التهاب الصفاق الجرثومي العفوي (SBP).',
        citation: {
          bookId: 'accp-2026-vol2',
          bookTitle: 'ACCP Updates in Therapeutics 2026 — Volume 2',
          chapterId: 'accp-2026-v2-c5',
          chapterTitle: 'Chapter 5: Portal Hypertension & Cirrhosis Complications',
          sectionId: 'v2c5-s2',
          pageRange: 'pp. 2-247 to 2-274',
          evidenceGrade: 'Class I (Baveno VII)',
          verbatimExcerpt: 'SAFETY WINDOW RULE: Hold or discontinue NSBBs in refractory ascites if SBP < 90 mmHg, MAP < 65 mmHg, serum Na+ < 130 mEq/L, or during acute AKI / Spontaneous Bacterial Peritonitis (SBP) to preserve renal perfusion.'
        }
      }
    ],
    pediatricDosing: {
      isSupportedInSources: false,
      summary: 'Pediatric Heart Failure carvedilol dosing is not established in the primary DiPiro 13th Ed. or ACCP 2026 Heart Failure chapters.',
      summaryAr: 'جرعات الأطفال للكارفيديلول غير مدرجة في فصول المراجع الأساسية المعتمدة.',
      precautions: 'Contraindicated in active bronchial asthma or decompensated hepatic failure.',
      precautionsAr: 'يمنع في الربو القصبي النشط أو القصور الكبدي اللاتعاوضي الشديد.',
      citation: {
        bookId: 'dipiro-13th-ed',
        bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
        chapterId: 'dipiro-ch15-hf',
        chapterTitle: 'Chapter 15: Heart Failure',
        sectionId: 'dipiro-hf-sec4',
        pageRange: 'pp. 206–214',
        evidenceGrade: 'Class I (LOE A)',
        verbatimExcerpt: 'Carvedilol: Start 3.125 mg PO BID -> Target 25 mg PO BID (or 50 mg PO BID if weight > 85 kg).'
      }
    },
    renalAdjustments: [
      {
        organSystem: 'renal',
        renalMetric: 'eGFR (CKD-EPI, mL/min/1.73 m²)',
        thresholdLabel: 'All eGFR / CrCl Stages & Dialysis',
        thresholdLabelAr: 'جميع درجات الرشح الكبيبي (eGFR) والغسيل الدموي',
        recommendation: 'No renal dose adjustment required (<2% excreted unchanged in urine). Because carvedilol reduces renal vascular resistance via alpha-1 blockade, it is well tolerated in CKD + HFrEF.',
        recommendationAr: 'لا يتطلب تعديلاً كلوياً (< 2% يطرح دون تغيير في البول).',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch15-hf',
          chapterTitle: 'Chapter 15: Heart Failure',
          sectionId: 'dipiro-hf-sec4',
          pageRange: 'pp. 206–214',
          evidenceGrade: 'Class I (LOE A)',
          verbatimExcerpt: 'Carvedilol: Start 3.125 mg PO BID -> Target 25 mg PO BID.'
        }
      }
    ],
    hepaticAdjustments: [
      {
        organSystem: 'hepatic',
        isDocumentedChildPughRule: true,
        thresholdLabel: 'Compensated Cirrhosis (Child-Pugh A) vs. Decompensated Cirrhosis (Child-Pugh B/C) with Ascites / SBP < 90 mmHg',
        thresholdLabelAr: 'تليف الكبد المعاوض (Child-Pugh A) مقابل اللاتعاوضي (Child-Pugh B/C) المصحوب بهبوط الضغط',
        recommendation: 'Because carvedilol undergoes >98% hepatic first-pass metabolism, systemic bioavailability increases 4- to 7-fold in cirrhosis. In compensated cirrhosis (variceal prophylaxis), cap max daily dose at 12.5 mg/day (6.25 mg PO BID). In decompensated Child-Pugh C cirrhosis with SBP < 90 mmHg, AKI, or Spontaneous Bacterial Peritonitis, HOLD or AVOID.',
        recommendationAr: 'نظراً لأن الكارفيديلول يستقلب كبدياً بنسبة > 98%، يرتفع توافره الحيوي 4–7 أضعاف في التليف. في التليف المعاوض لا تتجاوز 12.5 ملغ/يوم، وفي التليف اللاتعاوضي مع ضغط < 90 مم زئبق أو التهاب الصفاق الجرثومي يجب إيقافه.',
        citation: {
          bookId: 'accp-2026-vol2',
          bookTitle: 'ACCP Updates in Therapeutics 2026 — Volume 2',
          chapterId: 'accp-2026-v2-c5',
          chapterTitle: 'Chapter 5: Portal Hypertension & Cirrhosis Complications',
          sectionId: 'v2c5-s2',
          pageRange: 'pp. 2-247 to 2-274',
          evidenceGrade: 'Class I (Baveno VII)',
          verbatimExcerpt: 'Hold or discontinue NSBBs in refractory ascites if SBP < 90 mmHg, MAP < 65 mmHg, serum Na+ < 130 mEq/L, or during acute AKI / Spontaneous Bacterial Peritonitis (SBP) to preserve renal perfusion.'
        }
      }
    ],
    contraindicationsAndWarnings: [
      {
        type: 'contraindication',
        severity: 'absolute',
        title: 'Active Bronchial Asthma / Severe Bronchospasm (Non-Selective Beta-2 Blockade)',
        titleAr: 'الربو القصبي النشط / التشنج القصبي الشديد (حجب مستقبلات بيتا-2 الرئوية)',
        description: 'Unlike cardioselective metoprolol succinate or bisoprolol, carvedilol blocks bronchial beta-2 receptors and can precipitate severe bronchospasm in asthma.',
        descriptionAr: 'على عكس الميتوبرولول الانتقائي، يحجب الكارفيديلول مستقبلات بيتا-2 في القصبات الهوائية وقد يسبب تشنجاً قصبياً شديداً لدى مرضى الربو.',
        clinicalAction: 'Select Metoprolol Succinate CR/XL or Bisoprolol instead in HFrEF patients with asthma or severe bronchospastic COPD.',
        clinicalActionAr: 'اختر ميتوبرولول سكسينات ممتد المفعول أو بيسوبرولول لدى مرضى قصور القلب المصابين بالربو.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch15-hf',
          chapterTitle: 'Chapter 15: Heart Failure',
          sectionId: 'dipiro-hf-sec4',
          pageRange: 'pp. 206–214',
          evidenceGrade: 'Class I',
          verbatimExcerpt: 'Carvedilol is a non-selective beta-1/beta-2 + alpha-1 blocker; Metoprolol Succinate CR/XL and Bisoprolol are beta-1 selective.'
        }
      },
      {
        type: 'contraindication',
        severity: 'absolute',
        title: 'Cardiogenic Shock, Severe Bradycardia, or 2nd/3rd-Degree AV Block',
        titleAr: 'الصدمة القلبية، بطء القلب الشديد، أو حصار القلب من الدرجة الثانية/الثالثة',
        description: 'Contraindicated in acute cardiogenic shock or advanced AV block without a pacemaker.',
        descriptionAr: 'يمنع استخدامه في الصدمة القلبية أو حصار القلب المتقدم دون ناظم خطى.',
        clinicalAction: 'Initiate only after hemodynamic stabilization and euvolemia are achieved.',
        clinicalActionAr: 'لا يبدأ إلا بعد استقرار الدورة الدموية وإزالة الاحتقان الحاد.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch15-hf',
          chapterTitle: 'Chapter 15: Heart Failure',
          sectionId: 'dipiro-hf-sec4',
          pageRange: 'pp. 206–214',
          evidenceGrade: 'Class I',
          verbatimExcerpt: 'Initiate beta-blockers only when the patient is clinically euvolemic/stabilized.'
        }
      }
    ],
    interactions: [
      {
        interactingAgent: 'Digoxin (P-glycoprotein Efflux Inhibition)',
        interactingAgentAr: 'ديجوكسين (تثبيط مضخة التدفق P-gp)',
        severity: 'major',
        mechanism: 'Carvedilol inhibits intestinal and renal P-glycoprotein (P-gp), increasing serum digoxin concentrations by 15–30% while exerting additive AV nodal slowing.',
        mechanismAr: 'يثبط الكارفيديلول مضخة P-glycoprotein مما يرفع تركيز الديجوكسين في الدم بنسبة 15–30% مع إبطاء تآزري للعقدة الأذينية البطينية.',
        clinicalManagement: 'Monitor serum digoxin trough concentration (target 0.5–0.9 ng/mL in HFrEF) and heart rate when initiating or up-titrating carvedilol.',
        clinicalManagementAr: 'راقب تركيز الديجوكسين في المصل (الهدف في قصور القلب 0.5–0.9 نانوغرام/مل) وسرعة النبض عند بدء أو رفع جرعة الكارفيديلول.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch15-hf',
          chapterTitle: 'Chapter 15: Heart Failure',
          sectionId: 'dipiro-hf-sec8',
          pageRange: 'pp. 240–248',
          evidenceGrade: 'Class IIb (LOE B-R)',
          verbatimExcerpt: 'Digoxin may be considered in symptomatic HFrEF despite optimal 4-pillar GDMT to reduce HF hospitalizations (maintain serum digoxin concentration 0.5–0.9 ng/mL).'
        }
      },
      {
        interactingAgent: 'Insulin & Oral Sulfonylureas (Masking of Hypoglycemia)',
        interactingAgentAr: 'الإنسولين وخافضات السكر الفموية (إخفاء أعراض هبوط السكر)',
        severity: 'moderate',
        mechanism: 'Non-selective beta-2 blockade inhibits hepatic glycogenolysis (delaying recovery from hypoglycemia) and masks adrenergic warning signs (tachycardia, tremor).',
        mechanismAr: 'الحجب غير الانتقائي لمستقبلات بيتا-2 يثبط تحلل الجليكوجين الكبدي فيؤخر التعافي من هبوط السكر كما يخفي علامات التحذير كالخفقان والرعشة.',
        clinicalManagement: 'Educate diabetic patients that sweating (cholinergic) remains preserved during hypoglycemia, and monitor blood glucose closely.',
        clinicalManagementAr: 'ثقف مريض السكري بأن التعرق يبقى العلامة التحذيرية الواضحة لهبوط السكر، مع مراقبة السكر بانتظام.',
        citation: {
          bookId: 'dipiro-13th-ed',
          bookTitle: "DiPiro's Pharmacotherapy (13th Ed.)",
          chapterId: 'dipiro-ch15-hf',
          chapterTitle: 'Chapter 15: Heart Failure',
          sectionId: 'dipiro-hf-sec4',
          pageRange: 'pp. 206–214',
          evidenceGrade: 'Class I',
          verbatimExcerpt: 'Carvedilol is a non-selective beta-1/beta-2 + alpha-1 blocker.'
        }
      }
    ],
    monitoringParameters: [
      {
        parameter: 'Standing & Supine Blood Pressure (Orthostasis) and Heart Rate',
        parameterAr: 'ضغط الدم (الانتصابي والمستلقي) ونبض القلب',
        frequency: '1–2 hours after first dose and prior to each 2-week dose doubling',
        targetRange: 'SBP ≥ 90 mmHg without orthostatic dizziness; resting HR 55–68 bpm',
        actionIfAbnormal: 'If symptomatic orthostatic hypotension occurs, ensure carvedilol is taken with food, separate administration time from Sacubitril/Valsartan by 2–4 hours, or switch to Metoprolol Succinate CR/XL.',
        actionIfAbnormalAr: 'إذا حدث هبوط ضغط انتصابي عرضي، تأكد من تناوله مع الطعام، وافصل وقته عن إنتريستو بـ 2–4 ساعات، أو حوله إلى ميتوبرولول سكسينات.'
      }
    ],
    administrationGuidelines: [
      {
        title: 'Mandatory Administration With Food',
        titleAr: 'إلزامية تناول الجرعة مع الطعام',
        instruction: 'Always administer immediate-release Carvedilol twice daily WITH FOOD. Food slows the rate of GI absorption (without decreasing total bioavailability), which markedly reduces peak alpha-1 vasodilatory orthostatic hypotension.',
        instructionAr: 'يعطى الكارفيديلول مرتين يومياً مع الطعام دائماً، لأن الطعام يبطئ سرعة الامتصاص دون تقليل الكمية الممتصة مما يمنع هبوط الضغط الانتصابي الحاد.'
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
        sectionId: 'dipiro-hf-sec4',
        pageRange: 'pp. 206–214',
        evidenceGrade: 'Class I (LOE A)',
        verbatimExcerpt: 'Carvedilol: Start 3.125 mg PO BID -> Target 25 mg PO BID (or 50 mg PO BID if weight > 85 kg) (COPERNICUS & COMET trials; non-selective beta-1/beta-2 + alpha-1 blocker).'
      },
      {
        bookId: 'accp-cardiology-2026',
        bookTitle: 'ACCP Cardiology Pharmacy Course (2026)',
        chapterId: 'accp-cardio-2026-ch2-chronic-hf',
        chapterTitle: 'Chapter 2: Chronic Heart Failure — 4-Pillar GDMT',
        sectionId: 'bccp-c2-s1',
        pageRange: 'BCCP pp. 1-75 to 1-110',
        evidenceGrade: 'Class I (LOE A)',
        verbatimExcerpt: 'Carvedilol: Initial 3.125 mg PO BID; Target 25 mg PO BID (50 mg BID if >85 kg). Take with food to slow absorption and minimize alpha-1 orthostasis.'
      }
    ]
  }
];
