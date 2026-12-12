import React, { useRef, useState } from "react";
import { Filter, X, Wand2 } from "lucide-react";
import { Stepper, StepperNav } from "../ui/stepper";
import { ClinicalIntervention, InterventionStatus, Patient, DRPType, Language, buildClinicalIntervention } from "../../types/clinical";
import { validateInterventionSave } from "../../lib/clinical";
import { EVIDENCE_LEVELS } from "../../lib/clinical-engine";
import { getSessionClinician } from "../../lib/localAuth";
import { auditClinicalAction } from "../../lib/handover";
import { ACCP_2026_CHAPTERS } from "../../lib/clinicalReferences";
import { InterventionWorkspaceHeader } from "./InterventionWorkspaceHeader";
import { InterventionCard } from "./InterventionCard";
import { printOrSaveClinicalPdf, shareClinicalFile } from "../../lib/androidPermissions";

interface DocumentationPanelProps {
  interventions: ClinicalIntervention[];
  patients: Patient[];
  onAddIntervention: (intervention: ClinicalIntervention) => void;
  onUpdateStatus: (id: string, status: InterventionStatus, feedback?: string) => void;
  lang: Language;
  onOpenLocalReference?: (uri: string) => void;
}

const SOAP_TEMPLATES: {
  id: string;
  labelAr: string;
  labelEn: string;
  drpType: DRPType;
  severity: "high" | "medium" | "low";
  medicationInvolved: string;
  clinicalIssue: string;
  proposedRecommendation: string;
  rationale: string;
  costImpactEstimatedSAR: number;
  referenceChapterUrl: string;
}[] = [
  {
    id: "vanco-tdm",
    labelAr: "Vancomycin AUC24/MIC TDM Adjustment",
    labelEn: "Vancomycin AUC24/MIC TDM Adjustment",
    drpType: "therapeutic_drug_monitoring",
    severity: "high",
    medicationInvolved: "Vancomycin (فانكومايسين)",
    clinicalIssue: "S/O: المريض يتلقى Vancomycin IV لعلاج MRSA Bacteremia مع ارتفاع SCr وانخفاض CrCl < 30 mL/min. قيمة Trough / AUC24 المحسوبة تتجاوز 600 mg·h/L.",
    proposedRecommendation: "P: إيقاف الجرعة القادمة مؤقتاً (Hold next dose)، ثم تعديل الـ Maintenance Regimen إلى 1000 mg IV q24h مع إعادة قياس Bayesian AUC24/MIC (Target: 400–600 mg·h/L) ومراقبة SCr يومياً.",
    rationale: "A: Supratherapeutic Vancomycin exposure يرفع خطر Synergistic Acute Kidney Injury (AKI) وفق إرشادات ASHP/IDSA Vancomycin TDM Guidelines & DiPiro 13th Ed.",
    costImpactEstimatedSAR: 1450,
    referenceChapterUrl: "local://ref/chapter/accp-2026-v2-c7"
  },
  {
    id: "renal-mero",
    labelAr: "Meropenem Renal Dosing & Extended Infusion",
    labelEn: "Meropenem Renal Dosing & Extended Infusion",
    drpType: "renal_dose_adjustment",
    severity: "high",
    medicationInvolved: "Meropenem (ميروبينيم)",
    clinicalIssue: "S/O: مريض Septic Shock & AKI (CrCl ~24 mL/min) موصوف له Meropenem 1000 mg IV q8h (Full Unadjusted Dose).",
    proposedRecommendation: "P: تعديل الجرعة الكلوية إلى Meropenem 1000 mg IV q12h عبر 3-hour Extended Infusion مع تقييم Antimicrobial De-escalation فور صدور نتائج المزارع.",
    rationale: "A: يُطرح Meropenem عبر الكلى؛ عدم تعديل الـ Dosing Interval عند CrCl < 25 mL/min يرفع خطر تراكم الدواء والـ CNS Neurotoxicity/Seizures مع الحفاظ على %fT>MIC عبر الـ Extended Infusion.",
    costImpactEstimatedSAR: 980,
    referenceChapterUrl: "local://ref/chapter/dipiro-13-sepsis-aki-pk"
  },
  {
    id: "gdmt-washout",
    labelAr: "HFrEF GDMT: ACEi to ARNI 36-Hour Washout",
    labelEn: "HFrEF GDMT: ACEi to ARNI 36-Hour Washout",
    drpType: "drug_interaction",
    severity: "high",
    medicationInvolved: "Sacubitril/Valsartan (Entresto) + Enalapril",
    clinicalIssue: "S/O: مريض HFrEF (LVEF 25%) تقرر تحويله من Enalapril إلى Sacubitril/Valsartan (ARNI) لتحسين الـ 4 Pillars of GDMT.",
    proposedRecommendation: "P: إيقاف Enalapril فوراً والانتظار فترة 36-hour Washout Period إلزامية قبل إعطاء أول جرعة من Sacubitril/Valsartan 24/26 mg PO BID، مع مراقبة K+ و SCr وضغط الدم (SBP).",
    rationale: "A: التثبيط المزدوج لـ Neprilysin و ACE يسبب تراكماً حاداً للـ Bradykinin ويرفع خطر Life-Threatening Angioedema (ACCP 2026 Cardiology Guidelines).",
    costImpactEstimatedSAR: 2100,
    referenceChapterUrl: "local://ref/chapter/dipiro-13-hf-cardiorenal"
  }
];

export function DocumentationPanel({
  interventions,
  patients,
  onAddIntervention,
  onUpdateStatus,
  lang,
  onOpenLocalReference
}: DocumentationPanelProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [filterStatus, setFilterStatus] = useState<"all" | InterventionStatus>("all");

  // H6 (D5 tightened): nothing is pre-selected. The pharmacist must choose
  // a patient, a traceable reference, an evidence level and (for
  // high-severity work) confirm they verified the original source before
  // the evidence gate lets the intervention save.
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [drpType, setDrpType] = useState<DRPType>("renal_dose_adjustment");
  const [severity, setSeverity] = useState<"high" | "medium" | "low">("high");
  const [medicationInvolved, setMedicationInvolved] = useState("");
  const [clinicalIssue, setClinicalIssue] = useState("");
  const [proposedRecommendation, setProposedRecommendation] = useState("");
  const [rationale, setRationale] = useState("");
  const [costImpact, setCostImpact] = useState(950);
  const [selectedRefUrl, setSelectedRefUrl] = useState<string>("");
  const [evidenceLevel, setEvidenceLevel] = useState<string>("");
  const [sourceVerified, setSourceVerified] = useState<boolean>(false);
  const [insufficientEvidenceAcknowledged, setInsufficientEvidenceAcknowledged] = useState<boolean>(false);
  const [gateError, setGateError] = useState<string | null>(null);
  // H1: shown when a write is refused because there is no authenticated session.
  const [authError, setAuthError] = useState<string | null>(null);
  // Redesign: the SOAP form is a stepped flow (one task per screen). The
  // form state and validation stay exactly as before — only the
  // presentation is stepped. Step 0: patient & classification (+ templates).
  // Step 1: SOAP note fields. Step 2: reference + review & save.
  const [formStep, setFormStep] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);

  const openModal = () => {
    setFormStep(0);
    setIsModalOpen(true);
  };

  /** Advance one step, running native validation for the visible step only
   * (inactive steps are unmounted, so their required fields are not
   * validated until the user reaches them). */
  const goNextStep = () => {
    if (formRef.current && !formRef.current.reportValidity()) return;
    setFormStep(step => Math.min(step + 1, 2));
  };

  const applyTemplate = (tplId: string) => {
    const tpl = SOAP_TEMPLATES.find(item => item.id === tplId);
    if (!tpl) return;
    setDrpType(tpl.drpType);
    setSeverity(tpl.severity);
    setMedicationInvolved(tpl.medicationInvolved);
    setClinicalIssue(tpl.clinicalIssue);
    setProposedRecommendation(tpl.proposedRecommendation);
    setRationale(tpl.rationale);
    setCostImpact(tpl.costImpactEstimatedSAR);
    setSelectedRefUrl(tpl.referenceChapterUrl);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    // H1 (Model A): the intervention is attributed to the session clinician.
    // Refuse the write when there is no session — never fall back to a
    // hardcoded name or to the patient's recorded pharmacist display field.
    const clinician = getSessionClinician();
    if (!clinician) {
      setAuthError(
        lang === 'ar'
          ? 'تعذّر حفظ التدخل: لا توجد جلسة مسجّل دخول. سجّل الدخول بحسابك أولاً ثم أعد المحاولة.'
          : 'Could not save the intervention: no signed-in session. Sign in with your account first, then try again.'
      );
      return;
    }
    // H6 (D5 tightened): the pharmacist must choose a patient explicitly —
    // never fall back to the first patient or a hardcoded placeholder ID —
    // and the evidence gate must pass before anything is written.
    const pt = patients.find(p => p.id === selectedPatientId);
    const refusal = validateInterventionSave({
      patientSelected: !!pt,
      sourceUrl: selectedRefUrl || undefined,
      evidenceLevel: evidenceLevel || undefined,
      severity,
      insufficientEvidenceAcknowledged,
      originalSourceVerified: sourceVerified
    });
    if (refusal === 'missing-patient') {
      setGateError(
        lang === 'ar'
          ? 'اختر المريض أولاً قبل حفظ التدخل.'
          : 'Select the patient first before saving the intervention.'
      );
      return;
    }
    if (refusal === 'gate-refused') {
      setGateError(
        severity === 'high'
          ? lang === 'ar'
            ? 'بوابة الأدلة: توصية عالية الخطورة تتطلب مصدرًا موثوقًا قابلًا للتتبع + مستوى دليل، مع تأكيد أنك تحققت من المصدر الأصلي. الإقرار بعدم كفاية الأدلة لا يكفي لتوصية عالية الخطورة.'
            : 'Evidence gate: a high-severity recommendation requires a traceable source + evidence level, and confirmation that you verified the original source. Acknowledging insufficient evidence does not finalize high-severity work.'
          : lang === 'ar'
            ? 'بوابة الأدلة: أرفق مصدرًا موثوقًا قابلًا للتتبع + مستوى دليل، أو أقرّ صراحةً بعدم كفاية الأدلة.'
            : 'Evidence gate: provide a traceable source + evidence level, or explicitly acknowledge insufficient evidence.'
      );
      return;
    }
    setGateError(null);
    const matchedChapter = ACCP_2026_CHAPTERS.find(c => c.sourceUrl === selectedRefUrl);
    const newItem = buildClinicalIntervention(
      {
        patientId: pt!.id,
        patientName: lang === 'ar' ? pt!.name : pt!.nameEn,
        mrn: pt!.mrn,
        ward: pt!.ward,
        date: new Date().toISOString().split('T')[0],
        drpType,
        medicationInvolved,
        clinicalIssue,
        proposedRecommendation,
        rationale,
        severity,
        physician: pt!.attendingPhysician || "Attending Physician",
        status: "pending",
        costImpactEstimatedSAR: costImpact,
        referenceTitle: matchedChapter
          ? `${matchedChapter.title} (${matchedChapter.pages})`
          : undefined,
        referenceSourceUrl: selectedRefUrl || undefined,
        evidenceLevel: evidenceLevel || undefined,
        sourceVerified,
      },
      clinician
    );
    onAddIntervention(newItem);
    auditClinicalAction(
      // Audit by patient ID only (H1 review — audit names): the audit log
      // survives sign-out in localStorage, so a patient NAME or MRN in
      // this text would be readable by the next user on a shared device.
      `توثيق تدخل صيدلاني إكلينيكي جديد للمريض (ID: ${newItem.patientId}) — ${newItem.drpType} / ${newItem.medicationInvolved}.`,
      `Documented a new clinical pharmacy intervention for patient (ID: ${newItem.patientId}) — ${newItem.drpType} / ${newItem.medicationInvolved}.`
    );
    setAuthError(null);
    setGateError(null);
    setIsModalOpen(false);
    setFormStep(0);
    setMedicationInvolved("");
    setClinicalIssue("");
    setProposedRecommendation("");
    setRationale("");
    // H6: the evidence inputs reset with the form — the next intervention
    // starts with no pre-selected patient, reference or verification.
    setSelectedPatientId("");
    setSelectedRefUrl("");
    setEvidenceLevel("");
    setSourceVerified(false);
    setInsufficientEvidenceAcknowledged(false);
  };

  // H1: status changes are attributed clinical actions too. The change is
  // refused without a session, and every accepted change writes an audit
  // entry. (Note: `updatedAt` on the stored item cannot be stamped through
  // the current `onUpdateStatus(id, status, feedback)` callback signature —
  // that needs the App-level handler; see the H1 handover report.)
  const handleUpdateStatus = (id: string, status: InterventionStatus, feedback?: string) => {
    const clinician = getSessionClinician();
    if (!clinician) {
      setAuthError(
        lang === 'ar'
          ? 'تعذّر تغيير حالة التدخل: لا توجد جلسة مسجّل دخول. سجّل الدخول بحسابك أولاً.'
          : 'Could not change the intervention status: no signed-in session. Sign in with your account first.'
      );
      return;
    }
    const item = interventions.find(i => i.id === id);
    onUpdateStatus(id, status, feedback);
    auditClinicalAction(
      // Audit by patient ID only (H1 review — audit names): the audit log
      // survives sign-out in localStorage, so a patient NAME or MRN in
      // this text would be readable by the next user on a shared device.
      `تغيير حالة التدخل السريري للمريض (ID: ${item?.patientId ?? id}) إلى ${status}.`,
      `Changed the clinical intervention status for patient (ID: ${item?.patientId ?? id}) to ${status}.`
    );
  };

  const filteredList = interventions.filter(item => {
    if (filterStatus === "all") return true;
    return item.status === filterStatus;
  });

  const getDrpLabel = (drp: DRPType) => {
    switch (drp) {
      case "renal_dose_adjustment":
        return "Renal Dose Adjustment (تعديل جرعة كلوية)";
      case "therapeutic_drug_monitoring":
        return "PK / TDM Consult (مراقبة علاجية TDM)";
      case "drug_interaction":
        return "Drug-Drug Interaction (تداخل دوائي)";
      case "adverse_drug_reaction":
        return "ADR / Contraindication (تفاعل ضار / مضاد استطباب)";
      case "dosage_too_high":
        return "Supratherapeutic Dose (جرعة زائدة)";
      case "dosage_too_low":
        return "Subtherapeutic Dose (جرعة دون علاجية)";
      case "needs_additional_drug":
        return "Needs Additional Therapy / GDMT";
      case "unnecessary_drug":
        return "Unnecessary Drug Therapy (دواء غير مستطب)";
      default:
        return drp;
    }
  };

  return (
    <div className="space-y-8">
      <InterventionWorkspaceHeader
        lang={lang}
        interventions={interventions}
        onNew={() => openModal()}
        onShare={() => {
          const md = [
            `# Clinical Pharmacist SOAP Interventions Log`,
            ...filteredList.map((it, i) => `## ${i + 1}. ${it.patientName} (${it.mrn}) — ${it.medicationInvolved}\n- **DRP:** ${it.drpType} (${it.severity.toUpperCase()})\n- **Issue (S/O):** ${it.clinicalIssue}\n- **Rationale (A):** ${it.rationale}\n- **Plan (P):** ${it.proposedRecommendation}`)
          ].join('\n\n');
          void shareClinicalFile({ filename: 'ClinPharm-SOAP-Interventions-Log.md', title: 'ClinPharm Hospital — SOAP Interventions Log', content: md });
        }}
      />

      {authError && (
        <div role="alert" className="rounded-[var(--clinical-radius-box,10px)] border border-[var(--clinical-danger)]/30 bg-[var(--clinical-danger-soft,#fff0ef)] px-3.5 py-2.5 text-xs font-semibold text-[var(--clinical-danger,#a52a24)] dark:text-[var(--clinical-danger-soft,#fff0ef)]">
          {authError}
        </div>
      )}

      {/* Android Bottom-Sheet Modal for SOAP Note Creation */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[var(--clinical-navy,#173b57)]/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-[var(--clinical-surface,#ffffff)] w-full sm:max-w-2xl rounded-t-[var(--clinical-radius-card,16px)] sm:rounded-[var(--clinical-radius-card,16px)] shadow-2xl border-t sm:border border-[var(--clinical-border,#e3e0d8)] overflow-hidden max-h-[92dvh] flex flex-col animate-in slide-in-from-bottom sm:zoom-in-95 duration-200">
            <div className="sm:hidden flex justify-center pt-2.5 pb-1 bg-[var(--clinical-surface-subtle,#f8fafb)]/50">
              <div className="w-10 h-1.5 rounded-full bg-[var(--clinical-divider,#e2e2dc)]" />
            </div>
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--clinical-divider,#e2e2dc)] bg-[var(--clinical-surface-subtle,#f8fafb)]/50 shrink-0">
              <h3 className="font-[family-name:var(--clinical-font-display,serif)] font-bold text-[var(--clinical-text,#172b3a)] text-sm sm:text-base">
                {lang === 'ar' ? 'توثيق تدخل صيدلاني إكلينيكي (New DRP & SOAP Note)' : 'Document Clinical Pharmacist Intervention (SOAP)'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-[var(--clinical-muted,#657786)] hover:text-[var(--clinical-text,#172b3a)] dark:hover:text-[var(--clinical-band-sub,#c8d6e2)] p-1.5 rounded-full">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form ref={formRef} onSubmit={handleAdd} className="p-4 sm:p-6 space-y-4 overflow-y-auto">
              <Stepper
                steps={[
                  { id: 'classify', labelAr: 'المريض والتصنيف', labelEn: 'Patient & classification' },
                  { id: 'soap', labelAr: 'ملاحظة SOAP', labelEn: 'SOAP note' },
                  { id: 'review', labelAr: 'المرجع والمراجعة', labelEn: 'Reference & review' }
                ]}
                current={formStep}
                onStepChange={setFormStep}
                lang={lang}
              />
              {formStep === 0 && (
              <>
              {/* Quick Smart Templates */}
              <div className="p-3.5 bg-[var(--clinical-icon-box,#eaf0f8)] rounded-[var(--clinical-radius-box,10px)] border border-[var(--clinical-border,#e3e0d8)]">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--clinical-blue,#2456a6)] mb-2">
                  <Wand2 className="h-3.5 w-3.5" />
                  {lang === 'ar' ? 'قوالب SOAP سريرية جاهزة (Smart Clinical Templates):' : 'Smart Clinical SOAP Templates:'}
                </div>
                <div className="flex flex-wrap gap-2">
                  {SOAP_TEMPLATES.map(tpl => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => applyTemplate(tpl.id)}
                      className="text-xs px-2.5 py-1.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface,#ffffff)] border border-[var(--clinical-border,#e3e0d8)] text-[var(--clinical-blue,#2456a6)] hover:brightness-95 transition-colors cursor-pointer font-medium"
                      dir="ltr"
                    >
                      {lang === 'ar' ? tpl.labelAr : tpl.labelEn}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                <div>
                  <label className="block text-xs font-bold text-[var(--clinical-text,#172b3a)] mb-1.5">
                    {lang === 'ar' ? 'المريض (Inpatient)' : 'Patient'}
                  </label>
                  <select
                    value={selectedPatientId}
                    onChange={(e) => setSelectedPatientId(e.target.value)}
                    className="w-full px-3.5 py-2.5 min-h-[44px] bg-[var(--clinical-surface-subtle,#f8fafb)] border border-[var(--clinical-border,#e3e0d8)] rounded-[var(--clinical-radius-box,10px)] text-sm text-[var(--clinical-text,#172b3a)]"
                  >
                    <option value="">
                      {lang === 'ar' ? '— اختر المريض —' : '— Select a patient —'}
                    </option>
                    {patients.map(pt => (
                      <option key={pt.id} value={pt.id}>
                        {lang === 'ar' ? pt.name : pt.nameEn} ({pt.ward})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[var(--clinical-text,#172b3a)] mb-1.5">
                    {lang === 'ar' ? 'تصنيف المشكلة (DRP Category)' : 'DRP Category'}
                  </label>
                  <select
                    value={drpType}
                    onChange={e => setDrpType(e.target.value as DRPType)}
                    className="w-full px-3.5 py-2.5 min-h-[44px] bg-[var(--clinical-surface-subtle,#f8fafb)] border border-[var(--clinical-border,#e3e0d8)] rounded-[var(--clinical-radius-box,10px)] text-sm text-[var(--clinical-text,#172b3a)]"
                  >
                    <option value="renal_dose_adjustment">Renal Dose Adjustment</option>
                    <option value="therapeutic_drug_monitoring">PK / TDM Consult</option>
                    <option value="drug_interaction">Drug-Drug Interaction (DDI)</option>
                    <option value="adverse_drug_reaction">ADR / Contraindication</option>
                    <option value="dosage_too_high">Dosage Too High</option>
                    <option value="dosage_too_low">Dosage Too Low</option>
                    <option value="needs_additional_drug">Needs Additional Drug (GDMT)</option>
                    <option value="unnecessary_drug">Unnecessary Drug</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[var(--clinical-text,#172b3a)] mb-1.5">
                    {lang === 'ar' ? 'مستوى الخطورة (Severity)' : 'Clinical Severity'}
                  </label>
                  <select
                    value={severity}
                    onChange={e => setSeverity(e.target.value as "high" | "medium" | "low")}
                    className="w-full px-3.5 py-2.5 min-h-[44px] bg-[var(--clinical-surface-subtle,#f8fafb)] border border-[var(--clinical-border,#e3e0d8)] rounded-[var(--clinical-radius-box,10px)] text-sm text-[var(--clinical-text,#172b3a)]"
                  >
                    <option value="high">High Impact (حرج / عالي)</option>
                    <option value="medium">Medium Impact (متوسط)</option>
                    <option value="low">Low Impact (منخفض)</option>
                  </select>
                </div>
              </div>
              </>
              )}
              {formStep === 1 && (
              <>
              <div>
                <label className="block text-xs font-bold text-[var(--clinical-text,#172b3a)] mb-1.5">
                  {lang === 'ar' ? 'الدواء المعني (Medication Involved)' : 'Medication Involved'}
                </label>
                <input
                  required
                  type="text"
                  dir="ltr"
                  placeholder="e.g., Vancomycin 1g IV q12h / Meropenem"
                  value={medicationInvolved}
                  onChange={e => setMedicationInvolved(e.target.value)}
                  className="w-full px-3.5 py-2.5 min-h-[44px] bg-[var(--clinical-surface-subtle,#f8fafb)] border border-[var(--clinical-border,#e3e0d8)] rounded-[var(--clinical-radius-box,10px)] text-sm text-[var(--clinical-text,#172b3a)]"
                />
              </div>
              
              <div className="space-y-3 pt-2 border-t border-[var(--clinical-divider,#e2e2dc)]">
                <div>
                  <label className="block text-xs font-bold text-[var(--clinical-blue,#2456a6)]  mb-1">
                    {lang === 'ar' ? 'S & O — المعطيات السريرية والمخبرية (Subjective & Objective Clinical Issue)' : 'S & O — Clinical Issue & Labs'}
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={clinicalIssue}
                    onChange={e => setClinicalIssue(e.target.value)}
                    className="w-full px-3.5 py-2 bg-[var(--clinical-surface-subtle,#f8fafb)] border border-[var(--clinical-border,#e3e0d8)] rounded-[var(--clinical-radius-box,10px)] text-sm text-[var(--clinical-text,#172b3a)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[var(--clinical-warning,#805600)]  mb-1">
                    {lang === 'ar' ? 'A — التقييم السريري والمرجعية (Assessment & Evidence Rationale)' : 'A — Clinical Assessment & Rationale'}
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={rationale}
                    onChange={e => setRationale(e.target.value)}
                    className="w-full px-3.5 py-2 bg-[var(--clinical-surface-subtle,#f8fafb)] border border-[var(--clinical-border,#e3e0d8)] rounded-[var(--clinical-radius-box,10px)] text-sm text-[var(--clinical-text,#172b3a)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[var(--clinical-blue,#2456a6)]  mb-1">
                    {lang === 'ar' ? 'P — الخطة العلاجية المقترحة وتوصية الصيدلي (Plan & Proposed Recommendation)' : 'P — Proposed Pharmacotherapy Plan'}
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={proposedRecommendation}
                    onChange={e => setProposedRecommendation(e.target.value)}
                    className="w-full px-3.5 py-2 bg-[var(--clinical-surface-subtle,#f8fafb)] border border-[var(--clinical-border,#e3e0d8)] rounded-[var(--clinical-radius-box,10px)] text-sm text-[var(--clinical-text,#172b3a)]"
                  />
                </div>
              </div>
              </>
              )}
              {formStep === 2 && (
              <>
              <div className="space-y-3 pt-2 border-t border-[var(--clinical-divider,#e2e2dc)]">
                <div>
                  <label className="block text-xs font-bold text-[var(--clinical-text,#172b3a)] mb-1.5">
                    {lang === 'ar'
                      ? 'المرجع المرتبط من قاعدة بيانات التطبيق المحلية (Linked Local Reference Chapter)'
                      : 'Linked In-App Local Reference Chapter'}
                  </label>
                  <select
                    value={selectedRefUrl}
                    onChange={e => setSelectedRefUrl(e.target.value)}
                    className="w-full px-3.5 py-2.5 min-h-[44px] bg-[var(--clinical-surface-subtle,#f8fafb)] border border-[var(--clinical-border,#e3e0d8)] rounded-[var(--clinical-radius-box,10px)] text-xs sm:text-sm text-[var(--clinical-text,#172b3a)]"
                    dir="ltr"
                  >
                    <option value="">
                      {lang === 'ar' ? '— اختر المرجع —' : '— Select a reference —'}
                    </option>
                    {ACCP_2026_CHAPTERS.map(ch => (
                      <option key={ch.id} value={ch.sourceUrl}>
                        {ch.title} ({ch.pages}) — {ch.sourceUrl}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* H6 (D5 tightened): evidence gate inputs — the save is refused
                  without a traceable source + evidence level (or, for
                  non-high-severity work, an explicit "insufficient evidence"
                  acknowledgement), and for high-severity work the pharmacist
                  must confirm they verified the original source. */}
              <div className="space-y-3 pt-2 border-t border-[var(--clinical-divider,#e2e2dc)]">
                <div>
                  <label className="block text-xs font-bold text-[var(--clinical-text,#172b3a)] mb-1.5">
                    {lang === 'ar' ? 'مستوى الدليل (Evidence Level)' : 'Evidence Level'}
                  </label>
                  <select
                    value={evidenceLevel}
                    onChange={e => setEvidenceLevel(e.target.value)}
                    className="w-full px-3.5 py-2.5 min-h-[44px] bg-[var(--clinical-surface-subtle,#f8fafb)] border border-[var(--clinical-border,#e3e0d8)] rounded-[var(--clinical-radius-box,10px)] text-sm text-[var(--clinical-text,#172b3a)]"
                  >
                    <option value="">
                      {lang === 'ar' ? '— اختر مستوى الدليل —' : '— Select an evidence level —'}
                    </option>
                    {EVIDENCE_LEVELS.map(level => (
                      <option key={level} value={level}>
                        {level}
                      </option>
                    ))}
                  </select>
                </div>
                <label className="flex items-start gap-2 text-xs sm:text-sm text-[var(--clinical-text,#172b3a)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sourceVerified}
                    onChange={e => setSourceVerified(e.target.checked)}
                    className="mt-0.5 size-4 accent-[var(--clinical-blue,#2456a6)]"
                  />
                  <span>
                    {lang === 'ar'
                      ? 'تحققت من المصدر الأصلي لهذه التوصية (مطلوب للتوصيات عالية الخطورة)'
                      : 'I verified the original source for this recommendation (required for high-severity recommendations)'}
                  </span>
                </label>
                <label className="flex items-start gap-2 text-xs sm:text-sm text-[var(--clinical-text,#172b3a)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={insufficientEvidenceAcknowledged}
                    onChange={e => setInsufficientEvidenceAcknowledged(e.target.checked)}
                    className="mt-0.5 size-4 accent-[var(--clinical-amber,#d9a441)]"
                  />
                  <span>
                    {lang === 'ar'
                      ? 'أقرّ بأن الأدلة غير كافية لهذه التوصية (لا يكفي وحده لتوصية عالية الخطورة)'
                      : 'I acknowledge the evidence is insufficient for this recommendation (not sufficient on its own for high-severity work)'}
                  </span>
                </label>
                {gateError && (
                  <div role="alert" className="rounded-[var(--clinical-radius-box,10px)] border border-[var(--clinical-danger)]/30 bg-[var(--clinical-danger-soft,#fff0ef)] px-3.5 py-2.5 text-xs font-semibold text-[var(--clinical-danger,#a52a24)] dark:text-[var(--clinical-danger-soft,#fff0ef)]">
                    {gateError}
                  </div>
                )}
              </div>

              {/* Review before saving — read-only summary of the entered values. */}
              <div className="rounded-[var(--clinical-radius-box,10px)] border border-[var(--clinical-border,#e3e0d8)] bg-[var(--clinical-surface-subtle,#f8fafb)]/60 p-3.5 space-y-2 text-xs">
                <div className="font-extrabold text-[var(--clinical-text,#172b3a)]">
                  {lang === 'ar' ? 'مراجعة قبل الحفظ:' : 'Review before saving:'}
                </div>
                {([
                  [lang === 'ar' ? 'المريض' : 'Patient', (patients.find(p => p.id === selectedPatientId)?.name ?? '') + (patients.find(p => p.id === selectedPatientId) ? ` (${patients.find(p => p.id === selectedPatientId)!.ward})` : '')],
                  [lang === 'ar' ? 'التصنيف' : 'DRP', getDrpLabel(drpType)],
                  [lang === 'ar' ? 'الخطورة' : 'Severity', severity],
                  [lang === 'ar' ? 'الدواء' : 'Medication', medicationInvolved],
                  ['S & O', clinicalIssue],
                  ['A', rationale],
                  ['P', proposedRecommendation]
                ] as const).map(([label, value]) => (
                  <div key={label} className="flex items-start gap-2">
                    <span className="w-20 shrink-0 font-bold text-[var(--clinical-muted,#657786)]">{label}</span>
                    <span className="min-w-0 flex-1 text-[var(--clinical-text,#172b3a)] leading-relaxed break-words">
                      {value || '—'}
                    </span>
                  </div>
                ))}
              </div>
              </>
              )}

              {formStep < 2 ? (
                <div className="space-y-2 pt-2 shrink-0 pb-safe">
                  <StepperNav
                    current={formStep}
                    total={3}
                    onBack={() => setFormStep(step => Math.max(step - 1, 0))}
                    onNext={goNextStep}
                    lang={lang}
                  />
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="w-full py-2 text-center text-xs font-medium text-[var(--clinical-muted,#657786)] hover:text-[var(--clinical-text,#172b3a)] dark:hover:text-[var(--clinical-band-sub,#c8d6e2)]"
                  >
                    {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                  </button>
                </div>
              ) : (
                <div className="pt-2 flex flex-wrap items-center justify-end gap-2 shrink-0 pb-safe">
                  <button type="button" onClick={() => setFormStep(1)} className="px-4 py-2.5 min-h-[44px] rounded-[var(--clinical-radius-box,10px)] text-xs sm:text-sm font-medium text-[var(--clinical-muted,#657786)] hover:bg-[var(--clinical-surface-subtle,#f8fafb)]">
                    {lang === 'ar' ? 'السابق' : 'Back'}
                  </button>
                  <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2.5 min-h-[44px] rounded-[var(--clinical-radius-box,10px)] text-xs sm:text-sm font-medium text-[var(--clinical-muted,#657786)] hover:bg-[var(--clinical-surface-subtle,#f8fafb)]">
                    {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button type="submit" className="bg-[var(--clinical-blue,#2456a6)] text-white px-5 py-2.5 min-h-[44px] rounded-[var(--clinical-radius-box,10px)] text-xs sm:text-sm font-bold hover:brightness-95">
                    {lang === 'ar' ? 'حفظ التوثيق (Save SOAP)' : 'Save Intervention'}
                  </button>
                </div>
              )}
            </form>
          </div>
        </div>
      )}

      <div className="space-y-3">
        <div className="flex items-center gap-2 overflow-x-auto rounded-clinical border border-clinical-border bg-clinical-surface p-2">
          <Filter aria-hidden="true" className="size-4 shrink-0 text-clinical-muted" />
          {(['all', 'pending', 'accepted', 'modified', 'rejected'] as const).map(status => {
            const count = status === 'all' ? interventions.length : interventions.filter(item => item.status === status).length;
            const active = filterStatus === status;
            return <button key={status} type="button" onClick={() => setFilterStatus(status)} className={`min-h-9 shrink-0 rounded-clinical px-3 text-xs font-semibold ${active ? 'bg-clinical-navy text-white' : 'text-clinical-muted hover:bg-clinical-surface-subtle'}`}>{status === 'all' ? (lang === 'ar' ? 'الكل' : 'All') : status} ({count})</button>;
          })}
        </div>
        {filteredList.length === 0 ? (
          <div className="rounded-clinical border border-dashed border-clinical-border bg-clinical-surface p-10 text-center text-sm text-clinical-muted">
            {lang === 'ar' ? 'لا توجد تدخلات في هذا العرض.' : 'No interventions in this view.'}
          </div>
        ) : filteredList.map(item => (
          <InterventionCard
            key={item.id}
            item={item}
            lang={lang}
            onAccept={acceptedItem => handleUpdateStatus(acceptedItem.id, 'accepted', lang === 'ar' ? 'تم اعتماد التوصية السريرية وتعديل الأمر الدوائي.' : 'Clinical recommendation accepted and medication order updated.')}
            onOpenReference={onOpenLocalReference}
          />
        ))}
      </div>
    </div>
  );
}
