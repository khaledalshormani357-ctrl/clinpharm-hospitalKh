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
import { analyzePatientSafety, patientCrCl, RENAL_NOT_ASSESSED_WARNING } from "../../lib/clinical-engine";
import { checkDrugInteractions, InteractionCheckResult } from "../../lib/drugInteractionCheck";
import { Patient, Language } from "../../types/clinical";
import { DRUG_INTERACTIONS_DB } from "../../lib/mockData";
import { getVerbatimBookById } from "../../lib/library";
import { extractStockleyInteractions } from "../../lib/stockleyInteractionIndex";
import { AlertWorkspaceHeader } from "./AlertWorkspaceHeader";
import { ClinicalAlert, ClinicalBadge } from "../ui/clinical";
import { Stepper, StepperNav } from "../ui/stepper";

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

  // Redesign: stepped flow (one task per screen). Step 0: patient safety
  // scan. Step 1: multi-drug interaction checker. Step 2: seed-table
  // browser. All state, checks and results are unchanged — only the
  // presentation is stepped.
  const [alertStep, setAlertStep] = useState(0);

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
    // Embedded Stockley Pocket Companion 2015: when the vault book has
    // synced into IndexedDB its monograph headings (~2,157) become the
    // checker's reference; before sync only seed table + rules run and
    // unlisted pairs stay Unknown.
    const stockleyBook = getVerbatimBookById("stockleys-drug-interactions");
    const stockleyEntries =
      stockleyBook && stockleyBook.chapters.length > 50
        ? extractStockleyInteractions(stockleyBook.chapters)
        : undefined;
    setInteractionResult(checkDrugInteractions(drugs, lang, stockleyEntries));
  };

  const totalAlertsCount = safetyAnalysis
    ? safetyAnalysis.criticalAlerts.length +
      safetyAnalysis.allergyWarnings.length +
      safetyAnalysis.warnings.length +
      safetyAnalysis.interactions.length
    : 0;

  return (
    <div className="space-y-8">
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

      <Stepper
        steps={[
          { id: 'scan', labelAr: 'فحص سلامة المريض', labelEn: 'Patient safety scan' },
          { id: 'checker', labelAr: 'فاحص التداخلات', labelEn: 'Interaction checker' },
          { id: 'table', labelAr: 'جدول التداخلات', labelEn: 'Interaction table' }
        ]}
        current={alertStep}
        onStepChange={setAlertStep}
        lang={lang}
      />

      {alertStep === 0 && (
      <>
      {/* Patient-Specific Automated Safety Scanner */}
      <div className="bg-[var(--clinical-surface,#ffffff)] p-4 sm:p-6 rounded-[var(--clinical-radius-card,16px)] border border-[var(--clinical-border,#e3e0d8)] shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 pb-4 border-b border-[var(--clinical-divider,#e2e2dc)]">
          <div>
            <h3 className="font-[family-name:var(--clinical-font-display,serif)] text-sm sm:text-base font-bold text-[var(--clinical-text,#172b3a)] flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-[var(--clinical-amber,#d9a441)] shrink-0" />
              {lang === "ar"
                ? "الفحص الآلي لملف المريض (Automated Profile DRP & Safety Scan)"
                : "Automated Patient Profile Safety & Drug-Interaction Scan"}
            </h3>
            <p className="text-xs text-[var(--clinical-muted,#657786)] mt-0.5">
              {lang === "ar"
                ? "يربط تلقائياً بين الأدوية النشطة (Active MAR)، الحساسية (Cross-Reactivity)، ووظائف الكلى (CrCl / eGFR)."
                : "Automatically cross-references active medications, allergies, and renal function (CrCl)."}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <select
              value={selectedPatientId}
              onChange={(e) => setSelectedPatientId(e.target.value)}
              className="w-full sm:w-auto px-3.5 py-2.5 min-h-[44px] bg-[var(--clinical-surface-subtle,#f8fafb)] border border-[var(--clinical-border,#e3e0d8)] rounded-[var(--clinical-radius-box,10px)] text-xs sm:text-sm font-bold text-[var(--clinical-text,#172b3a)] focus:outline-none focus:ring-2 focus:ring-[var(--clinical-blue,#2456a6)]/20"
            >
              {patients.map(p => (
                <option key={p.id} value={p.id}>
                  {lang === "ar" ? p.name : p.nameEn} ({p.ward} • {p.room}) — CrCl: {patientCrCl(p) ?? "N/A"} mL/min
                </option>
              ))}
            </select>
            {selectedPatient && (
              <button
                onClick={() => onSelectPatientForIntervention(selectedPatient)}
                className="flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-blue,#2456a6)] hover:brightness-95 text-white text-xs font-bold transition shrink-0"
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
              <h4 className="text-xs font-bold  text-[var(--clinical-muted,#657786)]">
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
                  className={`p-3.5 sm:p-4 rounded-[var(--clinical-radius-box,10px)] border ${
                    ddi.severity === "Contraindicated" || ddi.severity === "Major"
                      ? "bg-[var(--clinical-danger-soft,#fff0ef)]/60 border-[var(--clinical-danger,#a52a24)]/30"
                      : "bg-[var(--clinical-warning-soft,#fff5db)]/60 border-[var(--clinical-border,#e3e0d8)]"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5" dir="ltr">
                    <div className="flex items-center gap-1.5">
                        <ClinicalBadge tone={ddi.severity === "Contraindicated" || ddi.severity === "Major" ? "critical" : "review"}>Local seed table · {ddi.severity}</ClinicalBadge>
                      {ddi.stockleyRating && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[var(--clinical-surface,#ffffff)]/80 text-[var(--clinical-text,#172b3a)] border border-[var(--clinical-border,#e3e0d8)]">
                          {ddi.stockleyRating}
                        </span>
                      )}
                    </div>
                    <span className="font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums text-xs font-extrabold text-[var(--clinical-text,#172b3a)]">
                      {ddi.drugA} + {ddi.drugB}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--clinical-muted,#657786)] leading-relaxed mb-2">{ddi.mechanism}</p>
                  <div className="p-2.5 bg-[var(--clinical-surface,#ffffff)]/80 rounded-[var(--clinical-radius-box,10px)] border border-[var(--clinical-border,#e3e0d8)] text-xs font-medium text-[var(--clinical-text,#172b3a)]">
                    <span className="font-bold text-[var(--clinical-blue,#2456a6)]">
                      {lang === "ar" ? "الإجراء السريري المطلوب: " : "Action Required: "}
                    </span>
                    {ddi.actionRequired}
                  </div>
                  {ddi.referenceSource && (
                    <div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-[var(--clinical-muted,#657786)]" dir="ltr">
                      <span className="font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums truncate">{ddi.referenceSource}</span>
                      {onOpenLocalReference && (
                        <button
                          type="button"
                          onClick={() => onOpenLocalReference("local://ref/source/stockleys-drug-interactions")}
                          className="text-[var(--clinical-blue,#2456a6)] font-bold hover:underline shrink-0 cursor-pointer"
                        >
                          Open reference
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}

              {totalAlertsCount === 0 && (
                <div className="p-6 text-center bg-[var(--clinical-surface-subtle,#f8fafb)]/40 border border-[var(--clinical-border,#e3e0d8)] rounded-[var(--clinical-radius-box,10px)]">
                  <Info className="h-8 w-8 text-[var(--clinical-muted,#657786)] mx-auto mb-2" />
                  <p className="text-sm font-bold text-[var(--clinical-text,#172b3a)]">
                    {lang === "ar" ? "لا توجد مطابقات في الجدول المحلي الأولي (14 مدخلًا) — الأزواج غير المدرجة غير معروفة، وليست آمنة" : "No matches in the local preliminary table (14 entries) — unlisted pairs are unknown, not safe"}
                  </p>
                </div>
              )}
            </div>

            {/* Renal Dosing Recommendations & High-Alert Drugs */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold  text-[var(--clinical-muted,#657786)]">
                {lang === "ar"
                  ? `توصيات تعديل الجرعات الكلوية (Renal Dosing — CrCl: ${patientCrCl(selectedPatient) ?? "N/A"} mL/min)`
                  : `Renal Dosing Adjustments (CrCl: ${patientCrCl(selectedPatient) ?? "N/A"} mL/min)`}
              </h4>
              {safetyAnalysis.renalAdjustments.length > 0 ? (
                safetyAnalysis.renalAdjustments.map((adj, idx) => (
                  <div key={idx} className="p-3.5 sm:p-4 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-icon-box,#eaf0f8)] border border-[var(--clinical-border,#e3e0d8)]">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="font-bold text-[var(--clinical-text,#172b3a)] text-xs sm:text-sm flex items-center gap-1.5" dir="ltr">
                        <Pill className="h-4 w-4 text-[var(--clinical-blue,#2456a6)] shrink-0" />
                        {adj.drug}
                      </span>
                      <span className="text-[11px] font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums bg-[var(--clinical-divider,#e2e2dc)] px-2 py-0.5 rounded text-[var(--clinical-muted,#657786)]" dir="ltr">
                        Current: {adj.currentDose}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-[var(--clinical-blue,#2456a6)] leading-relaxed">
                      {adj.recommendedAdjustment}
                    </p>
                  </div>
                ))
              ) : safetyAnalysis.renalNotAssessed ? (
                <div className="p-3.5 sm:p-4 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-warning-soft,#fff5db)] border border-[var(--clinical-border,#e3e0d8)]">
                  <p className="text-xs font-bold text-[var(--clinical-warning,#805600)] leading-relaxed">
                    {RENAL_NOT_ASSESSED_WARNING}
                  </p>
                </div>
              ) : (
                <div className="p-6 text-center bg-[var(--clinical-surface-subtle,#f8fafb)]/40 border border-[var(--clinical-border,#e3e0d8)] rounded-[var(--clinical-radius-box,10px)]">
                  <Info className="h-8 w-8 text-[var(--clinical-muted,#657786)] mx-auto mb-2" />
                  <p className="text-sm font-medium text-[var(--clinical-muted,#657786)]">
                    {lang === "ar" ? "وظائف الكلى الحالية لا تتطلب تعديلاً فورياً للأدوية المسجلة." : "Current renal function does not require immediate dose adjustments for active meds."}
                  </p>
                </div>
              )}

              {safetyAnalysis.highAlertDrugs.length > 0 && (
                <div className="p-3.5 sm:p-4 rounded-[var(--clinical-radius-box,10px)] bg-purple-50/50 border border-purple-200/60">
                  <h5 className="text-xs font-extrabold text-[var(--clinical-blue,#2456a6)]  mb-2">
                    ISMP High-Alert Medications Active ({safetyAnalysis.highAlertDrugs.length})
                  </h5>
                  <div className="flex flex-wrap gap-1.5">
                    {safetyAnalysis.highAlertDrugs.map((had, idx) => (
                      <span key={idx} dir="ltr" className="text-[11px] font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums font-bold px-2.5 py-1 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface,#ffffff)] text-purple-700 border border-purple-200">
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

      </>
      )}
      {alertStep === 1 && (
      <>
      {/* Multi-Drug Custom Interaction Checker */}
      <div className="bg-[var(--clinical-surface,#ffffff)] p-4 sm:p-6 rounded-[var(--clinical-radius-card,16px)] border border-[var(--clinical-border,#e3e0d8)] shadow-xs">
        <h3 className="font-[family-name:var(--clinical-font-display,serif)] text-sm sm:text-base font-bold text-[var(--clinical-text,#172b3a)] mb-1 flex items-center gap-2">
          <Search className="h-4 w-4 text-[var(--clinical-blue,#2456a6)] shrink-0" />
          {lang === "ar"
            ? "فاحص التداخلات الدوائية المتعددة (جدول البذور المحلي الأولي)"
            : "Multi-Drug Clinical Interaction Checker (Local Preliminary Seed Table)"}
        </h3>
        <p className="text-xs text-[var(--clinical-muted,#657786)] mb-4">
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
              className="w-full px-3.5 py-2.5 min-h-[44px] bg-[var(--clinical-surface-subtle,#f8fafb)]/50 border border-[var(--clinical-border,#e3e0d8)] rounded-[var(--clinical-radius-box,10px)] text-sm text-[var(--clinical-text,#172b3a)] focus:outline-none focus:ring-2 focus:ring-[var(--clinical-blue,#2456a6)]/20"
              required
            />
            {drug1 && (
              <button type="button" onClick={() => setDrug1("")} className="absolute right-2.5 top-3 text-[var(--clinical-muted,#657786)] hover:text-[var(--clinical-text,#172b3a)] p-1">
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
              className="w-full px-3.5 py-2.5 min-h-[44px] bg-[var(--clinical-surface-subtle,#f8fafb)]/50 border border-[var(--clinical-border,#e3e0d8)] rounded-[var(--clinical-radius-box,10px)] text-sm text-[var(--clinical-text,#172b3a)] focus:outline-none focus:ring-2 focus:ring-[var(--clinical-blue,#2456a6)]/20"
              required
            />
            {drug2 && (
              <button type="button" onClick={() => setDrug2("")} className="absolute right-2.5 top-3 text-[var(--clinical-muted,#657786)] hover:text-[var(--clinical-text,#172b3a)] p-1">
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
              className="w-full px-3.5 py-2.5 min-h-[44px] bg-[var(--clinical-surface-subtle,#f8fafb)]/50 border border-[var(--clinical-border,#e3e0d8)] rounded-[var(--clinical-radius-box,10px)] text-sm text-[var(--clinical-text,#172b3a)] focus:outline-none focus:ring-2 focus:ring-[var(--clinical-blue,#2456a6)]/20"
            />
            {drug3 && (
              <button type="button" onClick={() => setDrug3("")} className="absolute right-2.5 top-3 text-[var(--clinical-muted,#657786)] hover:text-[var(--clinical-text,#172b3a)] p-1">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="bg-[var(--clinical-blue,#2456a6)] text-white px-5 py-2.5 min-h-[44px] rounded-[var(--clinical-radius-box,10px)] text-sm font-bold hover:brightness-95 transition-colors cursor-pointer sm:col-span-2 md:col-span-1"
          >
            {lang === "ar" ? "فحص التداخلات" : "Check interactions"}
          </button>
        </form>

        {/* Quick Preset Chips — Horizontally scrollable on Android */}
        <div className="flex items-center gap-2 mt-3 overflow-x-auto no-scrollbar pb-1">
          <span className="text-xs text-[var(--clinical-muted,#657786)] shrink-0">{lang === "ar" ? "أمثلة سريعة:" : "Quick presets:"}</span>
          <button
            type="button"
            onClick={() => {
              setDrug1("Meropenem");
              setDrug2("Valproic Acid");
              setDrug3("");
              checkCustomInteractions(undefined, ["Meropenem", "Valproic Acid"]);
            }}
            className="text-xs px-2.5 py-1.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-danger-soft,#fff0ef)] text-[var(--clinical-danger,#a52a24)] dark:text-[var(--clinical-danger-soft,#fff0ef)] border border-[var(--clinical-danger,#a52a24)]/30 hover:brightness-95 transition-colors cursor-pointer shrink-0 font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums font-bold"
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
            className="text-xs px-2.5 py-1.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface-subtle,#f8fafb)] text-[var(--clinical-muted,#657786)] hover:bg-[var(--clinical-icon-box,#eaf0f8)] hover:text-[var(--clinical-blue,#2456a6)] transition-colors cursor-pointer shrink-0 font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums"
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
            className="text-xs px-2.5 py-1.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface-subtle,#f8fafb)] text-[var(--clinical-muted,#657786)] hover:bg-[var(--clinical-icon-box,#eaf0f8)] hover:text-[var(--clinical-blue,#2456a6)] transition-colors cursor-pointer shrink-0 font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums"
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
            className="text-xs px-2.5 py-1.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface-subtle,#f8fafb)] text-[var(--clinical-muted,#657786)] hover:bg-[var(--clinical-icon-box,#eaf0f8)] hover:text-[var(--clinical-blue,#2456a6)] transition-colors cursor-pointer shrink-0 font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums"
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
            className="text-xs px-2.5 py-1.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface-subtle,#f8fafb)] text-[var(--clinical-muted,#657786)] hover:bg-[var(--clinical-icon-box,#eaf0f8)] hover:text-[var(--clinical-blue,#2456a6)] transition-colors cursor-pointer shrink-0 font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums"
            dir="ltr"
          >
            Lisinopril + ARNI (36h Washout)
          </button>
        </div>

        {interactionResult && (
          <div className="mt-5 space-y-3">
            {/* H6: educational-draft disclaimer — these are preliminary
                reference results, not a clinical decision. */}
            <p className="rounded-[var(--clinical-radius-box,10px)] border border-[var(--clinical-border,#e3e0d8)] bg-[var(--clinical-warning-soft,#fff5db)] px-3 py-2 text-[11px] leading-relaxed text-[var(--clinical-warning,#805600)] dark:text-[var(--clinical-amber,#d9a441)]">
              {lang === 'ar'
                ? 'محتوى تعليمي أولي — تحقق من المرجع المرخّص قبل الاعتماد السريري.'
                : 'Preliminary educational content — verify in a licensed reference before clinical use.'}
            </p>
            {interactionResult.map((res, idx) => (
              <div
                key={idx}
                className={`p-4 rounded-[var(--clinical-radius-box,10px)] border ${
                  res.severity === "Contraindicated" || res.severity === "Major"
                    ? "bg-[var(--clinical-danger-soft,#fff0ef)]/70 border-[var(--clinical-danger,#a52a24)]/30"
                    : res.severity === "Moderate"
                    ? "bg-[var(--clinical-warning-soft,#fff5db)] border-[var(--clinical-border,#e3e0d8)]"
                    : res.severity === "Unknown"
                    ? "bg-[var(--clinical-warning-soft,#fff5db)] border-[var(--clinical-amber,#d9a441)]"
                    : "bg-[var(--clinical-icon-box,#eaf0f8)]/70 border-[var(--clinical-border,#e3e0d8)]"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex flex-wrap items-center gap-2" dir="ltr">
                    <span className={`text-[10px] font-bold  px-2.5 py-0.5 rounded-[var(--clinical-radius-box,10px)] ${
                      res.severity === "Contraindicated" || res.severity === "Major"
                        ? "bg-[var(--clinical-danger,#a52a24)] text-white"
                        : res.severity === "Moderate"
                        ? "bg-[var(--clinical-amber,#d9a441)] text-white"
                        : res.severity === "Unknown"
                        ? "bg-[var(--clinical-warning,#805600)] text-white"
                        : "bg-[var(--clinical-blue,#2456a6)] text-white"
                    }`}>
                      {res.severity === "Unknown"
                        ? (lang === "ar" ? "غير معروف — لا يعني آمنًا" : "Unknown — not safe")
                        : res.severity}
                    </span>
                    <h4 className="font-[family-name:var(--clinical-font-display,serif)] font-bold text-[var(--clinical-text,#172b3a)] text-xs sm:text-sm">{res.pair}</h4>
                    {res.rating && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[var(--clinical-surface,#ffffff)] text-[var(--clinical-blue,#2456a6)] border border-[var(--clinical-border,#e3e0d8)]">
                        {res.source === "stockley-2015" ? "" : "Local table rating: "}{res.rating}
                      </span>
                    )}
                  </div>
                  {res.referenceSource && (
                    <span dir="ltr" className="text-[10px] font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums text-[var(--clinical-muted,#657786)]">
                      {res.referenceSource}
                    </span>
                  )}
                </div>
                {res.severity === "Unknown" && (
                  <p
                    role="alert"
                    className="mb-2 flex items-start gap-2 rounded-[var(--clinical-radius-box,10px)] border border-[var(--clinical-amber,#d9a441)] bg-[var(--clinical-surface,#ffffff)]/80 px-3 py-2 text-xs font-bold leading-relaxed text-[var(--clinical-warning,#805600)]"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      {res.warning ??
                        (lang === "ar"
                          ? "تحذير: «غير معروف» لا يعني «آمن» — تحقق في مرجع تداخلات حديث ومرخّص قبل القرار السريري."
                          : "Warning: “Unknown” does not mean “safe” — Verify in a current licensed interaction reference before any clinical decision.")}
                    </span>
                  </p>
                )}
                <p className="text-xs text-[var(--clinical-text,#172b3a)] mb-2 leading-relaxed">
                  <strong className="text-[var(--clinical-text,#172b3a)]">
                    {res.severity === "Unknown"
                      ? (lang === "ar" ? "سبب عدم الحسم: " : "Why this is unresolved: ")
                      : (lang === "ar" ? "الآلية (Mechanism): " : "Mechanism: ")}
                  </strong>
                  {res.mechanism}
                </p>
                <p className="text-xs text-[var(--clinical-text,#172b3a)] leading-relaxed">
                  <strong className="text-[var(--clinical-blue,#2456a6)]">
                    {res.severity === "Unknown"
                      ? (lang === "ar" ? "الإجراء المطلوب: " : "Required action: ")
                      : res.source === "stockley-2015"
                      ? (lang === "ar" ? "التدبير السريري: " : "Clinical Management: ")
                      : (lang === "ar" ? "التدبير السريري (جدول البذور المحلي): " : "Local Table Clinical Management: ")}
                  </strong>
                  {res.management}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      </>
      )}
      {alertStep === 2 && (
      <>
      {/* Local Preliminary Drug-Interaction Seed Table Browser */}
      <div className="bg-[var(--clinical-surface,#ffffff)] p-4 sm:p-6 rounded-[var(--clinical-radius-card,16px)] border border-[var(--clinical-border,#e3e0d8)] shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-[var(--clinical-divider,#e2e2dc)]">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <Database className="w-4 h-4 text-[var(--clinical-blue,#2456a6)]" />
              <h3 className="font-[family-name:var(--clinical-font-display,serif)] text-sm sm:text-base font-bold text-[var(--clinical-text,#172b3a)]">
                {lang === "ar"
                  ? "جدول البذور المحلي الأولي للتداخلات الدوائية (14 سجلاً)"
                  : "Local Preliminary Drug-Interaction Seed Table (14 entries)"}
              </h3>
            </div>
            <p className="text-xs text-[var(--clinical-muted,#657786)] mt-0.5">
              {lang === "ar"
                ? "استعرض وابحث في السجلات التعليمية الموجزة في جدول البذور المحلي — هذا الجدول ليس مرجع Stockley’s الكامل؛ تحقق من أي زوج غير مدرج في مرجع مرخّص."
                : "Search and filter the concise educational entries in the local seed table — this table is not the full Stockley’s reference; verify any unlisted pair in a licensed reference."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-[var(--clinical-muted,#657786)] absolute left-3 top-3" />
              <input
                type="text"
                dir="ltr"
                value={stockleySearch}
                onChange={(e) => setStockleySearch(e.target.value)}
                placeholder="Search local seed table (e.g. Warfarin, CYP3A4, QTc)..."
                className="w-full pl-8 pr-3 py-2 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface-subtle,#f8fafb)] border border-[var(--clinical-border,#e3e0d8)] text-xs"
              />
            </div>
            <div className="flex items-center gap-1">
              {["All", "Contraindicated", "Major", "Moderate"].map((sev) => (
                <button
                  key={sev}
                  type="button"
                  onClick={() => setStockleySeverityFilter(sev)}
                  className={`px-2.5 py-1.5 rounded-[var(--clinical-radius-box,10px)] text-[11px] font-bold transition cursor-pointer ${
                    stockleySeverityFilter === sev
                      ? "bg-[var(--clinical-blue,#2456a6)] text-white"
                      : "bg-[var(--clinical-surface-subtle,#f8fafb)] text-[var(--clinical-muted,#657786)] hover:bg-[var(--clinical-divider,#e2e2dc)]"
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
              className={`p-3.5 rounded-[var(--clinical-radius-box,10px)] border flex flex-col justify-between gap-2.5 ${
                item.severity === "Contraindicated"
                  ? "bg-[var(--clinical-danger-soft,#fff0ef)]/50 border-[var(--clinical-danger,#a52a24)]/30"
                  : item.severity === "Major"
                  ? "bg-[var(--clinical-warning-soft,#fff5db)]/40 border-[var(--clinical-border,#e3e0d8)]"
                  : "bg-[var(--clinical-surface-subtle,#f8fafb)]/50 border-[var(--clinical-border,#e3e0d8)]"
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2" dir="ltr">
                  <span
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded ${
                      item.severity === "Contraindicated"
                        ? "bg-[var(--clinical-danger,#a52a24)] text-white"
                        : item.severity === "Major"
                        ? "bg-[var(--clinical-amber,#d9a441)] text-white"
                        : "bg-[var(--clinical-blue,#2456a6)] text-white"
                    }`}
                  >
                    {item.severity}
                  </span>
                  {item.stockleyRating && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[var(--clinical-surface,#ffffff)] text-[var(--clinical-text,#172b3a)] border border-[var(--clinical-border,#e3e0d8)]">
                      {item.stockleyRating}
                    </span>
                  )}
                </div>

                <div dir="ltr" className="font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums font-extrabold text-xs sm:text-sm text-[var(--clinical-text,#172b3a)]">
                  {item.drugA} <span className="text-[var(--clinical-danger,#a52a24)]">+</span> {item.drugB}
                </div>

                <p dir="ltr" className="text-[11px] text-[var(--clinical-muted,#657786)] leading-relaxed">
                  <strong>Mechanism:</strong> {item.mechanism}
                </p>
                <p dir="ltr" className="text-[11px] text-[var(--clinical-text,#172b3a)] leading-relaxed">
                  <strong className="text-[var(--clinical-danger,#a52a24)]">Clinical Effect:</strong> {item.clinicalEffect}
                </p>
                <div
                  dir="ltr"
                  className="p-2 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface,#ffffff)]/90 border border-[var(--clinical-border,#e3e0d8)]/70 text-[11px] text-[var(--clinical-text,#172b3a)]"
                >
                  <strong className="text-[var(--clinical-blue,#2456a6)]">Recommended action:</strong> {item.actionRequired}
                </div>
              </div>

              <div className="pt-2 border-t border-[var(--clinical-border,#e3e0d8)]/60 flex items-center justify-between gap-2 text-[10px]" dir="ltr">
                <span className="font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums text-[var(--clinical-muted,#657786)] truncate">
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
                      // Jump to the checker step so the result is visible.
                      setAlertStep(1);
                    }}
                    className="px-2 py-1 rounded bg-[var(--clinical-divider,#e2e2dc)] hover:bg-[var(--clinical-blue,#2456a6)] hover:text-white font-bold transition cursor-pointer"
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
                      className="px-2 py-1 rounded bg-[var(--clinical-blue,#2456a6)] hover:brightness-95 text-white font-bold transition cursor-pointer"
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
      </>
      )}

      <StepperNav
        current={alertStep}
        total={3}
        onBack={() => setAlertStep(step => Math.max(step - 1, 0))}
        onNext={() => setAlertStep(step => Math.min(step + 1, 2))}
        lang={lang}
      />
    </div>
  );
}
