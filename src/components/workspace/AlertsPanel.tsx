import React, { useState, useMemo } from "react";
import {
  ShieldAlert,
  AlertTriangle,
  Info,
  Search,
  Pill,
  X,
  PlusCircle,
  BookOpen,
  Database,
  ExternalLink
} from "lucide-react";
import { analyzePatientSafety, RENAL_NOT_ASSESSED_WARNING } from "../../lib/clinical-engine";
import { checkDrugInteractions, InteractionCheckResult } from "../../lib/drugInteractionCheck";
import { Patient, Language } from "../../types/clinical";
import { DRUG_INTERACTIONS_DB } from "../../lib/mockData";
import { AlertWorkspaceHeader } from "./AlertWorkspaceHeader";
import { ClinicalAlert, ClinicalBadge } from "../ui/clinical";

const COMMON_DRUGS_EN = [
  "Vancomycin", "Meropenem", "Piperacillin/Tazobactam", "Ceftriaxone", "Ciprofloxacin", "Levofloxacin", "Azithromycin", "Gentamicin", "Amikacin", "Linezolid",
  "Enoxaparin", "Heparin", "Warfarin", "Apixaban", "Rivaroxaban", "Clopidogrel", "Ticagrelor", "Aspirin",
  "Lisinopril", "Ramipril", "Valsartan", "Sacubitril/Valsartan", "Amlodipine", "Metoprolol", "Carvedilol", "Bisoprolol", "Furosemide", "Spironolactone", "Digoxin", "Amiodarone",
  "Empagliflozin", "Dapagliflozin", "Metformin", "Insulin Glargine", "Insulin Aspart", "Sitagliptin", "Liraglutide",
  "Atorvastatin", "Rosuvastatin", "Simvastatin",
  "Omeprazole", "Pantoprazole", "Esomeprazole", "Famotidine", "Ondansetron",
  "Paracetamol", "Ibuprofen", "Naproxen", "Ketorolac", "Morphine", "Fentanyl", "Tramadol", "Gabapentin", "Pregabalin",
  "Losartan", "Hydrochlorothiazide", "Fluconazole", "Clarithromycin", "Sertraline", "Escitalopram", "Phenytoin", "Carbamazepine", "Valproic Acid", "Rifampin", "Calcium Carbonate"
];

interface AlertsPanelProps {
  patients: Patient[];
  lang: Language;
  onSelectPatientForIntervention: (patient: Patient) => void;
  onOpenLocalReference?: (uri: string) => void;
}

export function AlertsPanel({
  patients,
  lang,
  onSelectPatientForIntervention,
  onOpenLocalReference
}: AlertsPanelProps) {
  const [selectedPatientId, setSelectedPatientId] = useState<string>(patients[0]?.id || "");
  const [drug1, setDrug1] = useState("");
  const [drug2, setDrug2] = useState("");
  const [drug3, setDrug3] = useState("");
  const [interactionResult, setInteractionResult] = useState<InteractionCheckResult[] | null>(null);

  // Local seed table filter states
  const [stockleySearch, setStockleySearch] = useState("");
  const [stockleySeverityFilter, setStockleySeverityFilter] = useState<string>("All");

  const selectedPatient = patients.find(p => p.id === selectedPatientId) || patients[0];
  const safetyAnalysis = useMemo(() => {
    if (!selectedPatient) return null;
    return analyzePatientSafety(selectedPatient);
  }, [selectedPatient]);

  const filteredStockleyDb = useMemo(() => {
    const q = stockleySearch.trim().toLowerCase();
    return DRUG_INTERACTIONS_DB.filter(item => {
      const matchesSev =
        stockleySeverityFilter === "All" || item.severity === stockleySeverityFilter;
      if (!matchesSev) return false;
      if (!q) return true;
      return (
        item.drugA.toLowerCase().includes(q) ||
        item.drugB.toLowerCase().includes(q) ||
        item.mechanism.toLowerCase().includes(q) ||
        item.clinicalEffect.toLowerCase().includes(q) ||
        (item.stockleyRating || "").toLowerCase().includes(q)
      );
    });
  }, [stockleySearch, stockleySeverityFilter]);

  const checkCustomInteractions = (e?: React.FormEvent, customDrugs?: string[]) => {
    if (e) e.preventDefault();
    const rawDrugs = customDrugs || [drug1, drug2, drug3];
    const drugs = rawDrugs.map(d => d.trim()).filter(Boolean);
    if (drugs.length < 2) return;
    // Verdict logic lives in lib/drugInteractionCheck: unlisted pairs are
    // reported as Unknown (never "Safe"), and matches from the 14-entry
    // local preliminary seed table are labelled as such, not Stockley's.
    setInteractionResult(checkDrugInteractions(drugs, lang));
  };

  const totalAlertsCount = safetyAnalysis
    ? safetyAnalysis.criticalAlerts.length +
      safetyAnalysis.allergyWarnings.length +
      safetyAnalysis.warnings.length +
      safetyAnalysis.interactions.length
    : 0;

  return (
    <div className="space-y-4 sm:space-y-6">
      <AlertWorkspaceHeader
        lang={lang}
        patientCount={patients.length}
        totalAlerts={totalAlertsCount}
        criticalCount={safetyAnalysis?.criticalAlerts.length || 0}
        interactionCount={safetyAnalysis?.interactions.length || 0}
        renalAdjustmentCount={safetyAnalysis?.renalAdjustments.length || 0}
        databaseCount={DRUG_INTERACTIONS_DB.length}
        onOpenLocalReference={onOpenLocalReference ? () => onOpenLocalReference("local://ref/source/stockleys-drug-interactions") : undefined}
      />

      {/* Patient-Specific Automated Safety Scanner */}
      <div className="bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
              {lang === "ar"
                ? "الفحص الآلي لملف المريض (Automated Profile DRP & Safety Scan)"
                : "Automated Patient Profile Safety & Drug-Interaction Scan"}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {lang === "ar"
                ? "يربط تلقائياً بين الأدوية النشطة (Active MAR)، الحساسية (Cross-Reactivity)، ووظائف الكلى (CrCl / eGFR)."
                : "Automatically cross-references active medications, allergies, and renal function (CrCl)."}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <select
              value={selectedPatientId}
              onChange={(e) => setSelectedPatientId(e.target.value)}
              className="w-full sm:w-auto px-3.5 py-2.5 min-h-[44px] bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            >
              {patients.map(p => (
                <option key={p.id} value={p.id}>
                  {lang === "ar" ? p.name : p.nameEn} ({p.ward} • {p.room}) — CrCl: {p.labs.crcl || "N/A"} mL/min
                </option>
              ))}
            </select>
            {selectedPatient && (
              <button
                onClick={() => onSelectPatientForIntervention(selectedPatient)}
                className="flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold transition shrink-0"
              >
                <PlusCircle className="w-4 h-4" />
                {lang === "ar" ? "توثيق DRP" : "Log DRP"}
              </button>
            )}
          </div>
        </div>

        {selectedPatient && safetyAnalysis && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            {/* Active Safety Alerts & Interactions */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {lang === "ar"
                  ? `التنبيهات السريرية النشطة (Active Safety Alerts: ${totalAlertsCount})`
                  : `Active Clinical Safety Alerts (${totalAlertsCount})`}
              </h4>

              {safetyAnalysis.allergyWarnings.map((aw, idx) => <ClinicalAlert key={`aw-${idx}`} tone="danger" heading={lang === "ar" ? "تحذير حساسية" : "Allergy warning"}>{aw}</ClinicalAlert>)}

              {safetyAnalysis.criticalAlerts.map((ca, idx) => <ClinicalAlert key={`ca-${idx}`} tone="danger" heading={lang === "ar" ? "تنبيه حرج" : "Critical alert"}>{ca}</ClinicalAlert>)}

              {safetyAnalysis.warnings.map((w, idx) => <ClinicalAlert key={`w-${idx}`} tone="warning" heading={lang === "ar" ? "تحذير سريري" : "Clinical warning"}>{w}</ClinicalAlert>)}

              {safetyAnalysis.interactions.map((ddi) => (
                <div
                  key={ddi.id}
                  className={`p-3.5 sm:p-4 rounded-xl border ${
                    ddi.severity === "Contraindicated" || ddi.severity === "Major"
                      ? "bg-rose-50/60 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/50"
                      : "bg-amber-50/60 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/50"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5" dir="ltr">
                    <div className="flex items-center gap-1.5">
                        <ClinicalBadge tone={ddi.severity === "Contraindicated" || ddi.severity === "Major" ? "critical" : "review"}>Local seed table · {ddi.severity}</ClinicalBadge>
                      {ddi.stockleyRating && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white/80 dark:bg-slate-900/80 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                          {ddi.stockleyRating}
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-xs font-extrabold text-slate-900 dark:text-white">
                      {ddi.drugA} + {ddi.drugB}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-2">{ddi.mechanism}</p>
                  <div className="p-2.5 bg-white/80 dark:bg-slate-900/80 rounded-lg border border-slate-200/60 dark:border-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200">
                    <span className="font-bold text-teal-600 dark:text-teal-400">
                      {lang === "ar" ? "الإجراء السريري المطلوب: " : "Action Required: "}
                    </span>
                    {ddi.actionRequired}
                  </div>
                  {ddi.referenceSource && (
                    <div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-slate-500" dir="ltr">
                      <span className="font-mono truncate">{ddi.referenceSource}</span>
                      {onOpenLocalReference && (
                        <button
                          type="button"
                          onClick={() => onOpenLocalReference("local://ref/source/stockleys-drug-interactions")}
                          className="text-teal-600 dark:text-teal-400 font-bold hover:underline shrink-0 cursor-pointer"
                        >
                          Open reference
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}

              {totalAlertsCount === 0 && (
                <div className="p-6 text-center bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 rounded-xl">
                  <Info className="h-8 w-8 text-slate-400 mx-auto mb-2" />
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                    {lang === "ar" ? "لا توجد مطابقات في الجدول المحلي الأولي (14 مدخلًا) — الأزواج غير المدرجة غير معروفة، وليست آمنة" : "No matches in the local preliminary table (14 entries) — unlisted pairs are unknown, not safe"}
                  </p>
                </div>
              )}
            </div>

            {/* Renal Dosing Recommendations & High-Alert Drugs */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {lang === "ar"
                  ? `توصيات تعديل الجرعات الكلوية (Renal Dosing — CrCl: ${selectedPatient.labs.crcl || "N/A"} mL/min)`
                  : `Renal Dosing Adjustments (CrCl: ${selectedPatient.labs.crcl || "N/A"} mL/min)`}
              </h4>
              {safetyAnalysis.renalAdjustments.length > 0 ? (
                safetyAnalysis.renalAdjustments.map((adj, idx) => (
                  <div key={idx} className="p-3.5 sm:p-4 rounded-xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/50">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm flex items-center gap-1.5" dir="ltr">
                        <Pill className="h-4 w-4 text-blue-500 shrink-0" />
                        {adj.drug}
                      </span>
                      <span className="text-[11px] font-mono bg-slate-200/70 dark:bg-slate-800 px-2 py-0.5 rounded text-slate-600 dark:text-slate-400" dir="ltr">
                        Current: {adj.currentDose}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-blue-900 dark:text-blue-200 leading-relaxed">
                      {adj.recommendedAdjustment}
                    </p>
                  </div>
                ))
              ) : safetyAnalysis.renalNotAssessed ? (
                <div className="p-3.5 sm:p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800">
                  <p className="text-xs font-bold text-amber-900 dark:text-amber-200 leading-relaxed">
                    {RENAL_NOT_ASSESSED_WARNING}
                  </p>
                </div>
              ) : (
                <div className="p-6 text-center bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 rounded-xl">
                  <Info className="h-8 w-8 text-slate-400 mx-auto mb-2" />
                  <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                    {lang === "ar" ? "وظائف الكلى الحالية لا تتطلب تعديلاً فورياً للأدوية المسجلة." : "Current renal function does not require immediate dose adjustments for active meds."}
                  </p>
                </div>
              )}

              {safetyAnalysis.highAlertDrugs.length > 0 && (
                <div className="p-3.5 sm:p-4 rounded-xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200/60 dark:border-purple-900/50">
                  <h5 className="text-xs font-extrabold text-purple-800 dark:text-purple-300 uppercase tracking-wider mb-2">
                    ISMP High-Alert Medications Active ({safetyAnalysis.highAlertDrugs.length})
                  </h5>
                  <div className="flex flex-wrap gap-1.5">
                    {safetyAnalysis.highAlertDrugs.map((had, idx) => (
                      <span key={idx} dir="ltr" className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                        {had}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Multi-Drug Custom Interaction Checker */}
      <div className="bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white mb-1 flex items-center gap-2">
          <Search className="h-4 w-4 text-teal-500 shrink-0" />
          {lang === "ar"
            ? "فاحص التداخلات الدوائية المتعددة (جدول البذور المحلي الأولي)"
            : "Multi-Drug Clinical Interaction Checker (Local Preliminary Seed Table)"}
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
          {lang === "ar"
            ? "أدخل دواءين أو ثلاثة لفحص التداخلات الحركية (CYP450 / P-gp / OATP1B1)، تطاول QTc، أو السمية الكلوية المشتركة."
            : "Enter 2 or 3 medications to check CYP450, P-gp, QTc prolongation, or synergistic nephrotoxicity."}
        </p>

        <datalist id="alert-drugs-list">
          {COMMON_DRUGS_EN.map((drug, idx) => (
            <option key={idx} value={drug} />
          ))}
        </datalist>

        <form onSubmit={(e) => checkCustomInteractions(e)} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          <div className="relative">
            <input
              type="text"
              list="alert-drugs-list"
              dir="ltr"
              value={drug1}
              onChange={(e) => setDrug1(e.target.value)}
              placeholder="Drug 1 (e.g., Warfarin)"
              className="w-full px-3.5 py-2.5 min-h-[44px] bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              required
            />
            {drug1 && (
              <button type="button" onClick={() => setDrug1("")} className="absolute right-2.5 top-3 text-slate-400 hover:text-slate-600 p-1">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <div className="relative">
            <input
              type="text"
              list="alert-drugs-list"
              dir="ltr"
              value={drug2}
              onChange={(e) => setDrug2(e.target.value)}
              placeholder="Drug 2 (e.g., Amiodarone)"
              className="w-full px-3.5 py-2.5 min-h-[44px] bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              required
            />
            {drug2 && (
              <button type="button" onClick={() => setDrug2("")} className="absolute right-2.5 top-3 text-slate-400 hover:text-slate-600 p-1">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <div className="relative">
            <input
              type="text"
              list="alert-drugs-list"
              dir="ltr"
              value={drug3}
              onChange={(e) => setDrug3(e.target.value)}
              placeholder="Drug 3 (Optional, e.g., Aspirin)"
              className="w-full px-3.5 py-2.5 min-h-[44px] bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            />
            {drug3 && (
              <button type="button" onClick={() => setDrug3("")} className="absolute right-2.5 top-3 text-slate-400 hover:text-slate-600 p-1">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="bg-slate-900 dark:bg-teal-600 text-white px-5 py-2.5 min-h-[44px] rounded-xl text-sm font-bold hover:bg-slate-800 dark:hover:bg-teal-500 transition-colors cursor-pointer sm:col-span-2 md:col-span-1"
          >
            {lang === "ar" ? "فحص التداخلات" : "Check interactions"}
          </button>
        </form>

        {/* Quick Preset Chips — Horizontally scrollable on Android */}
        <div className="flex items-center gap-2 mt-3 overflow-x-auto no-scrollbar pb-1">
          <span className="text-xs text-slate-400 shrink-0">{lang === "ar" ? "أمثلة سريعة:" : "Quick presets:"}</span>
          <button
            type="button"
            onClick={() => {
              setDrug1("Meropenem");
              setDrug2("Valproic Acid");
              setDrug3("");
              checkCustomInteractions(undefined, ["Meropenem", "Valproic Acid"]);
            }}
            className="text-xs px-2.5 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200/60 hover:bg-rose-100 transition-colors cursor-pointer shrink-0 font-mono font-bold"
            dir="ltr"
          >
            Meropenem + Valproic Acid
          </button>
          <button
            type="button"
            onClick={() => {
              setDrug1("Vancomycin");
              setDrug2("Piperacillin/Tazobactam");
              setDrug3("");
              checkCustomInteractions(undefined, ["Vancomycin", "Piperacillin/Tazobactam"]);
            }}
            className="text-xs px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-teal-50 dark:hover:bg-teal-950/40 hover:text-teal-600 transition-colors cursor-pointer shrink-0 font-mono"
            dir="ltr"
          >
            Vancomycin + Pip/Tazo
          </button>
          <button
            type="button"
            onClick={() => {
              setDrug1("Warfarin");
              setDrug2("Amiodarone");
              setDrug3("");
              checkCustomInteractions(undefined, ["Warfarin", "Amiodarone"]);
            }}
            className="text-xs px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-teal-50 dark:hover:bg-teal-950/40 hover:text-teal-600 transition-colors cursor-pointer shrink-0 font-mono"
            dir="ltr"
          >
            Warfarin + Amiodarone
          </button>
          <button
            type="button"
            onClick={() => {
              setDrug1("Clopidogrel");
              setDrug2("Omeprazole");
              setDrug3("");
              checkCustomInteractions(undefined, ["Clopidogrel", "Omeprazole"]);
            }}
            className="text-xs px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-teal-50 dark:hover:bg-teal-950/40 hover:text-teal-600 transition-colors cursor-pointer shrink-0 font-mono"
            dir="ltr"
          >
            Clopidogrel + Omeprazole
          </button>
          <button
            type="button"
            onClick={() => {
              setDrug1("Lisinopril");
              setDrug2("Sacubitril/Valsartan");
              setDrug3("");
              checkCustomInteractions(undefined, ["Lisinopril", "Sacubitril/Valsartan"]);
            }}
            className="text-xs px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-teal-50 dark:hover:bg-teal-950/40 hover:text-teal-600 transition-colors cursor-pointer shrink-0 font-mono"
            dir="ltr"
          >
            Lisinopril + ARNI (36h Washout)
          </button>
        </div>

        {interactionResult && (
          <div className="mt-5 space-y-3">
            {/* H6: educational-draft disclaimer — these are preliminary
                reference results, not a clinical decision. */}
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
              {lang === 'ar'
                ? 'محتوى تعليمي أولي — تحقق من المرجع المرخّص قبل الاعتماد السريري.'
                : 'Preliminary educational content — verify in a licensed reference before clinical use.'}
            </p>
            {interactionResult.map((res, idx) => (
              <div
                key={idx}
                className={`p-4 rounded-xl border ${
                  res.severity === "Contraindicated" || res.severity === "Major"
                    ? "bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/50"
                    : res.severity === "Moderate"
                    ? "bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/50"
                    : res.severity === "Unknown"
                    ? "bg-slate-50 dark:bg-slate-800/50 border-slate-300 dark:border-slate-700"
                    : "bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/50"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex flex-wrap items-center gap-2" dir="ltr">
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md ${
                      res.severity === "Contraindicated" || res.severity === "Major"
                        ? "bg-rose-600 text-white"
                        : res.severity === "Moderate"
                        ? "bg-amber-500 text-white"
                        : res.severity === "Unknown"
                        ? "bg-slate-600 text-white"
                        : "bg-emerald-600 text-white"
                    }`}>
                      {res.severity === "Unknown"
                        ? (lang === "ar" ? "غير معروف — غير مدرج في قاعدة البيانات" : "Unknown — not in database")
                        : res.severity}
                    </span>
                    <h4 className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm">{res.pair}</h4>
                    {res.rating && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                        {"Local table rating: "}{res.rating}
                      </span>
                    )}
                  </div>
                  {res.referenceSource && (
                    <span dir="ltr" className="text-[10px] font-mono text-slate-500">
                      {res.referenceSource}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300 mb-2 leading-relaxed">
                  <strong className="text-slate-900 dark:text-white">{lang === "ar" ? "الآلية (Mechanism): " : "Mechanism: "}</strong>
                  {res.mechanism}
                </p>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  <strong className="text-teal-700 dark:text-teal-400">{lang === "ar" ? "التدبير السريري (جدول البذور المحلي): " : "Local Table Clinical Management: "}</strong>
                  {res.management}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Local Preliminary Drug-Interaction Seed Table Browser */}
      <div className="bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <Database className="w-4 h-4 text-teal-600" />
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                {lang === "ar"
                  ? "جدول البذور المحلي الأولي للتداخلات الدوائية (14 سجلاً)"
                  : "Local Preliminary Drug-Interaction Seed Table (14 entries)"}
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {lang === "ar"
                ? "استعرض وابحث في السجلات التعليمية الموجزة في جدول البذور المحلي — هذا الجدول ليس مرجع Stockley’s الكامل؛ تحقق من أي زوج غير مدرج في مرجع مرخّص."
                : "Search and filter the concise educational entries in the local seed table — this table is not the full Stockley’s reference; verify any unlisted pair in a licensed reference."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                dir="ltr"
                value={stockleySearch}
                onChange={(e) => setStockleySearch(e.target.value)}
                placeholder="Search local seed table (e.g. Warfarin, CYP3A4, QTc)..."
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
              />
            </div>
            <div className="flex items-center gap-1">
              {["All", "Contraindicated", "Major", "Moderate"].map((sev) => (
                <button
                  key={sev}
                  type="button"
                  onClick={() => setStockleySeverityFilter(sev)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                    stockleySeverityFilter === sev
                      ? "bg-teal-600 text-white"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                  }`}
                >
                  {sev}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredStockleyDb.map((item, idx) => (
            <div
              key={`${item.drugA}-${item.drugB}-${idx}`}
              className={`p-3.5 rounded-xl border flex flex-col justify-between gap-2.5 ${
                item.severity === "Contraindicated"
                  ? "bg-rose-50/50 dark:bg-rose-950/25 border-rose-200 dark:border-rose-900/50"
                  : item.severity === "Major"
                  ? "bg-amber-50/40 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/50"
                  : "bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700"
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2" dir="ltr">
                  <span
                    className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded ${
                      item.severity === "Contraindicated"
                        ? "bg-rose-600 text-white"
                        : item.severity === "Major"
                        ? "bg-amber-600 text-white"
                        : "bg-teal-600 text-white"
                    }`}
                  >
                    {item.severity}
                  </span>
                  {item.stockleyRating && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                      {item.stockleyRating}
                    </span>
                  )}
                </div>

                <div dir="ltr" className="font-mono font-extrabold text-xs sm:text-sm text-slate-900 dark:text-white">
                  {item.drugA} <span className="text-rose-500">+</span> {item.drugB}
                </div>

                <p dir="ltr" className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                  <strong>Mechanism:</strong> {item.mechanism}
                </p>
                <p dir="ltr" className="text-[11px] text-slate-700 dark:text-slate-200 leading-relaxed">
                  <strong className="text-rose-600 dark:text-rose-400">Clinical Effect:</strong> {item.clinicalEffect}
                </p>
                <div
                  dir="ltr"
                  className="p-2 rounded-lg bg-white/90 dark:bg-slate-900/90 border border-slate-200/70 dark:border-slate-800 text-[11px] text-slate-800 dark:text-slate-200"
                >
                  <strong className="text-teal-700 dark:text-teal-400">Recommended action:</strong> {item.actionRequired}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between gap-2 text-[10px]" dir="ltr">
                <span className="font-mono text-slate-500 truncate">
                  {item.referenceSource || "Local preliminary seed table"}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const cleanA = item.drugA.split("(")[0].split("/")[0].trim();
                      const cleanB = item.drugB.split("(")[0].split("/")[0].trim();
                      setDrug1(cleanA);
                      setDrug2(cleanB);
                      setDrug3("");
                      checkCustomInteractions(undefined, [cleanA, cleanB]);
                    }}
                    className="px-2 py-1 rounded bg-slate-200/80 dark:bg-slate-800 hover:bg-teal-600 hover:text-white font-bold transition cursor-pointer"
                  >
                    Test in Checker
                  </button>
                  {onOpenLocalReference && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenLocalReference(
                          item.referenceUrl || "local://ref/source/stockleys-drug-interactions"
                        )
                      }
                      className="px-2 py-1 rounded bg-teal-600 hover:bg-teal-500 text-white font-bold transition cursor-pointer"
                    >
                      Chapter
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
