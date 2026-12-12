import { useState, useEffect } from 'react';
import { Language, Patient, ClinicalIntervention, buildClinicalIntervention } from '../../types/clinical';
import { getSessionClinician } from '../../lib/localAuth';
import { auditClinicalAction } from '../../lib/handover';
import { HOSPITAL_GUIDELINES } from '../../lib/mockData';
import {
  PRIMARY_CLINICAL_REFERENCES,
  ACCP_2026_CHAPTERS,
  getCustomUserReferences,
  saveCustomUserReference,
  deleteCustomUserReference,
  buildSimulatorParamsFromPatient,
  simulateCaseWithReferences,
  resolveLocalReference,
  exportLocalReferenceMarkdown,
  type CustomReferenceNote,
  type CaseSimulatorParams,
  type QuickReferenceTable
} from '../../lib/clinicalReferences';
import {
  BookOpen,
  Search,
  Shield,
  CheckCircle2,
  ChevronRight,
  ArrowLeft,
  FileDown,
  Printer,
  ExternalLink,
  Copy,
  Check,
  Sparkles,
  Plus,
  Trash2,
  Library,
  FileText,
  Sliders,
  Activity,
  AlertTriangle,
  Zap,
  Table,
  GitBranch,
  UserCheck,
  RotateCcw,
  BookMarked
} from 'lucide-react';
import { ClinicalLibraryViewer } from './ClinicalLibraryViewer';
import { Stepper, StepperNav } from '../ui/stepper';

interface Props {
  lang: Language;
  patients?: Patient[];
  onAddIntervention?: (int: ClinicalIntervention) => void;
  onAskCopilotWithReference?: (prompt: string) => void;
  initialTargetUri?: string | null;
  onOpenLocalReference?: (uri: string) => void;
}

export function GuidelinesPanel({
  lang,
  patients = [],
  onAddIntervention,
  onAskCopilotWithReference,
  initialTargetUri,
  onOpenLocalReference
}: Props) {
  // Primary Mode Switcher: in-app references vs. case simulation vs. the book/chapter/table explorer.
  const [viewMode, setViewMode] = useState<'library' | 'simulator' | 'explorer'>('library');
  // Redesign: the simulator is a stepped flow (one task per screen).
  // Step 0: patient + scenario. Step 1: adjust parameters (sliders /
  // flags / what-if). Step 2: tailored results. All simulator state,
  // equations and logging are unchanged — only the presentation is stepped.
  const [simStep, setSimStep] = useState(0);
  const [libraryChapterId, setLibraryChapterId] = useState<string | undefined>(undefined);

  // Simulator State (aligned with CaseSimulatorParams in clinicalReferences.ts)
  const [selectedPatientId, setSelectedPatientId] = useState<string>(patients[0]?.id || 'custom');
  const [simParams, setSimParams] = useState<CaseSimulatorParams>(() =>
    patients[0]
      ? buildSimulatorParamsFromPatient(patients[0])
      : {
          scenarioId: 'icu_hap_sepsis_aki',
          patientName: 'Abdullah M. Al-Hazmi',
          age: 68,
          weightKg: 78,
          crcl: 28.5,
          serumCr: 2.4,
          potassium: 5.3,
          sodium: 138,
          sbp: 112,
          heartRate: 96,
          lvef: 35,
          inr: 1.3,
          childPughClass: 'A',
          hemodynamicProfile: 'warm_wet',
          hasPenicillinAnaphylaxis: true,
          hasAspirinAllergy: false,
          hasActiveBleed: false,
          switchingAceiToArni: false,
          onAmiodarone: true
        }
  );
  const [loggedActionIndex, setLoggedActionIndex] = useState<number | null>(null);
  // H1: shown when logging an intervention is refused (no authenticated session).
  const [simAuthError, setSimAuthError] = useState<string | null>(null);

  // Explorer State
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSourceFilter, setSelectedSourceFilter] = useState<
    'all' | 'casebook' | 'dipiro13' | 'cardio2026' | 'vol1' | 'vol2' | 'hospital'
  >('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [activeItemId, setActiveItemId] = useState<string>(ACCP_2026_CHAPTERS[0]?.id || 'guide-1');
  const [mobileShowDetail, setMobileShowDetail] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (initialTargetUri) {
      const resolved = resolveLocalReference(initialTargetUri);
      if (
        resolved.verbatimChapterId ||
        initialTargetUri.includes('dipiro') ||
        initialTargetUri.includes('accp') ||
        initialTargetUri.includes('casebook') ||
        initialTargetUri.includes('hospital') ||
        initialTargetUri.includes('source')
      ) {
        setViewMode('library');
        setLibraryChapterId(resolved.verbatimChapterId || resolved.chapter.id);
      } else {
        setViewMode('explorer');
        setSelectedSourceFilter('all');
        setSelectedCategory('all');
        setSearchTerm('');
        setActiveItemId(resolved.chapter.id);
        setMobileShowDetail(true);
      }
    }
  }, [initialTargetUri]);

  const handleOpenInAppChapter = (uriOrId: string) => {
    const resolved = resolveLocalReference(uriOrId);
    if (resolved.verbatimChapterId) {
      setViewMode('library');
      setLibraryChapterId(resolved.verbatimChapterId);
    } else {
      setViewMode('explorer');
      setSelectedSourceFilter('all');
      setSelectedCategory('all');
      setSearchTerm('');
      setActiveItemId(resolved.chapter.id);
      setMobileShowDetail(true);
    }
  };

  const handleOpenVerbatimLibraryChapter = (chapterId: string) => {
    setViewMode('library');
    setLibraryChapterId(chapterId);
  };

  const handleExportLocalMonograph = (uriOrId: string) => {
    const resolved = resolveLocalReference(uriOrId);
    const md = exportLocalReferenceMarkdown(resolved.chapter, lang);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${resolved.chapter.id}-clinical-monograph.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Custom NotebookLM / Google Drive Note Indexer
  const [customNotes, setCustomNotes] = useState<CustomReferenceNote[]>(() => getCustomUserReferences());
  const [isAddNoteOpen, setIsAddNoteOpen] = useState(false);
  const [noteSourceId, setNoteSourceId] = useState(PRIMARY_CLINICAL_REFERENCES[0].id);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteTags, setNoteTags] = useState('');

  // Run dynamic multi-reference simulation for the current case parameters
  const simulationResult = simulateCaseWithReferences(simParams);

  const handleSelectPatientForSim = (ptId: string) => {
    setSelectedPatientId(ptId);
    const found = patients.find(p => p.id === ptId);
    if (found) {
      setSimParams(buildSimulatorParamsFromPatient(found));
    }
  };

  const handleScenarioChange = (scenarioId: CaseSimulatorParams['scenarioId']) => {
    setSelectedPatientId('custom');
    if (scenarioId === 'icu_hap_sepsis_aki') {
      setSimParams({
        ...simParams,
        scenarioId,
        serumCr: 2.4,
        crcl: 28.5,
        potassium: 5.3,
        sbp: 96,
        hasPenicillinAnaphylaxis: true,
        hasActiveBleed: false
      });
    } else if (scenarioId === 'hfref_adhf_cardiorenal') {
      setSimParams({
        ...simParams,
        scenarioId,
        serumCr: 1.4,
        crcl: 48,
        potassium: 4.9,
        sbp: 108,
        lvef: 32,
        hemodynamicProfile: 'warm_wet',
        switchingAceiToArni: true,
        hasActiveBleed: false
      });
    } else if (scenarioId === 'acs_nstemi_dapt') {
      setSimParams({
        ...simParams,
        scenarioId,
        serumCr: 0.9,
        crcl: 68,
        potassium: 4.5,
        sbp: 124,
        lvef: 38,
        hasAspirinAllergy: true,
        hasActiveBleed: false
      });
    } else if (scenarioId === 'afib_anticoag_interaction') {
      setSimParams({
        ...simParams,
        scenarioId,
        serumCr: 1.8,
        crcl: 34,
        potassium: 4.4,
        sbp: 118,
        lvef: 35,
        inr: 3.2,
        onAmiodarone: true,
        hasActiveBleed: false
      });
    } else if (scenarioId === 'cirrhosis_ascites_he') {
      setSimParams({
        ...simParams,
        scenarioId,
        serumCr: 1.3,
        crcl: 58,
        potassium: 3.6,
        sodium: 131,
        sbp: 102,
        childPughClass: 'B',
        inr: 1.7,
        hasActiveBleed: false
      });
    } else if (scenarioId === 'dka_hyperkalemia_glycemic') {
      setSimParams({
        ...simParams,
        scenarioId,
        serumCr: 1.9,
        crcl: 38,
        potassium: 5.6,
        sodium: 132,
        sbp: 104,
        hasActiveBleed: false
      });
    }
  };

  // Preset "What-If" Interactive Clinical Triggers
  const applyWhatIfPreset = (preset: string) => {
    setSelectedPatientId('custom');
    if (preset === 'hyperkalemia') {
      setSimParams(prev => ({
        ...prev,
        scenarioId: 'hfref_adhf_cardiorenal',
        potassium: 5.8,
        crcl: 26,
        serumCr: 2.5,
        switchingAceiToArni: true
      }));
    } else if (preset === 'cardiogenic-shock') {
      setSimParams(prev => ({
        ...prev,
        scenarioId: 'hfref_adhf_cardiorenal',
        sbp: 82,
        lvef: 22,
        crcl: 29,
        serumCr: 2.2,
        hemodynamicProfile: 'cold_wet'
      }));
    } else if (preset === 'septic-anuria') {
      setSimParams(prev => ({
        ...prev,
        scenarioId: 'icu_hap_sepsis_aki',
        crcl: 16,
        serumCr: 3.6,
        sbp: 84,
        hasPenicillinAnaphylaxis: true
      }));
    } else if (preset === 'warfarin-supratherapeutic') {
      setSimParams(prev => ({
        ...prev,
        scenarioId: 'afib_anticoag_interaction',
        inr: 5.4,
        onAmiodarone: true,
        crcl: 27,
        hasActiveBleed: true
      }));
    } else if (preset === 'cirrhosis-hyponatremia-hrs') {
      setSimParams(prev => ({
        ...prev,
        scenarioId: 'cirrhosis_ascites_he',
        sodium: 121,
        sbp: 84,
        serumCr: 2.3,
        crcl: 28,
        childPughClass: 'C'
      }));
    }
  };

  const handleLogSimulatedIntervention = (idx: number) => {
    if (!onAddIntervention) return;
    const action = simulationResult.immediateActions[idx];
    if (!action) return;

    // H1 (Model A): the intervention is attributed to the session clinician.
    // Refuse the write when there is no session — never fall back to a
    // hardcoded name.
    const clinician = getSessionClinician();
    if (!clinician) {
      setSimAuthError(
        lang === 'ar'
          ? 'تعذّر توثيق التدخل: لا توجد جلسة مسجّل دخول. سجّل الدخول بحسابك أولاً ثم أعد المحاولة.'
          : 'Could not log the intervention: no signed-in session. Sign in with your account first, then try again.'
      );
      return;
    }

    const activePt = patients.find(p => p.id === selectedPatientId) || patients[0];
    const newInt = buildClinicalIntervention(
      {
        id: `int-sim-${Date.now()}`,
        patientId: activePt?.id || 'pt-1',
        patientName: activePt ? (lang === 'ar' ? activePt.name : activePt.nameEn) : 'Simulated Case Patient',
        mrn: activePt?.mrn || 'CPH-SIM',
        ward: activePt?.ward || 'ICU',
        date: new Date().toISOString().split('T')[0],
        drpType:
          action.priority === 'STOP_HOLD'
            ? 'adverse_drug_reaction'
            : action.priority === 'DOSE_ADJUST'
            ? 'renal_dose_adjustment'
            : 'drug_interaction',
        medicationInvolved: action.drugOrTarget,
        clinicalIssue: lang === 'ar' ? action.rationaleAr : action.rationaleEn,
        proposedRecommendation: lang === 'ar' ? action.actionAr : action.actionEn,
        rationale: `${lang === 'ar' ? action.rationaleAr : action.rationaleEn} (${action.citationBadge})`,
        severity: action.priority === 'STOP_HOLD' || action.priority === 'DOSE_ADJUST' ? 'high' : 'medium',
        physician: activePt?.attendingPhysician || 'Attending Medical Team',
        status: 'pending',
        costImpactEstimatedSAR: 950,
        referenceTitle: action.citationBadge,
        referenceSourceUrl: action.sourceUrl,
        evidenceLevel: 'DiPiro 13th Ed / ACCP 2026 Simulation',
      },
      clinician
    );

    onAddIntervention(newInt);
    auditClinicalAction(
      // Audit by patient ID only (H1 review — audit names): the audit log
      // survives sign-out in localStorage, so a patient NAME or MRN in
      // this text would be readable by the next user on a shared device.
      `توثيق تدخل صيدلاني إكلينيكي (من المحاكي) للمريض (ID: ${newInt.patientId}) — ${newInt.drpType} / ${newInt.medicationInvolved}.`,
      `Documented a clinical pharmacy intervention (from the simulator) for patient (ID: ${newInt.patientId}) — ${newInt.drpType} / ${newInt.medicationInvolved}.`
    );
    setSimAuthError(null);
    setLoggedActionIndex(idx);
    setTimeout(() => setLoggedActionIndex(null), 2500);
  };

  const categories = [
    'all',
    'Clinical Case-Taking & Workup Methodology',
    'Cardiology & Anticoagulation',
    'Antimicrobial Stewardship (AMS)',
    'Critical Care & Fluids',
    'Electrolyte Replacement',
    'Pharmacokinetics, Renal & Med Safety',
    'Oncology, GI/Liver & Endocrine',
    'Pulmonology, Neurology & Specialty'
  ];

  // Unified items combining all 6 Embedded Reference Databases + Hospital P&T Guidelines
  const unifiedItems = [
    ...ACCP_2026_CHAPTERS.map(ch => {
      const sourceType =
        ch.bookId === 'casebook-guide'
          ? ('casebook' as const)
          : ch.bookId === 'dipiro-13th'
          ? ('dipiro13' as const)
          : ch.bookId === 'accp-cardio-2026'
          ? ('cardio2026' as const)
          : ch.bookId === 'notebooklm-hub' || ch.bookId === 'hospital-compendium'
          ? ('hospital' as const)
          : ch.volume === 1
          ? ('vol1' as const)
          : ('vol2' as const);

      const badge =
        ch.bookId === 'casebook-guide'
          ? `Casebook & PPCP DB • ${ch.pages}`
          : ch.bookId === 'dipiro-13th'
          ? `DiPiro 13th Ed DB • ${ch.pages}`
          : ch.bookId === 'accp-cardio-2026'
          ? `ACCP Cardiology 2026 DB • ${ch.pages}`
          : ch.bookId === 'notebooklm-hub'
          ? `Local Stewardship Hub • ${ch.pages}`
          : ch.bookId === 'hospital-compendium'
          ? `Hospital Dosing DB • ${ch.pages}`
          : `ACCP 2026 Vol. ${ch.volume} DB • pp. ${ch.pages}`;

      return {
        id: ch.id,
        sourceType,
        badge,
        category: ch.category,
        categoryAr: ch.categoryAr,
        title: ch.title,
        titleAr: ch.titleAr,
        summary: ch.summary,
        summaryAr: ch.summaryAr,
        pathophysiology: lang === 'ar' ? ch.pathophysiologyAr : ch.pathophysiology,
        algorithmSteps: lang === 'ar' ? ch.algorithmStepsAr : ch.algorithmSteps,
        quickTables: ch.quickTables || ([] as QuickReferenceTable[]),
        recommendations: lang === 'ar' ? ch.keyRecommendationsAr : ch.keyRecommendations,
        pearls: lang === 'ar' ? ch.clinicalPearlsAr : ch.clinicalPearls,
        evidenceLevel: ch.evidenceLevel,
        sourceUrl: ch.sourceUrl,
        authors: ch.authors,
        uan: ch.uan
      };
    }),
    ...HOSPITAL_GUIDELINES.map(g => ({
      id: g.id,
      sourceType: 'hospital' as const,
      badge: 'Hospital P&T Protocol DB',
      category: g.category,
      categoryAr: g.category,
      title: g.title,
      titleAr: g.titleAr,
      summary: g.summary,
      summaryAr: g.summary,
      pathophysiology: undefined,
      algorithmSteps: undefined,
      quickTables: [] as QuickReferenceTable[],
      recommendations: g.recommendations,
      pearls: [
        lang === 'ar'
          ? 'يجب توثيق مبرر استخدام Restricted Antimicrobials (Meropenem / Vancomycin) ومراجعة De-escalation خلال 72 ساعة.'
          : 'Automated 72-hour stewardship review applies to restricted broad-spectrum antimicrobials.'
      ],
      evidenceLevel: 'Hospital P&T Committee Mandate',
      sourceUrl: 'local://ref/chapter/notebooklm-icu-stewardship-hub',
      authors: undefined,
      uan: undefined
    }))
  ];

  const filteredItems = unifiedItems.filter(item => {
    if (selectedSourceFilter !== 'all' && item.sourceType !== selectedSourceFilter) return false;
    if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      return (
        item.title.toLowerCase().includes(term) ||
        item.titleAr.toLowerCase().includes(term) ||
        item.summary.toLowerCase().includes(term) ||
        item.summaryAr.toLowerCase().includes(term) ||
        item.recommendations.some(r => r.toLowerCase().includes(term)) ||
        item.pearls.some(p => p.toLowerCase().includes(term))
      );
    }
    return true;
  });

  const activeItem = filteredItems.find(i => i.id === activeItemId) || filteredItems[0] || unifiedItems[0];

  const handleCopyCitation = (id: string, text: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2200);
  };

  const handleAddCustomNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() || !noteContent.trim()) return;
    saveCustomUserReference({
      sourceId: noteSourceId,
      title: noteTitle.trim(),
      content: noteContent.trim(),
      tags: noteTags
        .split(',')
        .map(t => t.trim())
        .filter(Boolean)
    });
    setCustomNotes(getCustomUserReferences());
    setNoteTitle('');
    setNoteContent('');
    setNoteTags('');
    setIsAddNoteOpen(false);
  };

  const handleDeleteCustomNote = (id: string) => {
    const updated = deleteCustomUserReference(id);
    setCustomNotes(updated);
  };

  return (
    <div className="space-y-8">
      {/* Top Banner */}
      <div className="bg-[var(--clinical-navy,#173b57)] text-white rounded-[var(--clinical-radius-card,16px)] sm:rounded-[var(--clinical-radius-card,16px)] p-4 sm:p-6 shadow-xl border border-[var(--clinical-blue,#2456a6)]/30">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-[var(--clinical-band-sub,#c8d6e2)] text-[11px] sm:text-xs font-semibold mb-1.5">
              <Shield className="w-3.5 h-3.5 shrink-0" />
              <span>
                {lang === 'ar'
                  ? 'In-App Applied Reference Simulator & Knowledge Hub (5 Accredited Sources)'
                  : 'Interactive Applied Reference Simulator & In-App Knowledge Hub (5 Accredited Sources)'}
              </span>
            </div>
            <h2 className="font-[family-name:var(--clinical-font-display,serif)] text-lg sm:text-2xl font-bold leading-snug">
              {lang === 'ar'
                ? 'المحاكاة الإكلينيكية التطبيقية واستخراج المراجع حسب الحالة (DiPiro 13th • ACCP Cardiology 2026 • ACCP 2026)'
                : 'Applied Case-Driven Reference Simulator (DiPiro 13th • ACCP Cardiology 2026 • ACCP 2026)'}
            </h2>
            <p className="text-white/80 text-xs mt-1 max-w-4xl leading-relaxed">
              {lang === 'ar'
                ? 'استخرج الـ Dosing Regimens المخصصة لحالة المريض، والـ Stop/Hold Triggers، ومسارات الـ Clinical Algorithms، والـ Quick Reference Tables مباشرةً من المراجع الخمسة داخل التطبيق دون فتح ملفات PDF خارجية.'
                : 'Extract patient-tailored dosing, stop/hold triggers, step-by-step clinical algorithms, and quick reference tables directly from all 5 accredited sources inside the app without opening external PDFs.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto shrink-0">
            <button
              onClick={() => setIsAddNoteOpen(!isAddNoteOpen)}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 min-h-[42px] bg-[var(--clinical-icon-box,#eaf0f8)]0 hover:bg-blue-400 text-slate-950 px-3.5 py-2 rounded-[var(--clinical-radius-box,10px)] text-xs font-bold transition shadow-md"
            >
              <Plus className="w-4 h-4" />
              {lang === 'ar' ? '+ فهرسة Clinical Note' : '+ Index Reference Note'}
            </button>
            <button
              onClick={() => window.print()}
              className="flex items-center justify-center gap-2 min-h-[42px] bg-[var(--clinical-surface,#ffffff)]/10 hover:bg-[var(--clinical-surface,#ffffff)]/20 text-white px-3.5 py-2 rounded-[var(--clinical-radius-box,10px)] text-xs font-semibold border border-white/20 transition"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">{lang === 'ar' ? 'طباعة الخطة' : 'Print Plan'}</span>
            </button>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-white/15 text-[11px] text-[var(--clinical-band-sub,#c8d6e2)] font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums">
          ✓ Zero-PDF-Leave In-App Clinical Extraction Active
        </div>
      </div>

      {/* Redesign: stepped flow over the three workspace modes (one task per
          screen). The mode state itself is unchanged. */}
      <Stepper
        steps={[
          { id: 'library', labelAr: 'مجموعة المراجع الطبية', labelEn: 'Reference collection' },
          { id: 'simulator', labelAr: 'محاكي الحالات السريرية', labelEn: 'Case simulator' },
          { id: 'explorer', labelAr: `مستكشف الفصول (${unifiedItems.length})`, labelEn: `Chapter explorer (${unifiedItems.length})` }
        ]}
        current={viewMode === 'library' ? 0 : viewMode === 'simulator' ? 1 : 2}
        onStepChange={idx => setViewMode(idx === 0 ? 'library' : idx === 1 ? 'simulator' : 'explorer')}
        lang={lang}
      />

      {/* Accredited Reference Sources (Horizontal Snap Carousel on Android Mobile, 3-Col/6-Col Grid on Desktop) */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="font-[family-name:var(--clinical-font-display,serif)] text-xs sm:text-sm font-bold text-[var(--clinical-text,#172b3a)] flex items-center gap-2">
            <Library className="w-4 h-4 text-[var(--clinical-blue,#2456a6)] shrink-0" />
            <span>
              {lang === 'ar'
                ? 'قاعدة البيانات المرجعية المحلية المدمجة في التطبيق (6 Embedded Clinical Databases — بدون مغادرة لـ Google Drive):'
                : '6 Embedded In-App Clinical Reference Databases (100% Local Resolution — Zero External Drive Links):'}
            </span>
          </h3>
          <span className="text-[11px] font-bold text-[var(--clinical-blue,#2456a6)] lg:hidden">
            {lang === 'ar' ? 'اسحب أفقياً ⇆' : 'Swipe ⇆'}
          </span>
        </div>

        <div className="flex overflow-x-auto snap-x snap-mandatory gap-3 pb-2 no-scrollbar lg:grid lg:grid-cols-3">
          {PRIMARY_CLINICAL_REFERENCES.map(ref => (
            <div
              key={ref.id}
              className="min-w-[275px] sm:min-w-[300px] lg:min-w-0 snap-start bg-[var(--clinical-surface,#ffffff)] rounded-[var(--clinical-radius-card,16px)] p-4 border border-[var(--clinical-border,#e3e0d8)] shadow-xs flex flex-col justify-between space-y-3 hover:border-[var(--clinical-blue,#2456a6)]/60 transition"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-1 text-[11px] text-[var(--clinical-blue,#2456a6)] font-bold">
                  <span className="truncate">{lang === 'ar' ? ref.badgeAr : ref.badge}</span>
                  <span dir="ltr" className="text-[9px] font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums px-1.5 py-0.5 rounded bg-[var(--clinical-icon-box,#eaf0f8)] text-[var(--clinical-blue,#2456a6)] border border-[var(--clinical-border,#e3e0d8)]">
                    LOCAL DB
                  </span>
                </div>

                <h4 className="font-extrabold text-xs text-[var(--clinical-text,#172b3a)] leading-snug">
                  {lang === 'ar' ? ref.titleAr : ref.title}
                </h4>

                <p className="text-[11px] text-[var(--clinical-muted,#657786)] leading-relaxed line-clamp-2">
                  {lang === 'ar' ? ref.subtitleAr : ref.subtitle}
                </p>

                <ul className="space-y-1 pt-0.5">
                  {(lang === 'ar' ? ref.highlightsAr : ref.highlights).slice(0, 2).map((h, i) => (
                    <li key={i} className="text-[11px] text-[var(--clinical-muted,#657786)] flex items-start gap-1.5">
                      <span className="text-[var(--clinical-blue,#2456a6)] font-bold">•</span>
                      <span className="line-clamp-2">{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-2.5 border-t border-[var(--clinical-divider,#e2e2dc)] flex items-center gap-1.5">
                <button
                  onClick={() => {
                    const resolved = resolveLocalReference(ref.viewUrl);
                    setViewMode('explorer');
                    setSelectedCategory('all');
                    setSearchTerm('');
                    if (ref.id === 'clinical-casebook-guide') setSelectedSourceFilter('casebook');
                    else if (ref.id === 'dipiro-13th-ed') setSelectedSourceFilter('dipiro13');
                    else if (ref.id === 'accp-cardiology-2026') setSelectedSourceFilter('cardio2026');
                    else if (ref.id === 'accp-2026-vol1-vol2') setSelectedSourceFilter('vol1');
                    else if (ref.id === 'notebooklm-31c74a31' || ref.id === 'gdrive-clinical-ref-2') setSelectedSourceFilter('hospital');
                    else setSelectedSourceFilter('all');
                    setActiveItemId(resolved.chapter.id);
                    setMobileShowDetail(true);
                  }}
                  className="flex-1 min-h-[38px] inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-blue,#2456a6)] hover:brightness-95 text-white text-[11px] font-bold transition"
                >
                  <BookOpen className="w-3 h-3" />
                  <span>{lang === 'ar' ? 'فتح من قاعدة البيانات' : 'Open Local DB'}</span>
                </button>

                {onOpenLocalReference && (
                  <button
                    type="button"
                    onClick={() => onOpenLocalReference(ref.viewUrl)}
                    title={lang === 'ar' ? 'معاينة فورية للمرجع المحلي' : 'Quick Local Reader'}
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface-subtle,#f8fafb)] hover:bg-[var(--clinical-divider,#e2e2dc)] text-[var(--clinical-blue,#2456a6)] transition"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleExportLocalMonograph(ref.viewUrl)}
                  title={lang === 'ar' ? 'تصدير ملخص المرجع محلياً (.md)' : 'Export Local Monograph (.md)'}
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface-subtle,#f8fafb)] hover:bg-[var(--clinical-divider,#e2e2dc)] text-[var(--clinical-blue,#2456a6)] transition"
                >
                  <FileDown className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => handleCopyCitation(ref.id, ref.citationTemplate)}
                  title={lang === 'ar' ? 'نسخ Citation المحلي' : 'Copy Local Citation'}
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-[var(--clinical-radius-box,10px)] border border-[var(--clinical-border,#e3e0d8)] hover:bg-[var(--clinical-surface-subtle,#f8fafb)] text-[var(--clinical-muted,#657786)] transition"
                >
                  {copiedId === ref.id ? (
                    <Check className="w-3.5 h-3.5 text-[var(--clinical-blue,#2456a6)]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add Custom Reference Note Drawer */}
      {isAddNoteOpen && (
        <form
          onSubmit={handleAddCustomNote}
          className="bg-[var(--clinical-surface,#ffffff)] rounded-[var(--clinical-radius-card,16px)] p-4 sm:p-5 border-2 border-[var(--clinical-blue,#2456a6)]/40 shadow-lg space-y-4 text-xs"
        >
          <div className="flex items-center justify-between border-b border-[var(--clinical-divider,#e2e2dc)] pb-3">
            <div>
              <h4 className="font-[family-name:var(--clinical-font-display,serif)] font-bold text-sm text-[var(--clinical-text,#172b3a)]">
                {lang === 'ar'
                  ? 'إضافة وفهرسة Clinical Excerpt من المراجع الخمسة (DiPiro / ACCP / NotebookLM)'
                  : 'Index Clinical Excerpt from Accredited References'}
              </h4>
              <p className="text-[var(--clinical-muted,#657786)] mt-0.5">
                {lang === 'ar'
                  ? 'تُحفظ الملاحظات محلياً وتُستخدم تلقائياً كمرجع إضافي لـ Clinical Copilot أثناء الجولات.'
                  : 'Saved notes are indexed locally and automatically used by the AI Copilot and clinical search.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsAddNoteOpen(false)}
              className="text-[var(--clinical-muted,#657786)] hover:text-[var(--clinical-text,#172b3a)] p-2"
            >
              ✕
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold mb-1">
                {lang === 'ar' ? 'المصدر المرجعي المرتبط' : 'Linked Reference Source'}
              </label>
              <select
                value={noteSourceId}
                onChange={e => setNoteSourceId(e.target.value)}
                className="w-full min-h-[42px] p-2.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface-subtle,#f8fafb)] border border-[var(--clinical-border,#e3e0d8)] font-semibold"
              >
                {PRIMARY_CLINICAL_REFERENCES.map(r => (
                  <option key={r.id} value={r.id}>
                    {lang === 'ar' ? r.titleAr : r.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold mb-1">
                {lang === 'ar' ? 'عنوان الـ Protocol أو Excerpt' : 'Protocol / Excerpt Title'}
              </label>
              <input
                type="text"
                required
                value={noteTitle}
                onChange={e => setNoteTitle(e.target.value)}
                placeholder="e.g. IV-to-PO Switch Criteria or Hepatic Dosing Table..."
                className="w-full min-h-[42px] p-2.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface-subtle,#f8fafb)] border border-[var(--clinical-border,#e3e0d8)]"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold mb-1">
              {lang === 'ar' ? 'النص الإكلينيكي أو توصية الـ Dosing' : 'Clinical Excerpt / Dosing Content'}
            </label>
            <textarea
              rows={3}
              required
              value={noteContent}
              onChange={e => setNoteContent(e.target.value)}
              placeholder="Paste clinical recommendations, PK equations, or notes here..."
              className="w-full p-2.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface-subtle,#f8fafb)] border border-[var(--clinical-border,#e3e0d8)]"
            />
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <input
              type="text"
              value={noteTags}
              onChange={e => setNoteTags(e.target.value)}
              placeholder="Tags (e.g. vancomycin, hfref, dipiro)"
              className="flex-1 min-h-[42px] p-2.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface-subtle,#f8fafb)] border border-[var(--clinical-border,#e3e0d8)]"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setIsAddNoteOpen(false)}
                className="min-h-[42px] px-4 py-2 rounded-[var(--clinical-radius-box,10px)] border border-[var(--clinical-border,#e3e0d8)] font-semibold"
              >
                {lang === 'ar' ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="min-h-[42px] px-4 py-2 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-blue,#2456a6)] hover:brightness-95 text-white font-bold"
              >
                {lang === 'ar' ? 'حفظ وفهرسة' : 'Save & Index'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Custom Indexed Notes Display */}
      {customNotes.length > 0 && (
        <div className="bg-[var(--clinical-icon-box,#eaf0f8)]/60 rounded-[var(--clinical-radius-card,16px)] p-4 border border-[var(--clinical-border,#e3e0d8)] space-y-3">
          <h4 className="text-xs font-extrabold text-[var(--clinical-text,#172b3a)] flex items-center gap-2">
            <FileText className="w-4 h-4 text-[var(--clinical-blue,#2456a6)]" />
            {lang === 'ar'
              ? `المقتطفات المفهرسة محلياً من المراجع (${customNotes.length}):`
              : `Locally Indexed Excerpts from Reference Sources (${customNotes.length}):`}
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {customNotes.map(note => (
              <div
                key={note.id}
                className="bg-[var(--clinical-surface,#ffffff)] p-3.5 rounded-[var(--clinical-radius-box,10px)] border border-[var(--clinical-border,#e3e0d8)] text-xs flex justify-between items-start gap-3"
              >
                <div className="space-y-1">
                  <div className="font-bold text-[var(--clinical-text,#172b3a)]">{note.title}</div>
                  <p className="text-[var(--clinical-muted,#657786)] leading-relaxed whitespace-pre-line">
                    {note.content}
                  </p>
                  <div className="text-[10px] text-[var(--clinical-muted,#657786)] pt-1">
                    {note.sourceId} • {note.addedAt}
                  </div>
                </div>
                <button
                  onClick={() => handleDeleteCustomNote(note.id)}
                  className="text-[var(--clinical-muted,#657786)] hover:text-rose-600 p-1.5 shrink-0"
                  title={lang === 'ar' ? 'حذف' : 'Delete'}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =====================================================================
          MODE 0: IN-APP MEDICAL REFERENCE RECORDS (SOURCE LAYER SHOWN WHEN AVAILABLE)
         ===================================================================== */}
      {viewMode === 'library' && (
        <div className="space-y-4">
          <ClinicalLibraryViewer
            lang={lang}
            initialChapterId={libraryChapterId}
            onAskCopilot={onAskCopilotWithReference}
            onNavigateLocalRef={handleOpenInAppChapter}
          />
        </div>
      )}

      {/* =====================================================================
          MODE 1: APPLIED CASE-DRIVEN CLINICAL REFERENCE SIMULATOR
         ===================================================================== */}
      {viewMode === 'simulator' && (
        <div className="space-y-5 sm:space-y-6">
          <Stepper
            steps={[
              { id: 'scenario', labelAr: 'المريض والسيناريو', labelEn: 'Patient & scenario' },
              { id: 'params', labelAr: 'تعديل المؤشرات', labelEn: 'Adjust parameters' },
              { id: 'results', labelAr: 'النتائج المخصصة', labelEn: 'Tailored results' }
            ]}
            current={simStep}
            onStepChange={setSimStep}
            lang={lang}
          />
          {/* Control Panel: Patient Picker + Scenario Picker + What-If Triggers */}
          {simStep < 2 && (
          <div className="bg-[var(--clinical-surface,#ffffff)] rounded-[var(--clinical-radius-card,16px)] sm:rounded-[var(--clinical-radius-card,16px)] p-4 sm:p-6 border border-[var(--clinical-border,#e3e0d8)] shadow-xs space-y-5">
            {simStep === 0 && (
            <>
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[var(--clinical-divider,#e2e2dc)] pb-4">
              <div>
                <span className="text-[11px] font-extrabold  text-[var(--clinical-blue,#2456a6)] flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5" />
                  Real-Time Patient-Tailored Reference Extraction
                </span>
                <h3 className="font-[family-name:var(--clinical-font-display,serif)] text-sm sm:text-lg font-bold text-[var(--clinical-text,#172b3a)] mt-0.5">
                  {lang === 'ar'
                    ? 'اختر مريضاً من الأجنحة أو عدّل مؤشرات (CrCl, K+, SBP, INR) لاستخراج القرارات الدوائية المخصصة:'
                    : 'Select an inpatient or adjust vitals/labs (CrCl, K+, SBP, INR) to synthesize tailored decisions:'}
                </h3>
              </div>

              {/* Active Inpatient Selector */}
              {patients.length > 0 && (
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                  <span className="text-xs font-bold text-[var(--clinical-muted,#657786)] flex items-center gap-1 shrink-0">
                    <UserCheck className="w-4 h-4 text-[var(--clinical-blue,#2456a6)]" />
                    {lang === 'ar' ? 'تطبيق على مريض:' : 'Load Inpatient:'}
                  </span>
                  {patients.map(pt => (
                    <button
                      key={pt.id}
                      onClick={() => handleSelectPatientForSim(pt.id)}
                      className={`min-h-[38px] px-3 py-1.5 rounded-[var(--clinical-radius-box,10px)] text-xs font-bold whitespace-nowrap transition border ${
                        selectedPatientId === pt.id
                          ? 'bg-[var(--clinical-blue,#2456a6)] text-white border-[var(--clinical-blue,#2456a6)] shadow-xs'
                          : 'bg-[var(--clinical-surface-subtle,#f8fafb)] text-[var(--clinical-text,#172b3a)] border-[var(--clinical-border,#e3e0d8)] hover:bg-[var(--clinical-surface-subtle,#f8fafb)]'
                      }`}
                    >
                      {lang === 'ar' ? pt.name.split(' ').slice(0, 2).join(' ') : pt.nameEn} ({pt.ward})
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 5 Clinical Pathophysiology Scenarios */}
            <div className="space-y-2">
              <label className="block text-xs font-extrabold text-[var(--clinical-text,#172b3a)]">
                {lang === 'ar'
                  ? '1. المسار الإكلينيكي للحالة (Clinical Pathophysiology Scenario):'
                  : '1. Clinical Pathophysiology Scenario:'}
              </label>
              <div className="flex overflow-x-auto snap-x gap-2.5 pb-1 no-scrollbar sm:grid sm:grid-cols-2 lg:grid-cols-5">
                {(
                  [
                    {
                      id: 'icu_hap_sepsis_aki' as const,
                      titleAr: 'Severe HAP / Sepsis + AKI + Vancomycin/Meropenem PK',
                      titleEn: 'Sepsis + AKI + Vancomycin/Beta-Lactam PK',
                      books: 'DiPiro Ch.54/118 • ACCP Vol.2'
                    },
                    {
                      id: 'hfref_adhf_cardiorenal' as const,
                      titleAr: 'HFrEF (4 Pillars GDMT) + ADHF & Cardiorenal Syndrome',
                      titleEn: 'HFrEF 4-Pillar GDMT & Cardiorenal',
                      books: 'DiPiro Ch.32 • ACCP Cardio'
                    },
                    {
                      id: 'acs_nstemi_dapt' as const,
                      titleAr: 'NSTEMI / Post-PCI + P2Y12 Switching & Aspirin Allergy',
                      titleEn: 'ACS/PCI + P2Y12 & Aspirin Allergy',
                      books: 'ACCP Cardio Ch.5 • DiPiro'
                    },
                    {
                      id: 'afib_anticoag_interaction' as const,
                      titleAr: 'AFib Anticoagulation + Warfarin/Amiodarone CYP2C9 DDI',
                      titleEn: 'AFib + DOAC/Warfarin-Amiodarone',
                      books: 'ACCP Cardio Ch.2-3 • Vol.1'
                    },
                    {
                      id: 'cirrhosis_ascites_he' as const,
                      titleAr: 'Decompensated Cirrhosis + Ascites, HE & HRS-AKI',
                      titleEn: 'Decompensated Cirrhosis + Ascites/HE',
                      books: 'DiPiro Ch.46 • ACCP Vol.2'
                    }
                  ]
                ).map(sc => (
                  <button
                    key={sc.id}
                    onClick={() => handleScenarioChange(sc.id)}
                    className={`min-w-[235px] sm:min-w-0 snap-start p-3 rounded-[var(--clinical-radius-card,16px)] border text-right transition flex flex-col justify-between ${
                      simParams.scenarioId === sc.id
                        ? 'bg-[var(--clinical-icon-box,#eaf0f8)] border-[var(--clinical-blue,#2456a6)] ring-1 ring-[var(--clinical-blue,#2456a6)]'
                        : 'bg-[var(--clinical-surface-subtle,#f8fafb)]/70 border-[var(--clinical-border,#e3e0d8)] hover:border-[var(--clinical-divider,#e2e2dc)]'
                    }`}
                  >
                    <div className="font-bold text-xs text-[var(--clinical-text,#172b3a)] leading-snug">
                      {lang === 'ar' ? sc.titleAr : sc.titleEn}
                    </div>
                    <div dir="ltr" className="text-[10px] font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums text-[var(--clinical-blue,#2456a6)] mt-2">
                      {sc.books}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            </>
            )}
            {simStep === 1 && (
            <>
            {/* Interactive Sliders & Clinical Toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-1">
              {/* CrCl & SCr */}
              <div className="p-3.5 rounded-[var(--clinical-radius-card,16px)] bg-[var(--clinical-surface-subtle,#f8fafb)]/60 border border-[var(--clinical-border,#e3e0d8)] space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-[var(--clinical-text,#172b3a)]">CrCl (Cockcroft-Gault):</span>
                  <span
                    dir="ltr"
                    className={`font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums font-extrabold text-sm ${
                      simParams.crcl < 30 ? 'text-[var(--clinical-danger,#a52a24)]' : 'text-[var(--clinical-blue,#2456a6)]'
                    }`}
                  >
                    {simParams.crcl} mL/min
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={120}
                  step={1}
                  value={Math.round(simParams.crcl)}
                  onChange={e => {
                    const crcl = Number(e.target.value);
                    const estScr = Number(Math.max(0.6, 95 / Math.max(crcl, 10)).toFixed(1));
                    setSimParams({ ...simParams, crcl, serumCr: estScr });
                  }}
                  className="w-full accent-[var(--clinical-blue,#2456a6)] h-2"
                />
                <div dir="ltr" className="flex justify-between text-[10px] text-[var(--clinical-muted,#657786)] font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums">
                  <span>ESRD (10)</span>
                  <span>SCr: {simParams.serumCr} mg/dL</span>
                  <span>Normal (120)</span>
                </div>
              </div>

              {/* Serum Potassium (K+) */}
              <div className="p-3.5 rounded-[var(--clinical-radius-card,16px)] bg-[var(--clinical-surface-subtle,#f8fafb)]/60 border border-[var(--clinical-border,#e3e0d8)] space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-[var(--clinical-text,#172b3a)]">Serum Potassium (K+):</span>
                  <span
                    dir="ltr"
                    className={`font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums font-extrabold text-sm ${
                      simParams.potassium >= 5.5 || simParams.potassium < 3.5
                        ? 'text-[var(--clinical-danger,#a52a24)]'
                        : 'text-[var(--clinical-blue,#2456a6)]'
                    }`}
                  >
                    {simParams.potassium} mEq/L
                  </span>
                </div>
                <input
                  type="range"
                  min={2.5}
                  max={6.8}
                  step={0.1}
                  value={simParams.potassium}
                  onChange={e => setSimParams({ ...simParams, potassium: Number(e.target.value) })}
                  className="w-full accent-[var(--clinical-blue,#2456a6)] h-2"
                />
                <div dir="ltr" className="flex justify-between text-[10px] text-[var(--clinical-muted,#657786)] font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums">
                  <span>Hypo (2.5)</span>
                  <span>Hold MRA &gt;5.0</span>
                  <span>Hyper (6.8)</span>
                </div>
              </div>

              {/* Systolic BP & LVEF */}
              <div className="p-3.5 rounded-[var(--clinical-radius-card,16px)] bg-[var(--clinical-surface-subtle,#f8fafb)]/60 border border-[var(--clinical-border,#e3e0d8)] space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-[var(--clinical-text,#172b3a)]">Systolic BP / LVEF:</span>
                  <span
                    dir="ltr"
                    className={`font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums font-extrabold text-sm ${
                      simParams.sbp < 90 ? 'text-[var(--clinical-danger,#a52a24)]' : 'text-[var(--clinical-blue,#2456a6)]'
                    }`}
                  >
                    {simParams.sbp} mmHg • EF {simParams.lvef}%
                  </span>
                </div>
                <input
                  type="range"
                  min={70}
                  max={160}
                  step={2}
                  value={simParams.sbp}
                  onChange={e => setSimParams({ ...simParams, sbp: Number(e.target.value) })}
                  className="w-full accent-[var(--clinical-blue,#2456a6)] h-2"
                />
                <div dir="ltr" className="flex justify-between text-[10px] text-[var(--clinical-muted,#657786)] font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums">
                  <span>Shock (70)</span>
                  <span>Wt: {simParams.weightKg} kg</span>
                  <span>HTN (160)</span>
                </div>
              </div>

              {/* Sodium / INR / Child-Pugh */}
              <div className="p-3.5 rounded-[var(--clinical-radius-card,16px)] bg-[var(--clinical-surface-subtle,#f8fafb)]/60 border border-[var(--clinical-border,#e3e0d8)] space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-[var(--clinical-text,#172b3a)]">Serum Na+ / INR:</span>
                  <span
                    dir="ltr"
                    className={`font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums font-extrabold text-sm ${
                      simParams.sodium < 125 || simParams.inr > 3.5
                        ? 'text-[var(--clinical-danger,#a52a24)]'
                        : 'text-[var(--clinical-blue,#2456a6)]'
                    }`}
                  >
                    Na {simParams.sodium} • INR {simParams.inr}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-[10px] text-[var(--clinical-muted,#657786)] block">Na+ (mEq/L)</span>
                    <input
                      type="number"
                      min={112}
                      max={155}
                      value={simParams.sodium}
                      onChange={e => setSimParams({ ...simParams, sodium: Number(e.target.value) })}
                      className="w-full p-1.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface,#ffffff)] border border-[var(--clinical-border,#e3e0d8)] text-xs font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-[var(--clinical-muted,#657786)] block">INR</span>
                    <input
                      type="number"
                      step={0.1}
                      min={0.9}
                      max={9.0}
                      value={simParams.inr}
                      onChange={e => setSimParams({ ...simParams, inr: Number(e.target.value) })}
                      className="w-full p-1.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface,#ffffff)] border border-[var(--clinical-border,#e3e0d8)] text-xs font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Clinical Risk Flags & "What-If" Simulation Buttons */}
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 pt-2 border-t border-[var(--clinical-divider,#e2e2dc)]">
              {/* Checkboxes */}
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold text-[var(--clinical-text,#172b3a)]">
                  <input
                    type="checkbox"
                    checked={simParams.hasPenicillinAnaphylaxis}
                    onChange={e => setSimParams({ ...simParams, hasPenicillinAnaphylaxis: e.target.checked })}
                    className="rounded text-[var(--clinical-blue,#2456a6)] w-4 h-4"
                  />
                  <span>Penicillin IgE Anaphylaxis</span>
                </label>

                <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold text-[var(--clinical-text,#172b3a)]">
                  <input
                    type="checkbox"
                    checked={simParams.hasAspirinAllergy}
                    onChange={e => setSimParams({ ...simParams, hasAspirinAllergy: e.target.checked })}
                    className="rounded text-[var(--clinical-blue,#2456a6)] w-4 h-4"
                  />
                  <span>Aspirin Bronchospasm</span>
                </label>

                <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold text-[var(--clinical-text,#172b3a)]">
                  <input
                    type="checkbox"
                    checked={simParams.onAmiodarone}
                    onChange={e => setSimParams({ ...simParams, onAmiodarone: e.target.checked })}
                    className="rounded text-[var(--clinical-blue,#2456a6)] w-4 h-4"
                  />
                  <span>On Amiodarone</span>
                </label>

                <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold text-[var(--clinical-danger,#a52a24)]">
                  <input
                    type="checkbox"
                    checked={simParams.hasActiveBleed}
                    onChange={e => setSimParams({ ...simParams, hasActiveBleed: e.target.checked })}
                    className="rounded text-[var(--clinical-danger,#a52a24)] w-4 h-4"
                  />
                  <span>Active Major Bleed</span>
                </label>
              </div>

              {/* 1-Click "What-If" Simulation Triggers */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar w-full lg:w-auto pb-1">
                <span className="text-[11px] font-extrabold text-[var(--clinical-warning,#805600)] flex items-center gap-1 shrink-0">
                  <Zap className="w-3.5 h-3.5" />
                  {lang === 'ar' ? 'محاكاة "What-If":' : 'What-If:'}
                </span>

                <button
                  onClick={() => applyWhatIfPreset('hyperkalemia')}
                  className="px-2.5 py-1.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-danger-soft,#fff0ef)] hover:brightness-95 text-[var(--clinical-danger,#a52a24)] dark:text-[var(--clinical-danger-soft,#fff0ef)] border border-[var(--clinical-danger,#a52a24)]/30 text-[11px] font-bold whitespace-nowrap transition"
                >
                  K+ = 5.8 mEq/L
                </button>

                <button
                  onClick={() => applyWhatIfPreset('cardiogenic-shock')}
                  className="px-2.5 py-1.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-warning-soft,#fff5db)] hover:bg-[var(--clinical-warning-soft,#fff5db)] text-[var(--clinical-warning,#805600)] dark:text-[var(--clinical-amber,#d9a441)] border border-[var(--clinical-border,#e3e0d8)] text-[11px] font-bold whitespace-nowrap transition"
                >
                  SBP = 82 (Cold & Wet)
                </button>

                <button
                  onClick={() => applyWhatIfPreset('septic-anuria')}
                  className="px-2.5 py-1.5 rounded-[var(--clinical-radius-box,10px)] bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 text-[11px] font-bold whitespace-nowrap transition"
                >
                  Septic AKI (CrCl 16)
                </button>

                <button
                  onClick={() => applyWhatIfPreset('warfarin-supratherapeutic')}
                  className="px-2.5 py-1.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-danger-soft,#fff0ef)] hover:brightness-95 text-[var(--clinical-danger,#a52a24)] dark:text-[var(--clinical-danger-soft,#fff0ef)] border border-[var(--clinical-danger,#a52a24)]/30 text-[11px] font-bold whitespace-nowrap transition"
                >
                  INR = 5.4 + Bleed
                </button>

                <button
                  onClick={() => applyWhatIfPreset('cirrhosis-hyponatremia-hrs')}
                  className="px-2.5 py-1.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-icon-box,#eaf0f8)] hover:brightness-95 text-[var(--clinical-blue,#2456a6)] dark:text-[var(--clinical-band-sub,#c8d6e2)] border border-[var(--clinical-border,#e3e0d8)] text-[11px] font-bold whitespace-nowrap transition"
                >
                  HRS-AKI (Na+ 121)
                </button>

                {patients[0] && (
                  <button
                    onClick={() => handleSelectPatientForSim(patients[0].id)}
                    title={lang === 'ar' ? 'إعادة ضبط' : 'Reset'}
                    className="p-2 rounded-[var(--clinical-radius-box,10px)] border border-[var(--clinical-border,#e3e0d8)] text-[var(--clinical-muted,#657786)] hover:text-[var(--clinical-text,#172b3a)] shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
            </>
            )}
          </div>
          )}

          {/* Simulation Results Grid */}
          {simStep === 2 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
            {/* Left 7 Cols: Prioritized Clinical Decisions + Active Algorithm Branch */}
            <div className="lg:col-span-7 space-y-5">
              {/* Active Case Summary Banner */}
              <div className="p-4 sm:p-5 rounded-[var(--clinical-radius-card,16px)] bg-[var(--clinical-navy,#173b57)] text-white border border-[var(--clinical-blue,#2456a6)]/30 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[var(--clinical-band-sub,#c8d6e2)] ">
                    Active Case Pharmacotherapy & PK Synthesis
                  </span>
                  <span dir="ltr" className="text-[11px] font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums bg-[var(--clinical-blue,#2456a6)]/20 text-[var(--clinical-band-sub,#c8d6e2)] px-2.5 py-0.5 rounded-full">
                    CrCl: {simParams.crcl} mL/min • K+: {simParams.potassium} • SBP: {simParams.sbp}
                  </span>
                </div>
                <h4 className="font-[family-name:var(--clinical-font-display,serif)] font-bold text-sm sm:text-base text-white leading-snug">
                  {lang === 'ar' ? simulationResult.headlineAr : simulationResult.headlineEn}
                </h4>
                <div className="text-xs text-blue-100/90 leading-relaxed font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums bg-[var(--clinical-surface,#ffffff)]/5 p-3 rounded-[var(--clinical-radius-box,10px)] border border-white/10">
                  <GitBranch className="w-3.5 h-3.5 inline mr-1 text-[var(--clinical-amber,#d9a441)]" />
                  {(lang === 'ar'
                    ? simulationResult.activeAlgorithmBranchAr
                    : simulationResult.activeAlgorithmBranchEn
                  ).join(' ➔ ')}
                </div>
              </div>

              {/* Prioritized Decisions List */}
              <div className="bg-[var(--clinical-surface,#ffffff)] rounded-[var(--clinical-radius-card,16px)] p-4 sm:p-5 border border-[var(--clinical-border,#e3e0d8)] shadow-xs space-y-4">
                <h4 className="font-[family-name:var(--clinical-font-display,serif)] font-bold text-sm text-[var(--clinical-text,#172b3a)] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-[var(--clinical-amber,#d9a441)] shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? `القرارات الدوائية وتعديلات الجرعات المستخرجة للحالة (${simulationResult.immediateActions.length}):`
                      : `Patient-Tailored Clinical Decisions & Dosing Adjustments (${simulationResult.immediateActions.length}):`}
                  </span>
                </h4>

                <div className="space-y-3">
                  {simulationResult.immediateActions.map((act, idx) => {
                    const badgeStyle =
                      act.priority === 'STOP_HOLD'
                        ? 'bg-[var(--clinical-danger-soft,#fff0ef)] text-[var(--clinical-danger,#a52a24)] dark:text-[var(--clinical-danger-soft,#fff0ef)] border-[var(--clinical-danger,#a52a24)]/30'
                        : act.priority === 'DOSE_ADJUST'
                        ? 'bg-[var(--clinical-warning-soft,#fff5db)] text-[var(--clinical-warning,#805600)] dark:text-[var(--clinical-amber,#d9a441)] border-[var(--clinical-border,#e3e0d8)]'
                        : act.priority === 'START_ESCALATE'
                        ? 'bg-[var(--clinical-icon-box,#eaf0f8)] text-[var(--clinical-blue,#2456a6)] dark:text-[var(--clinical-band-sub,#c8d6e2)] border-[var(--clinical-border,#e3e0d8)]'
                        : 'bg-[var(--clinical-icon-box,#eaf0f8)] text-[var(--clinical-blue,#2456a6)] border-[var(--clinical-border,#e3e0d8)]';

                    return (
                      <div
                        key={idx}
                        className="p-3.5 sm:p-4 rounded-[var(--clinical-radius-card,16px)] bg-[var(--clinical-surface-subtle,#f8fafb)]/50 border border-[var(--clinical-border,#e3e0d8)] space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border ${badgeStyle}`}>
                            {lang === 'ar' ? act.priorityLabelAr : act.priorityLabelEn}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onOpenLocalReference
                                ? onOpenLocalReference(act.sourceUrl)
                                : handleOpenInAppChapter(act.sourceUrl)
                            }
                            dir="ltr"
                            className="inline-flex items-center gap-1 text-[11px] font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums font-bold text-[var(--clinical-blue,#2456a6)] bg-[var(--clinical-icon-box,#eaf0f8)] hover:brightness-95 px-2.5 py-1 rounded-[var(--clinical-radius-box,10px)] border border-[var(--clinical-border,#e3e0d8)]/60 transition"
                            title={lang === 'ar' ? 'فتح الاستدلال من قاعدة البيانات المحلية' : 'Open Local Reference Chapter'}
                          >
                            <BookOpen className="w-3 h-3 shrink-0" />
                            <span>{act.citationBadge}</span>
                          </button>
                        </div>

                        <div className="text-xs font-extrabold text-[var(--clinical-blue,#2456a6)] dark:text-[var(--clinical-band-sub,#c8d6e2)]" dir="ltr">
                          Target: {act.drugOrTarget}
                        </div>

                        <div className="font-extrabold text-xs sm:text-sm text-[var(--clinical-text,#172b3a)] leading-snug">
                          {lang === 'ar' ? act.actionAr : act.actionEn}
                        </div>

                        <p className="text-xs text-[var(--clinical-muted,#657786)] leading-relaxed">
                          {lang === 'ar' ? act.rationaleAr : act.rationaleEn}
                        </p>

                        <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenInAppChapter(act.sourceUrl)}
                            className="min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-divider,#e2e2dc)]/80 hover:bg-[var(--clinical-divider,#e2e2dc)]/80 text-[var(--clinical-text,#172b3a)] text-[11px] font-bold transition"
                          >
                            <BookOpen className="w-3.5 h-3.5 text-[var(--clinical-blue,#2456a6)]" />
                            <span>{lang === 'ar' ? 'فتح الفصل المحلي' : 'Open Local Chapter'}</span>
                          </button>

                          {onAddIntervention && (
                            <button
                              onClick={() => handleLogSimulatedIntervention(idx)}
                              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-blue,#2456a6)] hover:brightness-95 text-white text-[11px] font-bold transition shadow-xs"
                            >
                              {loggedActionIndex === idx ? (
                                <>
                                  <Check className="w-3.5 h-3.5" />
                                  <span>{lang === 'ar' ? 'تم التوثيق في السجل!' : 'Logged to Interventions!'}</span>
                                </>
                              ) : (
                                <>
                                  <Plus className="w-3.5 h-3.5" />
                                  <span>{lang === 'ar' ? 'توثيق كـ Clinical Intervention (DRP)' : 'Log as DRP Intervention'}</span>
                                </>
                              )}
                            </button>
                          )}
                          {simAuthError && (
                            <div role="alert" className="w-full rounded-[var(--clinical-radius-box,10px)] border border-[var(--clinical-danger)]/30 bg-[var(--clinical-danger-soft,#fff0ef)] px-3 py-2 text-[11px] font-semibold text-[var(--clinical-danger,#a52a24)] dark:text-[var(--clinical-danger-soft,#fff0ef)]">
                              {simAuthError}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Ready SOAP Note Extracted from Simulation */}
              <div className="bg-[var(--clinical-surface,#ffffff)] rounded-[var(--clinical-radius-card,16px)] p-4 sm:p-5 border border-[var(--clinical-border,#e3e0d8)] shadow-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-extrabold text-xs  text-[var(--clinical-blue,#2456a6)] flex items-center gap-1.5">
                    <FileText className="w-4 h-4" />
                    {lang === 'ar' ? 'ملاحظة SOAP Note الموثقة جاهزة للنسخ:' : 'Ready-to-Copy Grounded SOAP Plan:'}
                  </h4>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() =>
                        handleCopyCitation(
                          'soap-sim',
                          lang === 'ar' ? simulationResult.readySoapPlanAr : simulationResult.readySoapPlanEn
                        )
                      }
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--clinical-radius-box,10px)] border border-[var(--clinical-border,#e3e0d8)] text-xs font-bold text-[var(--clinical-text,#172b3a)] hover:bg-[var(--clinical-surface-subtle,#f8fafb)]"
                    >
                      {copiedId === 'soap-sim' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[var(--clinical-blue,#2456a6)]" />
                          <span className="text-[var(--clinical-blue,#2456a6)]">{lang === 'ar' ? 'تم النسخ' : 'Copied'}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>{lang === 'ar' ? 'نسخ SOAP Note' : 'Copy SOAP Plan'}</span>
                        </>
                      )}
                    </button>

                    {onAskCopilotWithReference && (
                      <button
                        onClick={() =>
                          onAskCopilotWithReference(
                            lang === 'ar'
                              ? `بناءً على محاكاة الحالة (${simulationResult.headlineAr}) مع CrCl ${simParams.crcl} mL/min و K+ ${simParams.potassium} mEq/L، اشرح لي التفصيل الحركي (PK/PD) وخطة الـ TDM اليومية وفق DiPiro 13th Ed و ACCP 2026.`
                              : `Based on this simulated case (${simulationResult.headlineEn}) with CrCl ${simParams.crcl} mL/min and K+ ${simParams.potassium} mEq/L, explain the detailed PK rationale and daily monitoring plan per DiPiro 13th Ed and ACCP 2026.`
                          )
                        }
                        className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-blue,#2456a6)] hover:brightness-95 text-white text-xs font-bold transition"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{lang === 'ar' ? 'مناقشة مع Clinical Copilot' : 'Discuss with Copilot'}</span>
                      </button>
                    )}
                  </div>
                </div>
                <pre className="p-3.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface-subtle,#f8fafb)]/70 border border-[var(--clinical-border,#e3e0d8)]/70 text-xs text-[var(--clinical-text,#172b3a)] whitespace-pre-wrap font-sans leading-relaxed">
                  {lang === 'ar' ? simulationResult.readySoapPlanAr : simulationResult.readySoapPlanEn}
                </pre>
              </div>
            </div>

            {/* Right 5 Cols: Side-by-Side Reference Synthesis & In-App Quick Dosing Tables */}
            <div className="lg:col-span-5 space-y-5">
              <div className="bg-[var(--clinical-surface,#ffffff)] rounded-[var(--clinical-radius-card,16px)] p-4 sm:p-5 border border-[var(--clinical-border,#e3e0d8)] shadow-xs space-y-4">
                <h4 className="font-[family-name:var(--clinical-font-display,serif)] font-bold text-sm text-[var(--clinical-text,#172b3a)] flex items-center gap-2">
                  <Library className="w-4 h-4 text-[var(--clinical-blue,#2456a6)] shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'المقتطفات المخصصة لحالة المريض من كل مرجع (Multi-Book Synthesis):'
                      : 'Side-by-Side Reference Synthesis Tailored to This Patient:'}
                  </span>
                </h4>

                <div className="space-y-3">
                  {simulationResult.referenceExtracts.map((ext, i) => (
                    <div
                      key={i}
                      className="p-4 rounded-[var(--clinical-radius-card,16px)] border border-[var(--clinical-blue,#2456a6)]/30 bg-[var(--clinical-icon-box,#eaf0f8)]/30 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-[var(--clinical-blue,#2456a6)] dark:text-[var(--clinical-band-sub,#c8d6e2)]">
                          📘 {lang === 'ar' ? ext.sourceBadgeAr : ext.sourceBadge}
                        </span>
                        <span
                          dir="ltr"
                          className="text-[10px] font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums bg-[var(--clinical-surface,#ffffff)] px-2 py-0.5 rounded border border-[var(--clinical-border,#e3e0d8)] text-[var(--clinical-muted,#657786)]"
                        >
                          {ext.pages}
                        </span>
                      </div>

                      <div className="text-[11px] font-bold text-[var(--clinical-text,#172b3a)]">
                        {lang === 'ar' ? ext.chapterTitleAr : ext.chapterTitle}
                      </div>

                      <div className="text-[11px] text-[var(--clinical-blue,#2456a6)] font-semibold">
                        {lang === 'ar' ? ext.roleInCaseAr : ext.roleInCaseEn}
                      </div>

                      <ul className="space-y-1.5 pt-1">
                        {(lang === 'ar' ? ext.tailoredExtractAr : ext.tailoredExtractEn).map((bullet, bIdx) => (
                          <li key={bIdx} className="text-xs text-[var(--clinical-text,#172b3a)] leading-relaxed flex items-start gap-1.5">
                            <span className="text-[var(--clinical-blue,#2456a6)] font-bold">•</span>
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="pt-2 border-t border-[var(--clinical-blue,#2456a6)]/20 flex items-center justify-between gap-2">
                        <span dir="ltr" className="text-[10px] font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums text-[var(--clinical-muted,#657786)] truncate">
                          {ext.sourceUrl}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onOpenLocalReference
                              ? onOpenLocalReference(ext.sourceUrl)
                              : handleOpenInAppChapter(ext.sourceUrl)
                          }
                          className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-blue,#2456a6)] hover:brightness-95 text-white text-[11px] font-bold transition"
                        >
                          <BookOpen className="w-3 h-3" />
                          <span>{lang === 'ar' ? 'فتح الفصل الكامل محلياً' : 'Open Local Chapter'}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* In-App Quick Dosing Tables */}
              {simulationResult.quickDosingTables.length > 0 && (
                <div className="bg-[var(--clinical-surface,#ffffff)] rounded-[var(--clinical-radius-card,16px)] p-4 sm:p-5 border border-[var(--clinical-border,#e3e0d8)] shadow-xs space-y-4">
                  <h4 className="font-[family-name:var(--clinical-font-display,serif)] font-bold text-sm text-[var(--clinical-text,#172b3a)] flex items-center gap-2">
                    <Table className="w-4 h-4 text-[var(--clinical-blue,#2456a6)] shrink-0" />
                    <span>
                      {lang === 'ar'
                        ? 'الجداول المرجعية السريعة المستخرجة للحالة (Quick Reference Tables):'
                        : 'In-App Quick Dosing & Decision Tables:'}
                    </span>
                  </h4>

                  {simulationResult.quickDosingTables.map((tbl, tIdx) => (
                    <div key={tIdx} className="space-y-2">
                      <div className="text-xs font-bold text-[var(--clinical-blue,#2456a6)]">
                        {lang === 'ar' ? tbl.titleAr : tbl.title}
                      </div>
                      <div className="overflow-x-auto rounded-[var(--clinical-radius-box,10px)] border border-[var(--clinical-border,#e3e0d8)]">
                        <table className="w-full text-[11px] text-right">
                          <thead className="bg-[var(--clinical-surface-subtle,#f8fafb)] text-[var(--clinical-text,#172b3a)] font-bold">
                            <tr>
                              {(lang === 'ar' ? tbl.headersAr : tbl.headers).map((h, hIdx) => (
                                <th key={hIdx} className="p-2.5 border-b border-[var(--clinical-border,#e3e0d8)] whitespace-nowrap">
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[var(--clinical-divider,#e2e2dc)]">
                            {(lang === 'ar' ? tbl.rowsAr : tbl.rows).map((row, rIdx) => (
                              <tr
                                key={rIdx}
                                className="hover:bg-[var(--clinical-surface-subtle,#f8fafb)]/50 text-[var(--clinical-text,#172b3a)]"
                              >
                                {row.map((cell, cIdx) => (
                                  <td
                                    key={cIdx}
                                    className={`p-2.5 ${cIdx === 0 ? 'font-bold text-[var(--clinical-text,#172b3a)]' : ''}`}
                                  >
                                    {cell}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          )}
          <StepperNav
            current={simStep}
            total={3}
            onBack={() => setSimStep(step => Math.max(step - 1, 0))}
            onNext={() => setSimStep(step => Math.min(step + 1, 2))}
            lang={lang}
          />
        </div>
      )}

      {/* =====================================================================
          MODE 2: IN-APP BOOK, ALGORITHM & QUICK TABLE EXPLORER
         ===================================================================== */}
      {viewMode === 'explorer' && (
        <div className="space-y-5">
          {/* Source Filter Tabs + Specialty Filter + Search */}
          <div className="space-y-3 bg-[var(--clinical-surface,#ffffff)] p-3.5 sm:p-4 rounded-[var(--clinical-radius-card,16px)] border border-[var(--clinical-border,#e3e0d8)] shadow-xs">
            <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
              <div className="flex gap-1.5 p-1 bg-[var(--clinical-surface-subtle,#f8fafb)] rounded-[var(--clinical-radius-box,10px)] overflow-x-auto no-scrollbar">
                {(
                  [
                    { id: 'all', labelAr: `كل المراجع (${unifiedItems.length})`, labelEn: `All Books (${unifiedItems.length})` },
                    { id: 'casebook', labelAr: 'Casebook & PPCP', labelEn: 'Casebook & PPCP' },
                    { id: 'dipiro13', labelAr: 'DiPiro 13th Ed', labelEn: 'DiPiro 13th Ed' },
                    { id: 'cardio2026', labelAr: 'ACCP Cardiology 2026', labelEn: 'ACCP Cardiology 2026' },
                    { id: 'vol1', labelAr: 'ACCP 2026 Vol. 1', labelEn: 'ACCP 2026 Vol. 1' },
                    { id: 'vol2', labelAr: 'ACCP 2026 Vol. 2', labelEn: 'ACCP 2026 Vol. 2' },
                    { id: 'hospital', labelAr: 'Hospital & Stewardship DB', labelEn: 'Hospital & Stewardship DB' }
                  ] as const
                ).map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setSelectedSourceFilter(tab.id);
                      setMobileShowDetail(false);
                    }}
                    className={`min-h-[36px] px-3 py-1.5 rounded-[var(--clinical-radius-box,10px)] text-xs font-bold whitespace-nowrap transition ${
                      selectedSourceFilter === tab.id
                        ? 'bg-[var(--clinical-surface,#ffffff)] text-[var(--clinical-blue,#2456a6)] shadow-xs'
                        : 'text-[var(--clinical-muted,#657786)] hover:text-[var(--clinical-text,#172b3a)]'
                    }`}
                  >
                    {lang === 'ar' ? tab.labelAr : tab.labelEn}
                  </button>
                ))}
              </div>

              <div className="relative w-full lg:w-80">
                <Search className="w-4 h-4 absolute right-3 top-2.5 text-[var(--clinical-muted,#657786)]" />
                <input
                  type="text"
                  placeholder={
                    lang === 'ar'
                      ? 'ابحث في DiPiro 13th, ACCP Cardiology, الجداول...'
                      : 'Search DiPiro 13th, ACCP Cardiology, tables...'
                  }
                  value={searchTerm}
                  onChange={e => {
                    setSearchTerm(e.target.value);
                    setMobileShowDetail(false);
                  }}
                  className="w-full min-h-[40px] text-xs pl-3 pr-9 py-2 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface-subtle,#f8fafb)] border border-[var(--clinical-border,#e3e0d8)]"
                />
              </div>
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
              {categories.map((c, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setSelectedCategory(c);
                    setMobileShowDetail(false);
                  }}
                  className={`min-h-[36px] px-3 py-1.5 rounded-[var(--clinical-radius-box,10px)] text-xs font-semibold whitespace-nowrap transition border ${
                    selectedCategory === c
                      ? 'bg-[var(--clinical-blue,#2456a6)] text-white border-[var(--clinical-blue,#2456a6)]'
                      : 'bg-[var(--clinical-surface-subtle,#f8fafb)]/70 text-[var(--clinical-text,#172b3a)] border-[var(--clinical-border,#e3e0d8)] hover:bg-[var(--clinical-surface-subtle,#f8fafb)]'
                  }`}
                >
                  {c === 'all' ? (lang === 'ar' ? 'جميع التخصصات (All Specialties)' : 'All Clinical Specialties') : c}
                </button>
              ))}
            </div>
          </div>

          {/* Main Master-Detail Grid (On Android Mobile: Toggles cleanly between Chapter List and Chapter Reader) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left List of Chapters & Guidelines */}
            <div
              className={`lg:col-span-5 space-y-2.5 lg:max-h-[820px] lg:overflow-y-auto pr-1 ${
                mobileShowDetail ? 'hidden lg:block' : 'block'
              }`}
            >
              {/* H6: educational-draft disclaimer — these are preliminary
                  reference summaries, not a clinical decision. */}
              <p className="rounded-[var(--clinical-radius-box,10px)] border border-[var(--clinical-border,#e3e0d8)] bg-[var(--clinical-warning-soft,#fff5db)] px-3 py-2 text-[11px] leading-relaxed text-[var(--clinical-warning,#805600)] dark:text-[var(--clinical-amber,#d9a441)]">
                {lang === 'ar'
                  ? 'محتوى تعليمي أولي — تحقق من المرجع المرخّص قبل الاعتماد السريري.'
                  : 'Preliminary educational content — verify in a licensed reference before clinical use.'}
              </p>
              {filteredItems.map(g => (
                <div
                  key={g.id}
                  onClick={() => {
                    setActiveItemId(g.id);
                    setMobileShowDetail(true);
                  }}
                  className={`p-4 rounded-[var(--clinical-radius-card,16px)] border cursor-pointer transition ${
                    activeItem?.id === g.id
                      ? 'bg-[var(--clinical-icon-box,#eaf0f8)] border-blue-600 shadow-xs'
                      : 'bg-[var(--clinical-surface,#ffffff)] border-[var(--clinical-border,#e3e0d8)] hover:border-[var(--clinical-divider,#e2e2dc)]'
                  }`}
                >
                  <div className="flex justify-between items-start gap-2 mb-1">
                    <div className="text-[11px] font-bold text-[var(--clinical-blue,#2456a6)]">
                      {g.badge} · {lang === 'ar' ? g.categoryAr : g.category}
                    </div>
                    <ChevronRight
                      className={`w-4 h-4 text-[var(--clinical-muted,#657786)] shrink-0 transition ${
                        activeItem?.id === g.id ? 'rotate-90 text-[var(--clinical-blue,#2456a6)]' : ''
                      }`}
                    />
                  </div>
                  <h4 className="font-[family-name:var(--clinical-font-display,serif)] font-bold text-sm text-[var(--clinical-text,#172b3a)] mt-1 leading-snug">
                    {lang === 'ar' ? g.titleAr : g.title}
                  </h4>
                  <p className="text-xs text-[var(--clinical-muted,#657786)] mt-1 line-clamp-2">
                    {lang === 'ar' ? g.summaryAr : g.summary}
                  </p>
                </div>
              ))}
            </div>

            {/* Right Active Chapter / Protocol Details */}
            {activeItem && (
              <div
                className={`lg:col-span-7 bg-[var(--clinical-surface,#ffffff)] rounded-[var(--clinical-radius-card,16px)] p-4 sm:p-6 border border-[var(--clinical-border,#e3e0d8)] shadow-xs space-y-5 ${
                  mobileShowDetail ? 'block' : 'hidden lg:block'
                }`}
              >
                {/* Mobile Back-to-Chapters Bar */}
                <div className="lg:hidden pb-2 border-b border-[var(--clinical-divider,#e2e2dc)]">
                  <button
                    onClick={() => setMobileShowDetail(false)}
                    className="inline-flex items-center gap-2 min-h-[40px] px-3 py-1.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface-subtle,#f8fafb)] text-[var(--clinical-blue,#2456a6)] text-xs font-extrabold"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>
                      {lang === 'ar'
                        ? `العودة لقائمة الفصول (${filteredItems.length} Chapters)`
                        : `Back to Chapters List (${filteredItems.length})`}
                    </span>
                  </button>
                </div>

                <div className="border-b border-[var(--clinical-divider,#e2e2dc)] pb-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--clinical-blue,#2456a6)] font-bold">
                    <span>
                      {activeItem.badge} · {activeItem.evidenceLevel}
                    </span>
                    {activeItem.uan && (
                      <span className="font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums text-[11px] text-[var(--clinical-muted,#657786)]">ACPE UAN: {activeItem.uan}</span>
                    )}
                  </div>

                  <h3 className="font-[family-name:var(--clinical-font-display,serif)] text-lg sm:text-xl font-bold text-[var(--clinical-text,#172b3a)] leading-snug">
                    {lang === 'ar' ? activeItem.titleAr : activeItem.title}
                  </h3>

                  {activeItem.authors && (
                    <p className="text-xs text-[var(--clinical-muted,#657786)] font-medium">
                      Author(s): {activeItem.authors}
                    </p>
                  )}

                  <p className="text-xs text-[var(--clinical-muted,#657786)] leading-relaxed">
                    {lang === 'ar' ? activeItem.summaryAr : activeItem.summary}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 pt-2">
                    <button
                      onClick={() => setViewMode('simulator')}
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--clinical-radius-box,10px)] bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold transition shadow-xs"
                    >
                      <Sliders className="w-3.5 h-3.5" />
                      <span>
                        {lang === 'ar' ? 'تطبيق في Case Simulator' : 'Simulate on Patient Case'}
                      </span>
                    </button>

                    {onAskCopilotWithReference && (
                      <button
                        onClick={() =>
                          onAskCopilotWithReference(
                            lang === 'ar'
                              ? `استناداً إلى ${activeItem.titleAr}، لخص لي أهم توصيات الـ Dosing والـ Renal Adjustments والـ Drug Interactions.`
                              : `Based on ${activeItem.title}, summarize the key dosing protocols, renal adjustments, and critical interactions.`
                          )
                        }
                        className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-blue,#2456a6)] hover:brightness-95 text-white text-xs font-bold transition shadow-xs"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{lang === 'ar' ? 'اسأل Clinical Copilot' : 'Ask Copilot'}</span>
                      </button>
                    )}

                    <button
                      onClick={() =>
                        handleCopyCitation(
                          activeItem.id,
                          `${activeItem.title} (${activeItem.evidenceLevel}). Source: ${activeItem.sourceUrl}`
                        )
                      }
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--clinical-radius-box,10px)] border border-[var(--clinical-border,#e3e0d8)] hover:bg-[var(--clinical-surface-subtle,#f8fafb)] text-xs font-semibold text-[var(--clinical-text,#172b3a)] transition"
                    >
                      {copiedId === activeItem.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[var(--clinical-blue,#2456a6)]" />
                          <span className="text-[var(--clinical-blue,#2456a6)]">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Citation</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleExportLocalMonograph(activeItem.sourceUrl)}
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface-subtle,#f8fafb)] hover:bg-[var(--clinical-divider,#e2e2dc)] text-[var(--clinical-text,#172b3a)] text-xs font-bold transition"
                    >
                      <FileDown className="w-3.5 h-3.5 text-[var(--clinical-blue,#2456a6)]" />
                      <span>{lang === 'ar' ? 'تصدير الفصل محلياً (.md)' : 'Export Local Chapter (.md)'}</span>
                    </button>

                    <span
                      dir="ltr"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-icon-box,#eaf0f8)] border border-[var(--clinical-border,#e3e0d8)] text-[11px] font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums text-[var(--clinical-blue,#2456a6)]"
                    >
                      <span>{activeItem.sourceUrl}</span>
                    </span>
                  </div>
                </div>

                {/* Pathophysiologic Basis */}
                {activeItem.pathophysiology && (
                  <div className="p-4 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-icon-box,#eaf0f8)]/60 border border-[var(--clinical-border,#e3e0d8)] text-xs space-y-1.5">
                    <div className="font-extrabold text-[var(--clinical-text,#172b3a)] flex items-center gap-1.5">
                      <Activity className="w-4 h-4 text-[var(--clinical-blue,#2456a6)] shrink-0" />
                      <span>Pathophysiologic & Pharmacokinetic Basis:</span>
                    </div>
                    <p className="text-[var(--clinical-text,#172b3a)] leading-relaxed">
                      {activeItem.pathophysiology}
                    </p>
                  </div>
                )}

                {/* Step-by-Step Clinical Decision Algorithm */}
                {activeItem.algorithmSteps && activeItem.algorithmSteps.length > 0 && (
                  <div className="space-y-2.5">
                    <h4 className="font-[family-name:var(--clinical-font-display,serif)] font-bold text-sm text-[var(--clinical-text,#172b3a)] flex items-center gap-2">
                      <GitBranch className="w-4 h-4 text-[var(--clinical-blue,#2456a6)] shrink-0" />
                      <span>Step-by-Step Clinical Decision Algorithm:</span>
                    </h4>
                    <div className="space-y-2">
                      {activeItem.algorithmSteps.map((step, sIdx) => (
                        <div
                          key={sIdx}
                          className="p-3 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface-subtle,#f8fafb)]/70 border-r-4 border-[var(--clinical-blue,#2456a6)] text-xs font-medium text-[var(--clinical-text,#172b3a)]"
                        >
                          {step}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* In-App Quick Reference Dosing Tables */}
                {activeItem.quickTables && activeItem.quickTables.length > 0 && (
                  <div className="space-y-4">
                    <h4 className="font-[family-name:var(--clinical-font-display,serif)] font-bold text-sm text-[var(--clinical-text,#172b3a)] flex items-center gap-2">
                      <Table className="w-4 h-4 text-[var(--clinical-blue,#2456a6)] shrink-0" />
                      <span>In-App Quick Reference Dosing & Comparison Tables:</span>
                    </h4>
                    {activeItem.quickTables.map((tbl, tIdx) => (
                      <div key={tIdx} className="space-y-2">
                        <div className="text-xs font-bold text-[var(--clinical-blue,#2456a6)]">
                          {lang === 'ar' ? tbl.titleAr : tbl.title}
                        </div>
                        <div className="overflow-x-auto rounded-[var(--clinical-radius-box,10px)] border border-[var(--clinical-border,#e3e0d8)]">
                          <table className="w-full text-xs text-right">
                            <thead className="bg-[var(--clinical-surface-subtle,#f8fafb)] text-[var(--clinical-text,#172b3a)] font-bold">
                              <tr>
                                {(lang === 'ar' ? tbl.headersAr : tbl.headers).map((h, hIdx) => (
                                  <th key={hIdx} className="p-2.5 border-b border-[var(--clinical-border,#e3e0d8)] whitespace-nowrap">
                                    {h}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--clinical-divider,#e2e2dc)]">
                              {(lang === 'ar' ? tbl.rowsAr : tbl.rows).map((row, rIdx) => (
                                <tr
                                  key={rIdx}
                                  className="hover:bg-[var(--clinical-surface-subtle,#f8fafb)]/40 text-[var(--clinical-text,#172b3a)]"
                                >
                                  {row.map((cell, cIdx) => (
                                    <td
                                      key={cIdx}
                                      className={`p-2.5 ${cIdx === 0 ? 'font-bold text-[var(--clinical-text,#172b3a)]' : ''}`}
                                    >
                                      {cell}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Key Clinical Recommendations */}
                <div className="space-y-3">
                  <h4 className="font-[family-name:var(--clinical-font-display,serif)] font-bold text-sm text-[var(--clinical-text,#172b3a)] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[var(--clinical-blue,#2456a6)] shrink-0" />
                    <span>Accredited Clinical Recommendations & Dosing Protocols:</span>
                  </h4>

                  <div className="space-y-2.5">
                    {activeItem.recommendations.map((rec, i) => (
                      <div
                        key={i}
                        className="flex items-start gap-3 p-3.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface-subtle,#f8fafb)]/50 border border-[var(--clinical-divider,#e2e2dc)] text-xs"
                      >
                        <span className="w-5 h-5 rounded-full bg-[var(--clinical-blue,#2456a6)] text-white flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                          {i + 1}
                        </span>
                        <span className="text-[var(--clinical-text,#172b3a)] leading-relaxed font-medium">
                          {rec}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Clinical Pearls & Stewardship Mandate */}
                <div className="p-4 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-warning-soft,#fff5db)] border border-[var(--clinical-border,#e3e0d8)] text-xs text-[var(--clinical-warning,#805600)] space-y-2">
                  <p className="font-bold flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4 text-[var(--clinical-warning,#805600)] shrink-0" />
                    <span>BCPS / BCCP Clinical Pearls & Safety Mandates:</span>
                  </p>
                  <ul className="space-y-1.5">
                    {activeItem.pearls.map((pearl, idx) => (
                      <li key={idx} className="leading-relaxed flex items-start gap-2">
                        <span className="font-bold">•</span>
                        <span>{pearl}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
