import { useState, useRef, useEffect, useMemo } from 'react';
import { Language, Patient } from '../types/clinical';
import {
  Bot,
  Send,
  User,
  Sparkles,
  X,
  Trash2,
  BookOpen,
  Database,
  ShieldCheck,
  AlertCircle,
  FileText,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  CheckCircle2
} from 'lucide-react';
import {
  PRIMARY_CLINICAL_REFERENCES,
  getAllVerbatimBooks
} from '../lib/clinicalReferences';
import {
  buildNotebookLmGrounding,
  synthesizeGroundedNotebookAnswer,
  GroundedNotebookSource,
  MatchedLocalSeedDdi,
  NotebookLmGroundingBundle
} from '../lib/notebookLmEngine';
import { serverApiHeaders } from '../lib/serverApi';
import { patientCrCl } from '../lib/clinical-engine';
import { hydrateSyncedFullBooks } from '../lib/googleDrive/fullBookIdb';

// Review fix (PR #12): the chat request payload, built as a pure function
// so its shape is unit-testable. Patient data is NEVER sent to the server:
// the server chat endpoint answers 503 by design (owner decision D2 —
// the Gemini backend is gone), and the local synthesis below uses the
// grounding bundle in-app. Only the query, history, role, and
// book/reference context travel — `patientContext` (name, MRN, diagnoses,
// allergies, labs, MAR, home meds) stays on the device.
export function buildCopilotChatPayload(args: {
  query: string;
  lang: Language;
  history: { role: string; text: string }[];
  rolePersona: string;
  groundingBundle: Pick<
    NotebookLmGroundingBundle,
    'referenceContext' | 'notebookSourcesContext'
  >;
}): Record<string, unknown> {
  return {
    query: args.query,
    lang: args.lang,
    history: args.history,
    rolePersona: args.rolePersona,
    referenceContext: args.groundingBundle.referenceContext,
    verbatimLibraryContext: args.groundingBundle.notebookSourcesContext
  };
}

interface Message {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  modelBadge?: string;
  isError?: boolean;
  groundedSources?: GroundedNotebookSource[];
  matchedDdis?: MatchedLocalSeedDdi[];
  citations?: {
    title: string;
    evidenceLevel: string;
    url: string;
  }[];
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  currentPatient?: Patient;
  initialPrompt?: string | null;
  onClearInitialPrompt?: () => void;
  onOpenLocalReference?: (uri: string) => void;
}

export function CopilotDialog({
  isOpen,
  onClose,
  lang,
  currentPatient,
  initialPrompt,
  onClearInitialPrompt,
  onOpenLocalReference
}: Props) {
  const [libraryVersion, setLibraryVersion] = useState(0);
  const [expandedSourceKey, setExpandedSourceKey] = useState<string | null>(null);

  useEffect(() => {
    void hydrateSyncedFullBooks().then(() => setLibraryVersion(v => v + 1));
    const onUpdated = () => setLibraryVersion(v => v + 1);
    window.addEventListener('clinpharm-full-books-updated', onUpdated);
    return () => window.removeEventListener('clinpharm-full-books-updated', onUpdated);
  }, []);

  const allBooks = useMemo(() => getAllVerbatimBooks(), [libraryVersion]);
  const totalChaptersCount = allBooks.reduce((sum, b) => sum + b.chapters.length, 0);

  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'm-1',
      sender: 'assistant',
      modelBadge: 'Clinical reference mode • verify source details',
      text:
        lang === 'ar'
          ? `أهلاً بك في **ClinPharm Clinical Reference Assistant**. هذا المساعد يستخدم سجلات المراجع المتاحة ويجب أن يوضح نقص المصدر أو مستوى الدليل عند غيابه.
أنا أستخدم **${allBooks.length} سجلات مراجع سريرية داخل التطبيق (${totalChaptersCount} سجلاً للفصول والجداول)**. قد تتضمن هذه البيانات ملخصات مضمّنة أو نصًا مستخرجًا؛ لا أفترض أن أي مقتطف حرفي أو مُراجع ما لم يثبت ذلك في بيانات المصدر:
• **[1] جدول البذور المحلي الأولي** (سجل التداخلات الدوائية)
• **[2] DiPiro’s Pharmacotherapy (13th Ed)**
• **[3] ACCP/ASHP Cardiology Pharmacy (BCCP 2026)**
• **[4] ACCP Updates in Therapeutics® 2026 (Vol. 1 & Vol. 2)**
• **[5] Pharmacotherapy Casebook & Bedside PPCP Guide** — معيار Schwinghammer e-Casebook
• **[6] Hospital Clinical Dosing Compendium & ICU Stewardship** — جداول التسريب الوريدي والغسيل الكلوي

كل إجابة يجب أن تميّز بين سجل المعرفة والمصدر المرجعي، وتعرض ما هو متاح فعلاً من بيانات الفصل/الصفحة. إذا غاب المصدر أو مستوى الدليل أو تعذرت المطابقة، صرّح بأنه غير متاح ولا تنسب نصًا حرفيًا أو مراجعة سريرية غير مثبتة.`
          : `Welcome to **ClinPharm Clinical Reference Assistant**. The in-app collection contains **${allBooks.length} reference records (${totalChaptersCount} chapter/table records)**. Some entries may be embedded summaries or extracted text; do not assume verbatim fidelity, clinical review, or endorsement unless the source metadata establishes it:
• **[1] Local preliminary seed table** (drug-interaction reference record)
• **[2] DiPiro’s Pharmacotherapy (13th Ed)**
• **[3] ACCP/ASHP Cardiology Pharmacy (BCCP 2026)**
• **[4] ACCP Updates in Therapeutics® 2026 (Vol. 1 & Vol. 2)**
• **[5] Pharmacotherapy Casebook & Bedside PPCP Guide** — Schwinghammer e-Casebook Standard
• **[6] Hospital Clinical Dosing Compendium & ICU Stewardship**

For clinical questions, distinguish knowledge-graph records from reference sources. Cite only source/chapter/page fields that are present; disclose missing source metadata or evidence level. Do not invent quotations, page references, clinical review, or guideline endorsement. This assistant is not a substitute for professional judgment.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      citations: PRIMARY_CLINICAL_REFERENCES.map(r => ({
        title: lang === 'ar' ? r.badgeAr : r.badge,
        evidenceLevel: 'Unavailable',
        url: r.viewUrl
      }))
    }
  ]);

  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  // H11: honest badge. Live AI was removed by owner decision D2 — the
  // server health probe reports aiAvailable:false and chat answers 503.
  // The badge therefore never claims a connected/grounded AI: it shows
  // "local references only" when the server is reachable, and
  // "offline — local references" when it is not. Answers are synthesized
  // on-device from the embedded references either way.
  const [liveAiStatus, setLiveAiStatus] = useState<'checking' | 'local' | 'offline'>('checking');
  const [rolePersona, setRolePersona] = useState<
    'general_clinical' | 'icu_critical_care' | 'ddi_pk_specialist'
  >('general_clinical');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    const checkAiAvailability = async () => {
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 3500);
        const res = await fetch('/api/copilot/health', { signal: ctrl.signal });
        clearTimeout(timer);
        const ct = res.headers.get('content-type') || '';
        if (res.ok && ct.includes('application/json')) {
          const data = await res.json();
          if (data?.ok && !cancelled) {
            // Server reachable, but aiAvailable is false by design (D2):
            // local-reference mode, not a live AI connection.
            setLiveAiStatus('local');
            return;
          }
        }
      } catch {
        // Unreachable server: fall through to the error state below.
      }
      if (!cancelled) {
        setLiveAiStatus('offline');
      }
    };

    void checkAiAvailability();
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && initialPrompt) {
      setInput(initialPrompt);
      if (onClearInitialPrompt) {
        onClearInitialPrompt();
      }
    }
  }, [isOpen, initialPrompt, onClearInitialPrompt]);

  if (!isOpen) return null;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const currentInput = input.trim();
    const userMsg: Message = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: currentInput,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const historyForApi = messages
      .filter(m => !m.isError)
      .slice(-12)
      .map(m => ({
        role: m.sender,
        text: m.text
      }));

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      // 1. Run NotebookLM Deep Multi-Token Bilingual Reference Retrieval across all 7 books & local seed-table DDI DB
      const groundingBundle = buildNotebookLmGrounding(currentInput, lang, currentPatient);

      const requestPayload = buildCopilotChatPayload({
        query: currentInput,
        lang,
        history: historyForApi,
        rolePersona,
        groundingBundle
      });

      // H3 + owner decision D2: only the same-origin local server is
      // called. The external Gemini-backed hosts were removed, and the
      // server chat endpoint now answers 503 (AI unavailable by design);
      // the local reference synthesis below is the working offline path.
      const candidateEndpoints = ['/api/copilot/chat'];

      let replyText = '';
      let usedModelBadge = `NotebookLM Grounded AI • ${groundingBundle.numberedSources.length} Sources Cited`;

      // 2. Try the local server endpoint (auth token via serverApiHeaders;
      // without a configured token the server answers 401/503 and we fall
      // through to local synthesis below — never a fake live answer).
      for (const endpoint of candidateEndpoints) {
        try {
          const ctrl = new AbortController();
          const timeoutId = setTimeout(() => ctrl.abort(), 16000);
          const response = await fetch(endpoint, {
            method: 'POST',
            headers: serverApiHeaders({
              'Content-Type': 'application/json'
            }),
            body: JSON.stringify(requestPayload),
            signal: ctrl.signal
          });
          clearTimeout(timeoutId);

          const contentType = response.headers.get('content-type') || '';
          if (!contentType.includes('application/json')) {
            continue;
          }

          const data = await response.json();
          if (response.ok && data?.text) {
            replyText = data.text;
            if (data.model) {
              usedModelBadge = `${data.model} • NotebookLM (${groundingBundle.numberedSources.length} Sources)`;
            }
            break;
          }
          continue;
        } catch {
          continue;
        }
      }

      // 3. Offline local reference synthesis when no remote response is available.
      // H3: the badge is NOT forced to 'connected' here — it follows the
      // health probe (see above). A 503 from the chat endpoint means live
      // AI is unavailable by design, not that the server is down.
      if (!replyText) {
        replyText = synthesizeGroundedNotebookAnswer(
          currentInput,
          lang,
          currentPatient,
          groundingBundle
        );
        usedModelBadge = `Local reference synthesis • ${groundingBundle.numberedSources.length} sources`;
      }

      const sourceCitations = groundingBundle.numberedSources.map(src => ({
        title: `[${src.sourceIndex}] ${lang === 'ar' ? src.bookBadgeAr : src.bookBadge}: Ch.${src.chapterNumber} (${src.sectionNumber})`,
        evidenceLevel: 'Unavailable',
        url: src.sourceUrl
      }));

      const botMsg: Message = {
        id: `a-${Date.now()}`,
        sender: 'assistant',
        text: replyText,
        modelBadge: usedModelBadge,
        groundedSources: groundingBundle.numberedSources,
        matchedDdis: groundingBundle.matchedInteractions,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        citations: sourceCitations
      };

      setMessages(prev => [...prev, botMsg]);
    } catch {
      const emergencyBundle = buildNotebookLmGrounding(currentInput, lang, currentPatient);
      const fallbackText = synthesizeGroundedNotebookAnswer(
        currentInput,
        lang,
        currentPatient,
        emergencyBundle
      );
      setMessages(prev => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          sender: 'assistant',
          text: fallbackText,
          modelBadge: `Local reference synthesis • ${emergencyBundle.numberedSources.length} sources`,
          groundedSources: emergencyBundle.numberedSources,
          matchedDdis: emergencyBundle.matchedInteractions,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl max-w-3xl w-full h-[92dvh] sm:h-[720px] shadow-2xl border border-blue-600/30 flex flex-col overflow-hidden">
        {/* Header with Android Drag Handle */}
        <div className="bg-gradient-to-r from-blue-900 to-slate-900 text-white px-4 pt-2.5 pb-3.5 sm:p-4 border-b border-blue-600/30 shrink-0 space-y-2.5">
          <div className="w-12 h-1.5 bg-white/30 rounded-full mx-auto mb-2 sm:hidden" />
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-2 rounded-xl bg-blue-600/20 text-blue-300 border border-blue-400/30 shrink-0">
                <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-bold text-xs sm:text-sm truncate">
                    {lang === 'ar'
                      ? 'المساعد المرجعي الموثّق (ClinPharm NotebookLM AI)'
                      : 'ClinPharm NotebookLM AI (Source-Grounded)'}
                  </h3>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      liveAiStatus === 'local'
                        ? 'bg-sky-500/20 text-sky-200 border-sky-400/40'
                        : liveAiStatus === 'checking'
                        ? 'bg-amber-500/20 text-amber-200 border-amber-400/40'
                        : 'bg-slate-500/20 text-slate-200 border-slate-400/40'
                    }`}
                  >
                    {liveAiStatus === 'local' ? (
                      <>
                        <BookOpen className="w-3 h-3" />
                        <span>
                          {lang === 'ar' ? 'مراجع محلية فقط — بلا ذكاء حي' : 'Local references only — no live AI'}
                        </span>
                      </>
                    ) : liveAiStatus === 'checking' ? (
                      <span>{lang === 'ar' ? 'جارٍ الفحص…' : 'Checking…'}</span>
                    ) : (
                      <>
                        <AlertCircle className="w-3 h-3" />
                        <span>{lang === 'ar' ? 'غير متصل — مراجع محلية' : 'Offline — local references'}</span>
                      </>
                    )}
                  </span>
                </div>
                <p className="text-[11px] text-blue-100/70 truncate">
                  {currentPatient
                    ? `Active Patient: ${currentPatient.name} (${currentPatient.mrn} • CrCl ${patientCrCl(currentPatient) ?? 'unknown'} mL/min)`
                    : `${allBooks.length} reference records • ${totalChaptersCount} chapter/table records`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={() => setMessages(messages.slice(0, 1))}
                title={lang === 'ar' ? 'مسح المحادثة' : 'Clear Chat'}
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg hover:bg-white/10 text-slate-300 transition cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                onClick={onClose}
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg hover:bg-white/10 text-slate-300 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Multi-Turn Clinical Role Selector Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/10 text-[11px]">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-blue-200/80 font-bold">
                {lang === 'ar' ? 'التخصص:' : 'Role:'}
              </span>
              {[
                {
                  id: 'general_clinical' as const,
                  labelAr: 'باطنية وعلاج دوائي (BCPS)',
                  labelEn: 'Pharmacotherapy (BCPS)'
                },
                {
                  id: 'icu_critical_care' as const,
                  labelAr: 'عناية مركزة وطوارئ (BCCCP)',
                  labelEn: 'ICU & Critical Care (BCCCP)'
                },
                {
                  id: 'ddi_pk_specialist' as const,
                  labelAr: 'تداخلات وحركية دوائية (جدول البذور المحلي/TDM)',
                  labelEn: 'Local seed-table DDI & PK/TDM'
                }
              ].map(role => (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => setRolePersona(role.id)}
                  className={`px-2 py-0.5 rounded-lg font-bold transition cursor-pointer ${
                    rolePersona === role.id
                      ? 'bg-blue-400 text-slate-950'
                      : 'bg-white/10 text-blue-100 hover:bg-white/20'
                  }`}
                >
                  {lang === 'ar' ? role.labelAr : role.labelEn}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Connected Local Reference Database Strip (All 7 Accredited Sources) */}
        <div className="px-3 sm:px-4 py-2 bg-slate-100/80 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar text-[11px] shrink-0">
          <span className="font-bold text-slate-600 dark:text-slate-300 whitespace-nowrap flex items-center gap-1">
            <Database className="w-3.5 h-3.5 text-blue-700" />
            <span>
              {lang === 'ar'
                ? `مصادر NotebookLM (${allBooks.length} كتب / ${totalChaptersCount} فصلاً):`
                : `NotebookLM Sources (${allBooks.length} Books / ${totalChaptersCount} Ch.):`}
            </span>
          </span>
          <div className="flex items-center gap-1.5">
            {allBooks.map(book => (
              <button
                key={book.id}
                type="button"
                onClick={() => onOpenLocalReference?.(book.chapters[0]?.sourceUrl || `local://ref/source/${book.id}`)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-blue-800 dark:text-blue-300 font-semibold hover:border-blue-600 whitespace-nowrap transition cursor-pointer"
                title={`${book.title} (${book.chapters.length} Chapters)`}
              >
                <BookOpen className="w-3 h-3 text-blue-700 shrink-0" />
                <span>{lang === 'ar' ? book.badgeAr : book.badge}</span>
                <span className="text-[9px] px-1 rounded bg-blue-600/15 text-blue-800 dark:text-blue-300">
                  {book.chapters.length}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Messages Body */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-4 bg-slate-50 dark:bg-slate-950/50">
          {messages.map(m => (
            <div
              key={m.id}
              className={`flex items-start gap-2.5 sm:gap-3 ${m.sender === 'user' ? 'flex-row-reverse' : ''}`}
            >
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  m.sender === 'user'
                    ? 'bg-slate-800 text-white'
                    : m.isError
                    ? 'bg-rose-600 text-white'
                    : 'bg-blue-700 text-white'
                }`}
              >
                {m.sender === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              <div
                className={`max-w-[90%] rounded-2xl p-3 sm:p-4 text-xs leading-relaxed shadow-xs space-y-3 ${
                  m.sender === 'user'
                    ? 'bg-slate-800 text-white rounded-tr-none'
                    : m.isError
                    ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 border border-rose-200 dark:border-rose-800 rounded-tl-none'
                    : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-800 rounded-tl-none whitespace-pre-line'
                }`}
              >
                {m.modelBadge && m.sender === 'assistant' && (
                  <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-100 dark:border-slate-800/80 text-[10px] font-bold text-blue-700 dark:text-blue-400">
                    <span className="inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                      {m.modelBadge}
                    </span>
                    {m.groundedSources && m.groundedSources.length > 0 && (
                      <span className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border border-blue-200/60 dark:border-blue-900">
                        {lang === 'ar'
                          ? `${m.groundedSources.length} مصادر مرجعية مقتبسة`
                          : `${m.groundedSources.length} references cited`}
                      </span>
                    )}
                  </div>
                )}

                <div className="leading-relaxed">{m.text}</div>

                {/* Expandable reference-source cards */}
                {m.groundedSources && m.groundedSources.length > 0 && (
                  <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                        <FileText className="w-3 h-3 text-blue-700" />
                        {lang === 'ar'
                          ? 'المصادر المرجعية المرقّمة (انقر لعرض المقطع المتاح أو فتح سجل الفصل):'
                          : 'Numbered reference sources (open to inspect the available passage or chapter record):'}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {m.groundedSources.map(src => {
                        const cardKey = `${m.id}-src-${src.sourceIndex}`;
                        const isExpanded = expandedSourceKey === cardKey;
                        return (
                          <div
                            key={cardKey}
                            className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/80 dark:bg-slate-800/50 overflow-hidden"
                          >
                            <div className="flex items-center justify-between gap-2 px-2.5 py-1.5">
                              <button
                                type="button"
                                onClick={() => setExpandedSourceKey(isExpanded ? null : cardKey)}
                                className="flex items-center gap-1.5 text-left min-w-0 flex-1 cursor-pointer hover:text-blue-700 dark:hover:text-blue-300 transition"
                              >
                                <span className="px-1.5 py-0.5 rounded bg-blue-700 text-white font-bold text-[10px] shrink-0">
                                  [{src.sourceIndex}]
                                </span>
                                <span className="font-bold text-[11px] text-slate-700 dark:text-slate-200 truncate">
                                  {lang === 'ar' ? src.bookBadgeAr : src.bookBadge} — Ch.{src.chapterNumber} ({src.sectionNumber}:{' '}
                                  {lang === 'ar' ? src.sectionHeadingAr || src.sectionHeading : src.sectionHeading})
                                </span>
                                <span className="text-[10px] text-slate-400 shrink-0 hidden sm:inline">
                                  ({src.pageRange})
                                </span>
                                {isExpanded ? (
                                  <ChevronUp className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-auto" />
                                ) : (
                                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-auto" />
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => onOpenLocalReference?.(src.sourceUrl)}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-900 text-[10px] font-bold hover:bg-blue-100 shrink-0 cursor-pointer"
                                title={lang === 'ar' ? 'فتح الفصل الكامل في القارئ' : 'Open Full Chapter in Reader'}
                              >
                                <ExternalLink className="w-2.5 h-2.5" />
                                <span>{lang === 'ar' ? 'فتح الفصل' : 'Open'}</span>
                              </button>
                            </div>

                            {isExpanded && (
                              <div className="px-3 py-2.5 border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] space-y-2">
                                <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-blue-800 dark:text-blue-300 font-semibold">
                                  <span>
                                    {src.bookTitle} • {src.pageRange}
                                  </span>
                                  <span className="px-1.5 py-0.5 rounded bg-blue-600/10 border border-blue-600/20">
                                    {src.evidenceGrade}
                                  </span>
                                </div>
                                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/80 border-l-2 border-blue-600 text-slate-700 dark:text-slate-200 font-mono text-[10.5px] leading-relaxed whitespace-pre-line max-h-56 overflow-y-auto">
                                  {src.verbatimBody}
                                </div>
                                {src.clinicalNotes.length > 0 && (
                                  <div className="space-y-1">
                                    <span className="font-bold text-[10px] text-slate-500">
                                      {lang === 'ar' ? 'التوجيهات السريرية المباشرة:' : 'Direct Clinical Notes:'}
                                    </span>
                                    <ul className="list-disc list-inside space-y-0.5 text-[10.5px] text-slate-600 dark:text-slate-300">
                                      {src.clinicalNotes.map((n, idx) => (
                                        <li key={idx}>{n}</li>
                                      ))}
                                    </ul>
                                  </div>
                                )}
                                <div className="text-[9.5px] text-slate-400 italic">{src.citation}</div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Fallback quick chapter links for initial greeting */}
                {(!m.groundedSources || m.groundedSources.length === 0) &&
                  m.citations &&
                  m.citations.length > 0 && (
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                      <span className="block text-[10px] font-bold text-slate-400">
                        {lang === 'ar'
                          ? 'المراجع المعتمدة المتصلة (انقر لفتح المرجع الكامل):'
                          : 'Connected Accredited References (Click to Open):'}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {m.citations.map((cit, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => onOpenLocalReference?.(cit.url)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/50 border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-blue-800 dark:text-blue-300 transition cursor-pointer"
                            title={cit.url}
                          >
                            <Database className="w-2.5 h-2.5 text-blue-700 shrink-0" />
                            <span className="truncate max-w-[220px]">{cit.title}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                <span className="block text-[10px] opacity-60 text-right">{m.timestamp}</span>
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs py-2 px-1">
              <Sparkles className="w-4 h-4 text-blue-600 animate-spin" />
              <span>
                {lang === 'ar'
                  ? `جاري البحث في سجلات المراجع المتاحة (${allBooks.length} سجلًا، ${totalChaptersCount} فصلًا/جدولًا) ومطابقة ما يتوفر من بيانات المصدر...`
                  : `Searching available reference records (${allBooks.length} records, ${totalChaptersCount} chapters/tables) and matching available source details...`}
              </span>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Suggestion Buttons */}
        <div className="px-3 sm:px-4 py-2 border-t border-slate-100 dark:border-slate-800 flex gap-2 overflow-x-auto no-scrollbar text-[11px] bg-white dark:bg-slate-900 shrink-0">
          <button
            type="button"
            onClick={() =>
              setInput(
                lang === 'ar'
                  ? 'افحص أدوية المريض الحالي وفق مرجع Stockley’s Drug Interactions (1eg07NXxWYgJq0NxLf0Vim1JlV7KTu16S) وحدد تصنيف الخطورة والإجراء الصيدلاني الموثق'
                  : "Screen the active patient's medications against Stockley's Drug Interactions (1eg07NXxWYgJq0NxLf0Vim1JlV7KTu16S) with exact citations"
              )
            }
            className="px-2.5 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 hover:bg-rose-100 whitespace-nowrap transition font-bold cursor-pointer border border-rose-200/60"
          >
            {lang === 'ar' ? "فحص تداخلات جدول البذور المحلي" : "Local seed-table DDI Check"}
          </button>
          <button
            type="button"
            onClick={() =>
              setInput(
                lang === 'ar'
                  ? 'راجع ملف المريض الحالي بالكامل واستخرج المشاكل الدوائية (IESC DTPs) وخطة SOAP والجرعات المعدلة حسب وظائف الكلى مع توثيق المراجع'
                  : 'Perform a complete source-grounded IESC Drug Therapy Problem audit and SOAP plan for the active patient'
              )
            }
            className="px-2.5 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 hover:bg-blue-100 whitespace-nowrap transition font-bold cursor-pointer border border-blue-200/60"
          >
            {lang === 'ar' ? 'مراجعة شاملة للمريض النشط (NotebookLM Audit)' : 'Full NotebookLM Audit of Patient'}
          </button>
          <button
            type="button"
            onClick={() =>
              setInput(
                lang === 'ar'
                  ? 'وفق DiPiro 13th Ed و ACCP Cardiology 2026، كيف أحول المريض من Ramipril إلى Sacubitril/Valsartan (Entresto) وما شروط K+؟'
                  : 'Per DiPiro 13th Ed & ACCP Cardiology 2026, how to switch Ramipril to Entresto and what are the K+ rules?'
              )
            }
            className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-950 whitespace-nowrap transition font-semibold cursor-pointer"
          >
            HFrEF & Entresto 36h Washout
          </button>
          <button
            type="button"
            onClick={() =>
              setInput(
                lang === 'ar'
                  ? 'ما هي خوارزمية ACCP Cardiology 2026 للـ Switching بين Clopidogrel و Ticagrelor و Cangrelor في مريض ACS؟'
                  : 'ACCP Cardiology 2026 algorithm for switching between Clopidogrel, Ticagrelor, and Cangrelor in ACS?'
              )
            }
            className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-950 whitespace-nowrap transition font-semibold cursor-pointer"
          >
            P2Y12 Switching Matrix (BCCP 2026)
          </button>
          <button
            type="button"
            onClick={() =>
              setInput(
                lang === 'ar'
                  ? 'ما هي توصيات DiPiro 13th و ACCP 2026 لجرعة Vancomycin IV ومراقبة AUC24/MIC في مريض CrCl 24 mL/min؟'
                  : 'DiPiro 13th & ACCP 2026 Vancomycin AUC24/MIC dosing for CrCl 24 mL/min?'
              )
            }
            className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-950 whitespace-nowrap transition font-semibold cursor-pointer"
          >
            Vancomycin AUC24/MIC
          </button>
        </div>

        {/* Input Bar */}
        <form
          onSubmit={handleSend}
          className="p-3 pb-safe border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-2 shrink-0"
        >
          <input
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder={
              lang === 'ar'
                ? `اسأل NotebookLM السريري (إجابات موثقة من ${allBooks.length} مراجع و ${totalChaptersCount} فصلاً بالترقيم [1]، [2])...`
                : `Ask ClinPharm NotebookLM (strictly grounded in ${allBooks.length} books & ${totalChaptersCount} chapters)...`
            }
            className="flex-1 min-h-[44px] text-xs py-2.5 px-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center bg-blue-700 hover:bg-blue-600 disabled:opacity-40 text-white rounded-xl transition shadow-md cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
