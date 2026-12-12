import React, { useState } from 'react';
import {
  GraduationCap,
  HelpCircle,
  CheckCircle2,
  XCircle,
  ChevronRight,
  Award,
  BookOpen,
  RotateCcw,
  Activity,
  Pill,
  ClipboardCheck,
  AlertTriangle,
  Sparkles,
  ExternalLink,
  FileDown,
  Play,
  Copy,
  Check,
  Stethoscope,
  ListChecks,
  ShieldAlert,
  FlaskConical,
  Database
} from 'lucide-react';
import { CLINICAL_CASES } from '../../lib/mockData';
import {
  ACCP_2026_CHAPTERS,
  resolveLocalReference,
  exportLocalReferenceMarkdown
} from '../../lib/clinicalReferences';
import {
  CASEBOOK_DRIVE_URL,
  PPCP_WORKUP_STEPS,
  DISEASE_CASE_CHECKLISTS,
  BENCHMARK_APP_TEST_CASES,
  type AppBenchmarkTestCase
} from '../../lib/caseTakingGuide';
import { Language } from '../../types/clinical';
import { TrainingWorkspaceHeader } from './TrainingWorkspaceHeader';
import { Stepper, StepperNav } from '../ui/stepper';

interface TrainingPanelProps {
  lang: Language;
  onLoadTestCaseIntoWard?: (testCase: AppBenchmarkTestCase) => void;
  onAskCopilot?: (prompt: string) => void;
  onOpenLocalReference?: (uri: string) => void;
}

export function TrainingPanel({
  lang,
  onLoadTestCaseIntoWard,
  onAskCopilot,
  onOpenLocalReference
}: TrainingPanelProps) {
  // Primary Mode: 'guide' (How to Take a Case & Syndrome Checklists) | 'training' (Student OSCE Cases) | 'testcases' (Live App Benchmark Test Cases)
  const [activeMode, setActiveMode] = useState<'guide' | 'training' | 'testcases'>('guide');

  // Guide State
  const [selectedStepIdx, setSelectedStepIdx] = useState<number>(0);
  const [selectedSyndromeId, setSelectedSyndromeId] = useState<string>(DISEASE_CASE_CHECKLISTS[0].id);
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [copiedSoapId, setCopiedSoapId] = useState<string | null>(null);

  // Student Training Cases State
  const [activeCaseIndex, setActiveCaseIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [completedCases, setCompletedCases] = useState<Record<string, boolean>>({});

  // Test Cases State
  const [loadedTestIds, setLoadedTestIds] = useState<Record<string, boolean>>({});

  const activeStep = PPCP_WORKUP_STEPS[selectedStepIdx] || PPCP_WORKUP_STEPS[0];
  const activeSyndrome =
    DISEASE_CASE_CHECKLISTS.find(d => d.id === selectedSyndromeId) || DISEASE_CASE_CHECKLISTS[0];

  const syndromeCheckedCount = activeSyndrome.checklist.filter(item => checkedItems[item.id]).length;

  const toggleChecklistItem = (id: string) => {
    setCheckedItems(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopySoapTemplate = (syndromeId: string) => {
    const syn = DISEASE_CASE_CHECKLISTS.find(d => d.id === syndromeId);
    if (!syn) return;
    const text = `SOAP Note — ${syn.titleAr}\nS: ${syn.soapTemplateAr.subjective}\nO: ${syn.soapTemplateAr.objective}\nA: ${syn.soapTemplateAr.assessment}\nP:\n${syn.soapTemplateAr.plan}`;
    navigator.clipboard?.writeText(text);
    setCopiedSoapId(syndromeId);
    setTimeout(() => setCopiedSoapId(null), 2000);
  };

  // Student Training Case Helpers
  const activeCase = CLINICAL_CASES[activeCaseIndex];
  const matchedChapters = ACCP_2026_CHAPTERS.filter(ch => {
    const titleLower = (activeCase.titleEn + ' ' + activeCase.title).toLowerCase();
    if (titleLower.includes('sepsis') || titleLower.includes('aki') || titleLower.includes('vancomycin')) {
      return ch.id.includes('sepsis') || ch.id.includes('aki') || ch.id.includes('tdm') || ch.id.includes('casebook');
    }
    if (titleLower.includes('heart failure') || titleLower.includes('hfref') || titleLower.includes('arni')) {
      return ch.id.includes('hf') || ch.id.includes('cardiorenal') || ch.id.includes('casebook');
    }
    if (titleLower.includes('acs') || titleLower.includes('afib') || titleLower.includes('dapt') || titleLower.includes('pe')) {
      return ch.id.includes('acs') || ch.id.includes('afib') || ch.id.includes('vte') || ch.id.includes('casebook');
    }
    return ch.id.includes('casebook');
  });

  const handleSelectCase = (idx: number) => {
    setActiveCaseIndex(idx);
    setSelectedOption(null);
    setIsSubmitted(false);
  };

  const handleSubmit = () => {
    if (!selectedOption) return;
    setIsSubmitted(true);
    const chosen = activeCase.options.find(o => o.id === selectedOption);
    if (chosen?.isCorrect) {
      setCompletedCases(prev => ({ ...prev, [activeCase.id]: true }));
    }
  };

  const correctCount = Object.values(completedCases).filter(Boolean).length;

  const handleInjectTestCase = (tc: AppBenchmarkTestCase) => {
    setLoadedTestIds(prev => ({ ...prev, [tc.id]: true }));
    if (onLoadTestCaseIntoWard) {
      onLoadTestCaseIntoWard(tc);
    }
  };

  const handleExportCasebook = () => {
    const resolved = resolveLocalReference(CASEBOOK_DRIVE_URL);
    const md = exportLocalReferenceMarkdown(resolved.chapter, lang);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `clinpharm-local-ref-${resolved.chapter.id}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <TrainingWorkspaceHeader
        lang={lang}
        syndromeCount={DISEASE_CASE_CHECKLISTS.length}
        caseCount={CLINICAL_CASES.length}
        onOpenReference={() => onOpenLocalReference?.(CASEBOOK_DRIVE_URL)}
        onExportReference={handleExportCasebook}
      />

      {/* Redesign: stepped flow over the three training modes (one task per
          screen). Mode state and all case/checklist state are unchanged. */}
      <Stepper
        steps={[
          { id: 'guide', labelAr: `دليل أخذ الحالة (${DISEASE_CASE_CHECKLISTS.length})`, labelEn: `Case-taking guide (${DISEASE_CASE_CHECKLISTS.length})` },
          { id: 'training', labelAr: `حالات التدريب (${correctCount}/${CLINICAL_CASES.length})`, labelEn: `Training cases (${correctCount}/${CLINICAL_CASES.length})` },
          { id: 'testcases', labelAr: `اختبارات التطبيق (${BENCHMARK_APP_TEST_CASES.length})`, labelEn: `App test cases (${BENCHMARK_APP_TEST_CASES.length})` }
        ]}
        current={activeMode === 'guide' ? 0 : activeMode === 'training' ? 1 : 2}
        onStepChange={idx => setActiveMode(idx === 0 ? 'guide' : idx === 1 ? 'training' : 'testcases')}
        lang={lang}
      />

      {/* =====================================================================
          MODE 1: HOW TO TAKE A CLINICAL CASE & ESSENTIAL INFORMATION CHECKLISTS
         ===================================================================== */}
      {activeMode === 'guide' && (
        <div className="space-y-6">
          {/* SECTION A: 5-Step Clinical Case-Taking & PPCP Workup Protocol */}
          <div className="bg-[var(--clinical-surface,#ffffff)] rounded-[var(--clinical-radius-card,16px)] sm:rounded-[var(--clinical-radius-card,16px)] p-4 sm:p-6 border border-[var(--clinical-border,#e3e0d8)] shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--clinical-divider,#e2e2dc)] pb-3">
              <div>
                <h3 className="font-[family-name:var(--clinical-font-display,serif)] text-sm sm:text-lg font-bold text-[var(--clinical-text,#172b3a)] flex items-center gap-2">
                  <Stethoscope className="w-5 h-5 text-[var(--clinical-blue,#2456a6)] shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'أولاً: المنهجية القياسية في كيفية أخذ الحالة السريرية والتعامل معها (5-Step PPCP Workup)'
                      : 'Part A: 5-Step Clinical Pharmacist Case-Taking & Workup Methodology'}
                  </span>
                </h3>
                <p className="text-xs text-[var(--clinical-muted,#657786)] mt-0.5">
                  {lang === 'ar'
                    ? 'اضغط على أي خطوة لاستعراض الأسئلة السريرية والمعلومات الواجب استخراجها والأخطاء الشائعة التي يجب تجنبها.'
                    : 'Tap each step to inspect core bedside questions, data extraction targets, and common clinical pitfalls.'}
                  </p>
              </div>
            </div>

            {/* Horizontal Step Selector Chips */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {PPCP_WORKUP_STEPS.map((st, idx) => (
                <button
                  key={st.code}
                  onClick={() => setSelectedStepIdx(idx)}
                  className={`flex items-center gap-2 px-3.5 py-2.5 min-h-[42px] rounded-[var(--clinical-radius-box,10px)] text-xs font-extrabold whitespace-nowrap transition cursor-pointer border shrink-0 ${
                    selectedStepIdx === idx
                      ? 'bg-[var(--clinical-blue,#2456a6)] text-white border-[var(--clinical-blue,#2456a6)] shadow-xs'
                      : 'bg-[var(--clinical-surface-subtle,#f8fafb)]/70 text-[var(--clinical-text,#172b3a)] border-[var(--clinical-border,#e3e0d8)] hover:bg-[var(--clinical-surface-subtle,#f8fafb)]'
                  }`}
                >
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[var(--clinical-blue,#2456a6)] text-xs text-white font-[family-name:var(--clinical-font-display,serif)]">
                    {st.stepNumber}
                  </span>
                  <span dir="ltr">{st.code}</span>
                </button>
              ))}
            </div>

            {/* Active Step Detail Card */}
            <div className="p-4 sm:p-5 rounded-[var(--clinical-radius-card,16px)] bg-[var(--clinical-surface-subtle,#f8fafb)]/50 border border-[var(--clinical-border,#e3e0d8)] space-y-4">
              <div>
                <div className="text-xs font-bold text-[var(--clinical-blue,#2456a6)] " dir="ltr">
                  {activeStep.code}
                </div>
                <h4 className="font-[family-name:var(--clinical-font-display,serif)] text-base sm:text-lg font-bold text-[var(--clinical-text,#172b3a)] mt-0.5">
                  {lang === 'ar' ? activeStep.titleAr : activeStep.titleEn}
                </h4>
                <p className="text-xs text-[var(--clinical-muted,#657786)] mt-0.5">
                  {lang === 'ar' ? activeStep.subtitleAr : activeStep.subtitleEn}
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Core Questions to Ask */}
                <div className="p-3.5 sm:p-4 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface,#ffffff)] border border-[var(--clinical-border,#e3e0d8)] space-y-2.5">
                  <div className="text-xs font-extrabold text-[var(--clinical-blue,#2456a6)] flex items-center gap-1.5">
                    <HelpCircle className="w-4 h-4 text-[var(--clinical-blue,#2456a6)] shrink-0" />
                    <span>
                      {lang === 'ar'
                        ? 'الأسئلة الجوهرية عند أخذ الحالة (What to Ask / Check):'
                        : 'Core Bedside Questions:'}
                    </span>
                  </div>
                  <ul className="space-y-2 text-xs text-[var(--clinical-text,#172b3a)] leading-relaxed">
                    {(lang === 'ar' ? activeStep.coreQuestionsAr : activeStep.coreQuestionsEn).map((q, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-[var(--clinical-blue,#2456a6)] font-bold mt-0.5">•</span>
                        <span>{q}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* What to Extract & Document */}
                <div className="p-3.5 sm:p-4 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface,#ffffff)] border border-[var(--clinical-border,#e3e0d8)] space-y-2.5">
                  <div className="text-xs font-extrabold text-[var(--clinical-blue,#2456a6)] flex items-center gap-1.5">
                    <ClipboardCheck className="w-4 h-4 text-[var(--clinical-blue,#2456a6)] shrink-0" />
                    <span>
                      {lang === 'ar'
                        ? 'أهم البيانات الواجب استخراجها وتوثيقها (Data to Extract):'
                        : 'Essential Data to Extract:'}
                    </span>
                  </div>
                  <ul className="space-y-2 text-xs text-[var(--clinical-text,#172b3a)] leading-relaxed">
                    {(lang === 'ar' ? activeStep.whatToExtractAr : activeStep.whatToExtractEn).map((ext, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[var(--clinical-blue,#2456a6)] shrink-0 mt-0.5" />
                        <span>{ext}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Clinical Pitfall Box */}
              <div className="p-3.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-warning-soft,#fff5db)] border border-[var(--clinical-border,#e3e0d8)] flex items-start gap-2.5 text-xs text-[var(--clinical-warning,#805600)] leading-relaxed">
                <AlertTriangle className="w-4 h-4 text-[var(--clinical-warning,#805600)] shrink-0 mt-0.5" />
                <div>
                  <span className="font-extrabold">
                    {lang === 'ar' ? 'تنبيه من المرجع (Clinical Pitfall to Avoid): ' : 'Clinical Pitfall to Avoid: '}
                  </span>
                  <span>{lang === 'ar' ? activeStep.clinicalPitfallAr : activeStep.clinicalPitfallEn}</span>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION B: Condition-Specific Essential Information Checklists */}
          <div className="bg-[var(--clinical-surface,#ffffff)] rounded-[var(--clinical-radius-card,16px)] sm:rounded-[var(--clinical-radius-card,16px)] p-4 sm:p-6 border border-[var(--clinical-border,#e3e0d8)] shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--clinical-divider,#e2e2dc)] pb-4">
              <div>
                <h3 className="font-[family-name:var(--clinical-font-display,serif)] text-sm sm:text-lg font-bold text-[var(--clinical-text,#172b3a)] flex items-center gap-2">
                  <ListChecks className="w-5 h-5 text-[var(--clinical-blue,#2456a6)] shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'ثانياً: ما هي أهم المعلومات التي يجب أن تأخذها في كل حالة سريرية؟ (Interactive Bedside Checklists)'
                      : 'Part B: Essential Information to Collect in Every Clinical Syndrome'}
                  </span>
                </h3>
                <p className="text-xs text-[var(--clinical-muted,#657786)] mt-0.5">
                  {lang === 'ar'
                    ? 'اختر المتلازمة السريرية لتفقد قائمة التحقق التفاعلية (الأسئلة، التحاليل الإلزامية، الفخاخ الدوائية، وخوارزمية التعامل + قالب SOAP جاهز).'
                    : 'Select a clinical syndrome to use the interactive bedside workup checklist, golden rules, and ready SOAP template.'}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs font-bold px-3 py-1.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-icon-box,#eaf0f8)] text-[var(--clinical-blue,#2456a6)] border border-[var(--clinical-border,#e3e0d8)]">
                  {lang === 'ar'
                    ? `تم التحقق: ${syndromeCheckedCount} / ${activeSyndrome.checklist.length}`
                    : `Checked: ${syndromeCheckedCount} / ${activeSyndrome.checklist.length}`}
                </span>
              </div>
            </div>

            {/* Syndrome Horizontal Selector */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {DISEASE_CASE_CHECKLISTS.map(syn => (
                <button
                  key={syn.id}
                  onClick={() => setSelectedSyndromeId(syn.id)}
                  className={`px-3.5 py-2.5 min-h-[42px] rounded-[var(--clinical-radius-box,10px)] text-xs font-extrabold whitespace-nowrap transition cursor-pointer border shrink-0 ${
                    selectedSyndromeId === syn.id
                      ? 'bg-[var(--clinical-navy,#173b57)] text-white dark:bg-[var(--clinical-blue,#2456a6)] border-transparent shadow-xs'
                      : 'bg-[var(--clinical-surface-subtle,#f8fafb)] text-[var(--clinical-text,#172b3a)] border-[var(--clinical-border,#e3e0d8)] hover:bg-[var(--clinical-surface-subtle,#f8fafb)]'
                  }`}
                >
                  <span dir="ltr">{syn.badge}</span>
                </button>
              ))}
            </div>

            {/* Active Syndrome Header & Golden Rule */}
            <div className="p-4 sm:p-5 rounded-[var(--clinical-radius-card,16px)] bg-[var(--clinical-icon-box,#eaf0f8)] dark:from-blue-950/40 dark:to-blue-950/20 border border-[var(--clinical-border,#e3e0d8)]/80 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  dir="ltr"
                  className="text-[11px] font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums font-bold px-2.5 py-0.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-blue,#2456a6)] text-white"
                >
                  {activeSyndrome.badge} • Ward: {activeSyndrome.ward}
                </span>
                {onAskCopilot && (
                  <button
                    onClick={() =>
                      onAskCopilot(
                        `اشرح لي بالتفصيل كيفية أخذ حالة (${activeSyndrome.titleAr}) وما هي أهم التحاليل والجرعات والفخاخ الدوائية وفق دليل الحالات السريرية و DiPiro 13th Ed.`
                      )
                    }
                    className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-blue,#2456a6)] hover:brightness-95 text-white transition cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[var(--clinical-amber,#d9a441)]" />
                    <span>{lang === 'ar' ? 'استشر الـ Copilot في هذه الحالة' : 'Ask Copilot'}</span>
                  </button>
                )}
              </div>

              <h4 className="font-[family-name:var(--clinical-font-display,serif)] text-base sm:text-lg font-bold text-[var(--clinical-text,#172b3a)]">
                {lang === 'ar' ? activeSyndrome.titleAr : activeSyndrome.titleEn}
              </h4>

              <div className="text-xs text-[var(--clinical-text,#172b3a)]">
                <span className="font-bold text-[var(--clinical-text,#172b3a)]">
                  {lang === 'ar' ? 'أمثلة الشكوى الرئيسية (Typical Chief Complaints): ' : 'Typical Chief Complaints: '}
                </span>
                {lang === 'ar' ? activeSyndrome.chiefComplaintExamplesAr : activeSyndrome.chiefComplaintExamplesEn}
              </div>

              <div className="p-3 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface,#ffffff)]/90 border border-[var(--clinical-border,#e3e0d8)] text-xs font-bold text-[var(--clinical-text,#172b3a)] leading-relaxed">
                {lang === 'ar' ? activeSyndrome.goldenRuleAr : activeSyndrome.goldenRuleEn}
              </div>
            </div>

            {/* Interactive Must-Gather Items Checklist */}
            <div className="space-y-3">
              <h5 className="text-xs sm:text-sm font-extrabold text-[var(--clinical-text,#172b3a)]">
                {lang === 'ar'
                  ? 'قائمة التحقق السريرية لما يجب جمعه وفحصه في هذه الحالة (اضغط للتأشير أثناء أخذ الحالة):'
                  : 'Interactive Must-Gather Clinical Checklist (Tap to check off during bedside workup):'}
              </h5>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {activeSyndrome.checklist.map(item => {
                  const isChecked = !!checkedItems[item.id];
                  return (
                    <div
                      key={item.id}
                      onClick={() => toggleChecklistItem(item.id)}
                      className={`p-3.5 sm:p-4 rounded-[var(--clinical-radius-card,16px)] border transition cursor-pointer flex items-start gap-3 ${
                        isChecked
                          ? 'bg-[var(--clinical-success-soft,#e9f5ef)] border-[var(--clinical-success,#176b4d)]'
                          : item.isCritical
                          ? 'bg-[var(--clinical-surface,#ffffff)] border-[var(--clinical-danger,#a52a24)]/30 hover:border-[var(--clinical-danger,#a52a24)]/30'
                          : 'bg-[var(--clinical-surface,#ffffff)] border-[var(--clinical-border,#e3e0d8)] hover:border-[var(--clinical-divider,#e2e2dc)]'
                      }`}
                    >
                      <div
                        className={`w-5 h-5 rounded-[var(--clinical-radius-box,10px)] flex items-center justify-center shrink-0 mt-0.5 border ${
                          isChecked
                            ? 'bg-[var(--clinical-success,#176b4d)] border-[var(--clinical-success,#176b4d)] text-white'
                            : 'border-[var(--clinical-divider,#e2e2dc)] bg-[var(--clinical-surface-subtle,#f8fafb)]'
                        }`}
                      >
                        {isChecked && <Check className="w-3.5 h-3.5" />}
                      </div>

                      <div className="space-y-1.5 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface-subtle,#f8fafb)] text-[var(--clinical-text,#172b3a)]">
                            {lang === 'ar' ? item.categoryLabelAr : item.categoryLabelEn}
                          </span>
                          {item.isCritical && (
                            <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-danger-soft,#fff0ef)] text-[var(--clinical-danger,#a52a24)] dark:text-[var(--clinical-danger-soft,#fff0ef)]">
                              {lang === 'ar' ? 'معلومة حرجة إلزامية (Critical)' : 'Critical Must-Check'}
                            </span>
                          )}
                        </div>

                        <p className="text-xs font-bold text-[var(--clinical-text,#172b3a)] leading-relaxed">
                          {lang === 'ar' ? item.itemAr : item.itemEn}
                        </p>

                        <p className="text-[11px] text-[var(--clinical-muted,#657786)] leading-relaxed bg-[var(--clinical-surface-subtle,#f8fafb)]/60 p-2 rounded-[var(--clinical-radius-box,10px)] border border-[var(--clinical-divider,#e2e2dc)]">
                          <span className="font-bold text-[var(--clinical-blue,#2456a6)]">
                            {lang === 'ar' ? 'لماذا تهم الصيدلي؟ ' : 'Why it matters: '}
                          </span>
                          {lang === 'ar' ? item.whyItMattersAr : item.whyItMattersEn}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Step-by-Step Management & Ready SOAP Note Template */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-[var(--clinical-radius-card,16px)] bg-[var(--clinical-surface-subtle,#f8fafb)]/50 border border-[var(--clinical-border,#e3e0d8)] space-y-2.5">
                <h5 className="text-xs font-extrabold text-[var(--clinical-text,#172b3a)] flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-[var(--clinical-blue,#2456a6)]" />
                  <span>
                    {lang === 'ar'
                      ? 'خوارزمية التعامل مع الحالة بعد جمع المعلومات (Action Algorithm):'
                      : 'Step-by-Step Management Algorithm:'}
                  </span>
                </h5>
                <ul className="space-y-2 text-xs text-[var(--clinical-text,#172b3a)] leading-relaxed">
                  {(lang === 'ar' ? activeSyndrome.workupAlgorithmAr : activeSyndrome.workupAlgorithmEn).map(
                    (step, i) => (
                      <li key={i} className="p-2.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface,#ffffff)] border border-[var(--clinical-border,#e3e0d8)]">
                        {step}
                      </li>
                    )
                  )}
                </ul>
              </div>

              <div className="p-4 rounded-[var(--clinical-radius-card,16px)] bg-[var(--clinical-navy,#173b57)] text-slate-100 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h5 className="text-xs font-extrabold text-[var(--clinical-band-sub,#c8d6e2)] flex items-center gap-1.5">
                    <ClipboardCheck className="w-4 h-4" />
                    <span>
                      {lang === 'ar'
                        ? 'نموذج توثيق الحالة الجاهز (Ready SOAP Note Template):'
                        : 'Ready SOAP Note Template:'}
                    </span>
                  </h5>
                  <button
                    onClick={() => handleCopySoapTemplate(activeSyndrome.id)}
                    className="flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface,#ffffff)]/10 hover:bg-[var(--clinical-surface,#ffffff)]/20 text-white transition cursor-pointer"
                  >
                    {copiedSoapId === activeSyndrome.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[var(--clinical-success,#176b4d)]" />
                        <span>{lang === 'ar' ? 'تم النسخ' : 'Copied'}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>{lang === 'ar' ? 'نسخ قالب SOAP' : 'Copy SOAP'}</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="space-y-1.5 text-xs font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums leading-relaxed text-[var(--clinical-band-sub,#c8d6e2)]">
                  <div>
                    <span className="text-[var(--clinical-amber,#d9a441)] font-bold">S: </span>
                    {activeSyndrome.soapTemplateAr.subjective}
                  </div>
                  <div dir="ltr" className="text-[var(--clinical-band-sub,#c8d6e2)]">
                    <span className="text-[var(--clinical-amber,#d9a441)] font-bold">O: </span>
                    {activeSyndrome.soapTemplateAr.objective}
                  </div>
                  <div>
                    <span className="text-[var(--clinical-amber,#d9a441)] font-bold">A: </span>
                    {activeSyndrome.soapTemplateAr.assessment}
                  </div>
                  <div className="whitespace-pre-line pt-1 border-t border-white/10 text-[var(--clinical-success-soft,#e9f5ef)]">
                    <span className="text-[var(--clinical-amber,#d9a441)] font-bold">P: </span>
                    {activeSyndrome.soapTemplateAr.plan}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODE 2: STUDENT TRAINING & OSCE CASEBOOK (8 INTERACTIVE CASES)
         ===================================================================== */}
      {activeMode === 'training' && (
        <div className="space-y-4 sm:space-y-6">
          {/* Case Selector Tabs — Horizontally scrollable on Android */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {CLINICAL_CASES.map((c, idx) => {
              const isDone = completedCases[c.id];
              return (
                <button
                  key={c.id}
                  onClick={() => handleSelectCase(idx)}
                  className={`flex items-center gap-2 px-3.5 py-2.5 min-h-[42px] rounded-[var(--clinical-radius-box,10px)] text-xs sm:text-sm font-bold transition-all cursor-pointer shrink-0 border ${
                    activeCaseIndex === idx
                      ? 'bg-[var(--clinical-navy,#173b57)] text-white border-slate-900 dark:bg-[var(--clinical-blue,#2456a6)] shadow-xs'
                      : 'bg-[var(--clinical-surface,#ffffff)] text-[var(--clinical-muted,#657786)] border-[var(--clinical-border,#e3e0d8)] hover:bg-[var(--clinical-surface-subtle,#f8fafb)]'
                  }`}
                >
                  {isDone ? (
                    <CheckCircle2 className="h-4 w-4 text-[var(--clinical-success,#176b4d)] shrink-0" />
                  ) : (
                    <span className="w-5 h-5 rounded-full bg-[var(--clinical-divider,#e2e2dc)] text-[var(--clinical-text,#172b3a)] text-xs flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                  )}
                  <span>{lang === 'ar' ? c.title : c.titleEn}</span>
                </button>
              );
            })}
          </div>

          <div className="bg-[var(--clinical-surface,#ffffff)] rounded-[var(--clinical-radius-card,16px)] border border-[var(--clinical-border,#e3e0d8)] shadow-xs overflow-hidden">
            <div className="p-4 sm:p-6 border-b border-[var(--clinical-divider,#e2e2dc)] bg-[var(--clinical-surface-subtle,#f8fafb)]/50 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="px-2.5 py-1 bg-[var(--clinical-warning-soft,#fff5db)] text-[var(--clinical-warning,#805600)] rounded-[var(--clinical-radius-box,10px)] text-xs font-bold "
                  dir="ltr"
                >
                  {activeCase.difficulty}
                </span>
                <span
                  className="text-xs font-semibold text-[var(--clinical-muted,#657786)] flex items-center gap-1"
                  dir="ltr"
                >
                  <ChevronRight className={`h-3.5 w-3.5 ${lang === 'ar' ? 'rotate-180' : ''}`} /> Ward: {activeCase.ward}
                </span>
              </div>
              <span className="text-xs text-[var(--clinical-muted,#657786)] font-medium">{activeCase.summary}</span>
            </div>

            <div className="p-4 sm:p-6 space-y-5 sm:space-y-6">
              <div>
                <h3 className="font-[family-name:var(--clinical-font-display,serif)] text-lg sm:text-xl font-bold text-[var(--clinical-text,#172b3a)] mb-3">
                  {lang === 'ar' ? activeCase.title : activeCase.titleEn}
                </h3>

                {/* Structured Case-Taking Breakdown Card for the Student */}
                <div className="p-4 sm:p-5 bg-[var(--clinical-surface-subtle,#f8fafb)]/50 rounded-[var(--clinical-radius-box,10px)] border border-[var(--clinical-border,#e3e0d8)]/60 text-[var(--clinical-text,#172b3a)] leading-relaxed text-xs sm:text-sm space-y-3">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-[var(--clinical-blue,#2456a6)]">
                    <Stethoscope className="w-4 h-4 shrink-0" />
                    <span>
                      {lang === 'ar'
                        ? 'ملخص أخذ الحالة السريرية (Structured Bedside Case Presentation):'
                        : 'Structured Bedside Case Presentation:'}
                    </span>
                  </div>
                  <p>{activeCase.patientBrief}</p>
                  <div
                    className="p-3 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface,#ffffff)] border border-[var(--clinical-border,#e3e0d8)] font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums text-xs text-[var(--clinical-blue,#2456a6)] flex items-start gap-2"
                    dir="ltr"
                  >
                    <Activity className="w-4 h-4 shrink-0 mt-0.5 text-[var(--clinical-blue,#2456a6)]" />
                    <span>{activeCase.vitalsAndLabs}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-xs font-bold text-[var(--clinical-muted,#657786)] flex items-center gap-1">
                      <Pill className="w-3.5 h-3.5 text-[var(--clinical-blue,#2456a6)]" />
                      {lang === 'ar' ? 'الأدوية الحالية / المقترحة (Current Regimen):' : 'Current Regimen:'}
                    </span>
                    {activeCase.currentRegimen.map((med, i) => (
                      <span
                        key={i}
                        dir="ltr"
                        className="text-[11px] font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums font-bold px-2.5 py-1 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-icon-box,#eaf0f8)] text-[var(--clinical-blue,#2456a6)] border border-[var(--clinical-border,#e3e0d8)]/60"
                      >
                        {med}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-3 sm:space-y-4">
                <h4 className="font-[family-name:var(--clinical-font-display,serif)] font-bold text-[var(--clinical-text,#172b3a)] flex items-start sm:items-center gap-2 text-sm sm:text-base">
                  <HelpCircle className="h-5 w-5 text-[var(--clinical-blue,#2456a6)] shrink-0 mt-0.5 sm:mt-0" />
                  <span>{activeCase.question}</span>
                </h4>

                <div className="space-y-3">
                  {activeCase.options.map(opt => {
                    const isSelected = selectedOption === opt.id;
                    let btnStyle =
                      'border-[var(--clinical-border,#e3e0d8)] hover:border-[var(--clinical-divider,#e2e2dc)] dark:hover:border-slate-600 bg-[var(--clinical-surface,#ffffff)]/50';

                    if (isSubmitted) {
                      if (opt.isCorrect) {
                        btnStyle =
                          'border-[var(--clinical-success,#176b4d)] bg-[var(--clinical-success-soft,#e9f5ef)] dark:border-[var(--clinical-success,#176b4d)]/80';
                      } else if (isSelected && !opt.isCorrect) {
                        btnStyle = 'border-[var(--clinical-danger,#a52a24)] bg-[var(--clinical-danger-soft,#fff0ef)]/50';
                      }
                    } else if (isSelected) {
                      btnStyle = 'border-blue-600 bg-[var(--clinical-icon-box,#eaf0f8)]/30 ring-2 ring-[var(--clinical-blue,#2456a6)]/20';
                    }

                    return (
                      <div key={opt.id}>
                        <button
                          onClick={() => !isSubmitted && setSelectedOption(opt.id)}
                          disabled={isSubmitted}
                          className={`w-full text-start p-3.5 sm:p-4 rounded-[var(--clinical-radius-box,10px)] border transition-all flex items-start gap-3 cursor-pointer ${btnStyle}`}
                        >
                          <div
                            className={`mt-0.5 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                              isSubmitted && opt.isCorrect
                                ? 'bg-[var(--clinical-success,#176b4d)] text-white'
                                : isSubmitted && isSelected && !opt.isCorrect
                                ? 'bg-[var(--clinical-danger,#a52a24)] text-white'
                                : isSelected
                                ? 'bg-[var(--clinical-blue,#2456a6)] text-white'
                                : 'bg-[var(--clinical-surface-subtle,#f8fafb)] text-[var(--clinical-muted,#657786)]'
                            }`}
                          >
                            {opt.id.toUpperCase()}
                          </div>
                          <div className="flex-1">
                            <span className="text-xs sm:text-sm font-medium text-[var(--clinical-text,#172b3a)] leading-relaxed block">
                              {opt.text}
                            </span>

                            {isSubmitted && (isSelected || opt.isCorrect) && (
                              <div
                                className={`mt-3 pt-3 border-t text-xs flex items-start gap-2 leading-relaxed ${
                                  opt.isCorrect
                                    ? 'border-[var(--clinical-success,#176b4d)]/40 text-[var(--clinical-success,#176b4d)]'
                                    : 'border-[var(--clinical-danger,#a52a24)]/30 text-[var(--clinical-danger,#a52a24)] dark:text-[var(--clinical-danger-soft,#fff0ef)]'
                                }`}
                              >
                                {opt.isCorrect ? (
                                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[var(--clinical-success,#176b4d)]" />
                                ) : (
                                  <XCircle className="h-4 w-4 shrink-0 mt-0.5 text-[var(--clinical-danger,#a52a24)]" />
                                )}
                                <span>{opt.explanation}</span>
                              </div>
                            )}
                          </div>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Direct Reference Pearl Box shown after submission */}
              {isSubmitted && matchedChapters.length > 0 && (
                <div className="p-4 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-icon-box,#eaf0f8)] border border-[var(--clinical-border,#e3e0d8)] space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[var(--clinical-blue,#2456a6)] dark:text-[var(--clinical-band-sub,#c8d6e2)]">
                    <BookOpen className="h-4 w-4 text-[var(--clinical-blue,#2456a6)] shrink-0" />
                    {lang === 'ar'
                      ? 'المستخرج المرجعي المرتبط بالحالة (Casebook Guide, DiPiro 13th Ed & ACCP 2026):'
                      : 'Linked Reference Extracts (Casebook Guide, DiPiro 13th Ed & ACCP 2026):'}
                  </div>
                  {matchedChapters.slice(0, 2).map(ch => (
                    <div
                      key={ch.id}
                      className="p-3 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface,#ffffff)] border border-blue-100 text-xs space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-bold text-[var(--clinical-text,#172b3a)]">
                          {lang === 'ar' ? ch.titleAr : ch.title}
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenLocalReference?.(ch.sourceUrl)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-blue,#2456a6)] hover:brightness-95 text-white text-[10px] font-bold transition cursor-pointer"
                          dir="ltr"
                        >
                          <Database className="w-3 h-3" />
                          <span>{ch.sourceUrl}</span>
                        </button>
                      </div>
                      <p className="text-[var(--clinical-muted,#657786)] leading-relaxed">
                        {lang === 'ar' ? ch.keyRecommendationsAr[0] : ch.keyRecommendations[0]}
                      </p>
                      <div className="text-[11px] font-semibold text-[var(--clinical-blue,#2456a6)]">
                        {lang === 'ar' ? 'اللؤلؤة السريرية (Clinical Pearl): ' : 'Clinical Pearl: '}
                        {lang === 'ar' ? ch.clinicalPearlsAr[0] : ch.clinicalPearls[0]}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-4 border-t border-[var(--clinical-divider,#e2e2dc)] flex flex-wrap justify-between items-center gap-3">
                <div className="text-xs text-[var(--clinical-muted,#657786)]">
                  {lang === 'ar'
                    ? `الحالة التدريبية ${activeCaseIndex + 1} من ${CLINICAL_CASES.length}`
                    : `Training Case ${activeCaseIndex + 1} of ${CLINICAL_CASES.length}`}
                </div>
                {!isSubmitted ? (
                  <button
                    onClick={handleSubmit}
                    disabled={!selectedOption}
                    className="bg-[var(--clinical-navy,#173b57)] dark:bg-[var(--clinical-blue,#2456a6)] text-white px-6 py-2.5 min-h-[44px] rounded-[var(--clinical-radius-box,10px)] text-xs sm:text-sm font-bold hover:brightness-110 dark:hover:brightness-95 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {lang === 'ar' ? 'تحقق من القرار الإكلينيكي (Submit)' : 'Submit Clinical Decision'}
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setSelectedOption(null);
                        setIsSubmitted(false);
                      }}
                      className="bg-[var(--clinical-surface-subtle,#f8fafb)] text-[var(--clinical-text,#172b3a)] px-4 py-2.5 min-h-[44px] rounded-[var(--clinical-radius-box,10px)] text-xs sm:text-sm font-bold hover:bg-[var(--clinical-divider,#e2e2dc)] transition-colors cursor-pointer flex items-center gap-1.5"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      {lang === 'ar' ? 'إعادة المحاولة' : 'Try Again'}
                    </button>
                    {activeCaseIndex < CLINICAL_CASES.length - 1 && (
                      <button
                        onClick={() => handleSelectCase(activeCaseIndex + 1)}
                        className="bg-[var(--clinical-blue,#2456a6)] text-white px-5 py-2.5 min-h-[44px] rounded-[var(--clinical-radius-box,10px)] text-xs sm:text-sm font-bold hover:brightness-95 transition-colors cursor-pointer"
                      >
                        {lang === 'ar' ? 'الحالة التالية ←' : 'Next Case →'}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODE 3: LIVE APPLICATION BENCHMARK TEST CASES SUITE
         ===================================================================== */}
      {activeMode === 'testcases' && (
        <div className="space-y-4 sm:space-y-6">
          <div className="bg-[var(--clinical-surface,#ffffff)] p-4 sm:p-5 rounded-[var(--clinical-radius-card,16px)] border border-[var(--clinical-border,#e3e0d8)] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-[family-name:var(--clinical-font-display,serif)] text-sm sm:text-lg font-bold text-[var(--clinical-text,#172b3a)] flex items-center gap-2">
                <FlaskConical className="w-5 h-5 text-[var(--clinical-blue,#2456a6)] shrink-0" />
                <span>
                  {lang === 'ar'
                    ? 'حالات الاختبار المرجعية للتطبيق (Live Application Benchmark Test Cases)'
                    : 'Live Application Benchmark Test Cases from Reference Casebook'}
                </span>
              </h3>
              <p className="text-xs text-[var(--clinical-muted,#657786)] mt-0.5 leading-relaxed">
                {lang === 'ar'
                  ? 'حالات سريرية كاملة مستخرجة من المرجع لاختبار كفاءة محركات التطبيق (فحص التداخلات DDI، حسابات CrCl و TDM، المطابقة الدوائية MedRec، وتوليد SOAP). بضغطة زر واحدة يمكنك إدراج الحالة في العنبر وفتح ملفها لاختبار النظام عملياً!'
                  : 'Complete clinical test cases extracted from the reference guide to benchmark the app’s CDSS engines (Renal PK, DDI Scanner, MedRec, and SOAP generator).'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
            {BENCHMARK_APP_TEST_CASES.map(tc => {
              const isLoaded = !!loadedTestIds[tc.id];
              return (
                <div
                  key={tc.id}
                  className="bg-[var(--clinical-surface,#ffffff)] rounded-[var(--clinical-radius-card,16px)] sm:rounded-[var(--clinical-radius-card,16px)] p-4 sm:p-6 border border-[var(--clinical-border,#e3e0d8)]/90 shadow-xs flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        dir="ltr"
                        className="text-[11px] font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums font-extrabold px-2.5 py-1 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-icon-box,#eaf0f8)] text-[var(--clinical-blue,#2456a6)] dark:text-[var(--clinical-band-sub,#c8d6e2)]"
                      >
                        {tc.code}
                      </span>
                      <span
                        dir="ltr"
                        className="text-[11px] font-bold px-2.5 py-1 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-warning-soft,#fff5db)] text-[var(--clinical-warning,#805600)] dark:text-[var(--clinical-amber,#d9a441)]"
                      >
                        {tc.categoryBadge}
                      </span>
                    </div>

                    <h4 className="font-[family-name:var(--clinical-font-display,serif)] text-base sm:text-lg font-bold text-[var(--clinical-text,#172b3a)] leading-snug">
                      {lang === 'ar' ? tc.titleAr : tc.titleEn}
                    </h4>

                    <p className="text-xs text-[var(--clinical-muted,#657786)] leading-relaxed bg-[var(--clinical-surface-subtle,#f8fafb)]/60 p-3 rounded-[var(--clinical-radius-box,10px)] border border-[var(--clinical-divider,#e2e2dc)]">
                      {lang === 'ar' ? tc.clinicalSummaryAr : tc.clinicalSummaryEn}
                    </p>

                    {/* Must-Gather Information in this Case */}
                    <div className="space-y-1.5">
                      <div className="text-xs font-extrabold text-[var(--clinical-blue,#2456a6)] flex items-center gap-1.5">
                        <ListChecks className="w-4 h-4 shrink-0" />
                        <span>
                          {lang === 'ar'
                            ? 'أهم المعلومات السريرية المستخرجة في هذه الحالة:'
                            : 'Must-Gather Clinical Parameters:'}
                        </span>
                      </div>
                      <ul className="space-y-1 text-xs text-[var(--clinical-text,#172b3a)]">
                        {(lang === 'ar' ? tc.mustGatherHighlightsAr : tc.mustGatherHighlightsEn).map((m, i) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <span className="text-[var(--clinical-blue,#2456a6)] font-bold">•</span>
                            <span>{m}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* What App Modules It Tests */}
                    <div className="space-y-1.5">
                      <div className="text-xs font-extrabold text-[var(--clinical-blue,#2456a6)] flex items-center gap-1.5">
                        <Activity className="w-4 h-4 shrink-0" />
                        <span>
                          {lang === 'ar'
                            ? 'محركات التطبيق التي تختبرها هذه الحالة:'
                            : 'App Modules & Engines Tested:'}
                        </span>
                      </div>
                      <ul className="space-y-1 text-xs text-[var(--clinical-text,#172b3a)]">
                        {(lang === 'ar' ? tc.whatAppModulesItTestsAr : tc.whatAppModulesItTestsEn).map((m, i) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <span className="text-[var(--clinical-blue,#2456a6)] font-bold">✓</span>
                            <span>{m}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Expected CDSS Alerts */}
                    <div className="p-3 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-danger-soft,#fff0ef)]/70 border border-[var(--clinical-danger,#a52a24)]/30/80 space-y-1.5">
                      <div className="text-xs font-extrabold text-[var(--clinical-danger,#a52a24)] dark:text-[var(--clinical-danger-soft,#fff0ef)] flex items-center gap-1.5">
                        <ShieldAlert className="w-4 h-4 shrink-0" />
                        <span>
                          {lang === 'ar'
                            ? 'التنبيهات والقرارات المتوقعة من التطبيق عند الاختبار:'
                            : 'Expected CDSS Findings & Interventions:'}
                        </span>
                      </div>
                      <ul className="space-y-1 text-[11px] text-rose-900 dark:text-[var(--clinical-danger-soft,#fff0ef)] leading-relaxed">
                        {(lang === 'ar' ? tc.expectedAppFindingsAr : tc.expectedAppFindingsEn).map((f, i) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <span className="font-bold">!</span>
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="pt-3 border-t border-[var(--clinical-divider,#e2e2dc)] flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => handleInjectTestCase(tc)}
                      className="flex-1 flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-navy,#173b57)] hover:from-blue-600 hover:to-blue-500 text-white text-xs font-extrabold transition shadow-sm cursor-pointer active:scale-95"
                    >
                      <Play className="w-4 h-4 fill-current shrink-0" />
                      <span>
                        {isLoaded
                          ? lang === 'ar'
                            ? 'تم إدراج الحالة! افتح ملف المريض في العنبر ←'
                            : 'Loaded! Open in Ward →'
                          : lang === 'ar'
                          ? 'تشغيل واختبار الحالة حياً في العنبر (Load & Test in App)'
                          : 'Load & Test Case Live in Ward'}
                      </span>
                    </button>
                    {tc.sampleIntervention?.referenceSourceUrl && (
                      <button
                        type="button"
                        onClick={() => onOpenLocalReference?.(tc.sampleIntervention!.referenceSourceUrl!)}
                        className="flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2.5 rounded-[var(--clinical-radius-box,10px)] border border-[var(--clinical-border,#e3e0d8)] bg-[var(--clinical-icon-box,#eaf0f8)]/70 hover:brightness-95 text-[var(--clinical-blue,#2456a6)] dark:text-[var(--clinical-band-sub,#c8d6e2)] text-xs font-bold transition cursor-pointer"
                      >
                        <Database className="w-3.5 h-3.5 text-[var(--clinical-blue,#2456a6)] shrink-0" />
                        <span>{lang === 'ar' ? 'الفصل المرجعي (Local DB)' : 'Local Ref Chapter'}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <StepperNav
        current={activeMode === 'guide' ? 0 : activeMode === 'training' ? 1 : 2}
        total={3}
        onBack={() => setActiveMode(mode => (mode === 'testcases' ? 'training' : 'guide'))}
        onNext={() => setActiveMode(mode => (mode === 'guide' ? 'training' : mode === 'training' ? 'testcases' : 'guide'))}
        nextLabel={activeMode === 'testcases' ? (lang === 'ar' ? 'تم — العودة إلى الدليل' : 'Done — back to guide') : undefined}
        lang={lang}
      />
    </div>
  );
}
