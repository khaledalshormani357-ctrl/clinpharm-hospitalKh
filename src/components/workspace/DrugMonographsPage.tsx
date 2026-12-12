/**
 * Dedicated per-drug monograph pages (approved page map, 2026-12-10).
 *
 * Data + engine are ported verbatim, read-only, from
 * clinpharm-hospitalZation Phase 4 unified drug monographs
 * (src/lib/unifiedDrugMonograph*). The reader below is new, built on
 * hospitalKh's own design system. No drug data, doses or interactions are
 * invented here — every item renders with its source citation from the
 * ported monograph. Content is reference material: the page tells the
 * reader to verify against the original source (as the Alerts/Guidelines
 * panels do). Specialist review of the clinical content (decision D6) is
 * still pending.
 */
import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calculator,
  Pill,
  Search,
  X
} from 'lucide-react';
import type { AppTab } from '../../lib/navigation';
import type { Language } from '../../types/clinical';
import { BidiText } from '../../lib/bidiText';
import { useClinicalKnowledgeGraph } from '../../hooks/useClinicalKnowledgeGraph';
import { CALCULATOR_SHORT_LABELS } from './CalculatorsPanel';
import {
  getAllUnifiedDrugMonographs,
  getDynamicDrugInteractionsForMonograph,
  getUnifiedDrugMonographByIdOrSlug
} from '../../lib/unifiedDrugMonographEngine';
import {
  UNIFIED_DRUG_MONOGRAPH_SECTIONS,
  type DrugMonographSourceCitation,
  type UnifiedDrugMonograph,
  type UnifiedDrugMonographSectionId
} from '../../lib/unifiedDrugMonographTypes';
import { clinicalTopicHash } from '../../lib/knowledgeGraph/topicRoutes';
import { ClinicalEmptyState, ClinicalPanel } from '../ui/clinical';

interface Props {
  lang: Language;
  onNavigate: (tab: AppTab) => void;
}

function parseMonographHash(): string | null {
  if (typeof window === 'undefined') return null;
  const raw = window.location.hash.replace(/^#/, '').split('?')[0].replace(/\/$/, '');
  if (!raw.startsWith('/monographs/')) return null;
  const id = decodeURIComponent(raw.slice('/monographs/'.length));
  return id || null;
}

function monographHash(id?: string): string {
  return id ? `#/monographs/${encodeURIComponent(id)}` : '#/monographs';
}

function scrollToSection(sectionId: UnifiedDrugMonographSectionId) {
  const element = document.getElementById(`mono-section-${sectionId}`);
  if (!element || typeof element.scrollIntoView !== 'function') return;
  element.scrollIntoView({
    behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    block: 'start'
  });
}

export interface LinkedTopicCatalogItem {
  id: string;
  slug: string;
  arabicName: string;
  englishName: string;
}

/**
 * Linked-topic chip label (UI polish, 2026-12-11): the chip used to show
 * the raw topic id ("dka"). Resolve it to the topic's real name from the
 * knowledge-graph catalog; fall back to the cleaned id when unknown.
 */
export function resolveLinkedTopicLabel(topicId: string, catalog: LinkedTopicCatalogItem[], lang: Language): string {
  const item = catalog.find(
    entry => entry.id === topicId || entry.slug === topicId || entry.slug === topicId.replace(/^topic-/, '')
  );
  if (!item) return topicId.replace(/^topic-/, '').replace(/-/g, ' ');
  return lang === 'ar' ? item.arabicName : item.englishName;
}

/**
 * Linked-calculator chip label (UI polish, 2026-12-11): the chip used to
 * show the raw tab id (`anion_gap`, `sodium_freewater`) in monospace.
 * Use the short label from CalculatorsPanel; fall back to the id with
 * underscores replaced by spaces.
 */
export function resolveCalculatorChipLabel(calcId: string, lang: Language): string {
  const label = CALCULATOR_SHORT_LABELS[calcId];
  if (label) return lang === 'ar' ? label.ar : label.en;
  return calcId.replace(/_/g, ' ');
}

function Citation({ citation, lang }: { citation: DrugMonographSourceCitation; lang: Language }) {
  const isArabic = lang === 'ar';
  return (
    <p className="mt-1.5 flex items-start gap-1 text-[11px] leading-5 text-clinical-muted">
      <BookOpen aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-clinical-blue" />
      <span>
        {citation.bookTitle} — {citation.chapterTitle} ({citation.pageRange})
        {citation.evidenceGrade ? ` • ${citation.evidenceGrade}` : ''}
        {citation.verbatimExcerpt ? (
          <span className="block text-clinical-muted/80">
            {isArabic ? 'نص حرفي: ' : 'Verbatim: '}
            {/* English excerpt in an RTL page: isolate it, or the opening
                quote is reordered to the middle of the line. */}
            <span dir="ltr">“{citation.verbatimExcerpt}”</span>
          </span>
        ) : null}
      </span>
    </p>
  );
}

/**
 * Insulin vial (Direction C signature, merged B+C design): a small inline
 * SVG drawn to the exact geometry from the design directions. It is the
 * monograph header's one rendered object — the same drawing for every
 * drug, not a photo of the drug. Colours are the spec's literal hex, not
 * tokens, because the drawing is an object, not chrome.
 *
 * Geometry: 72x104, viewBox 0 0 72 104. Cap rect x=24 y=4 w=24 h=10
 * rx=2 fill #2456a6. Neck fill #d9e2ea. Body white, 8px rounded base.
 * Blue divider at y=62, lower liquid fill #eaf0f8. Label lines #2456a6
 * at y=38/46 (width 2.5). Measurement ticks #5b6b7a (width 1.5) at
 * y=70/78/86. The liquid is clipped to the body path so it never paints
 * over the navy outline stroke.
 */
function InsulinVial() {
  return (
    <svg
      width={72}
      height={104}
      viewBox="0 0 72 104"
      role="img"
      aria-label="رسم قارورة إنسولين"
      className="mt-1 shrink-0"
    >
      <defs>
        <clipPath id="insulin-vial-body-clip">
          <path d="M14 22 H58 V96 Q58 104 50 104 H22 Q14 104 14 96 Z" />
        </clipPath>
      </defs>
      {/* Neck */}
      <rect x="28" y="14" width="16" height="8" fill="#d9e2ea" stroke="#173b57" strokeWidth="2" />
      {/* Body: white, 8px rounded base */}
      <path d="M14 22 H58 V96 Q58 104 50 104 H22 Q14 104 14 96 Z" fill="#ffffff" stroke="#173b57" strokeWidth="2" />
      {/* Lower liquid, clipped to the body */}
      <rect x="14" y="62" width="44" height="42" fill="#eaf0f8" clipPath="url(#insulin-vial-body-clip)" />
      {/* Blue divider line at y=62 */}
      <line x1="15" y1="62" x2="57" y2="62" stroke="#2456a6" strokeWidth="2" />
      {/* Label lines */}
      <line x1="22" y1="38" x2="50" y2="38" stroke="#2456a6" strokeWidth="2.5" />
      <line x1="22" y1="46" x2="50" y2="46" stroke="#2456a6" strokeWidth="2.5" />
      {/* Measurement ticks */}
      <line x1="50" y1="70" x2="57" y2="70" stroke="#5b6b7a" strokeWidth="1.5" />
      <line x1="50" y1="78" x2="57" y2="78" stroke="#5b6b7a" strokeWidth="1.5" />
      <line x1="50" y1="86" x2="57" y2="86" stroke="#5b6b7a" strokeWidth="1.5" />
      {/* Cap */}
      <rect x="24" y="4" width="24" height="10" rx="2" fill="#2456a6" />
    </svg>
  );
}

function SectionTitle({ index, titleAr, titleEn, lang }: { index: number; titleAr: string; titleEn: string; lang: Language }) {
  return (
    <h3
      className={`mb-3 flex items-center gap-3 text-base leading-snug font-bold text-clinical-text ${
        lang === 'ar'
          ? 'font-[family-name:var(--clinical-font-display)]'
          : 'font-[family-name:var(--clinical-font-display-latin)]'
      }`}
    >
      {/* 48px solid blue disc, white serif numeral (Source Serif 4 — the
          section numeral is a Latin digit, so it takes the Latin display
          face; the footer counter below takes the tabular numbers face). */}
      <span className="flex size-[length:var(--clinical-disc-size)] shrink-0 items-center justify-center rounded-[length:var(--clinical-radius-pill)] bg-clinical-blue font-[family-name:var(--clinical-font-display-latin)] text-lg leading-none tabular-nums text-white">
        {String(index).padStart(2, '0')}
      </span>
      {lang === 'ar' ? titleAr : titleEn}
    </h3>
  );
}

export function DrugMonographsPage({ lang, onNavigate }: Props) {
  const isArabic = lang === 'ar';
  const { catalog } = useClinicalKnowledgeGraph();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(() => parseMonographHash());
  const [activeSection, setActiveSection] = useState<UnifiedDrugMonographSectionId>('overview');

  useEffect(() => {
    const sync = () => setSelectedId(parseMonographHash());
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', sync);
    };
  }, []);

  const drugs = useMemo(() => getAllUnifiedDrugMonographs(), []);
  const filteredDrugs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return drugs;
    return drugs.filter(drug =>
      drug.genericName.toLowerCase().includes(q) ||
      drug.genericNameAr.includes(searchQuery.trim()) ||
      drug.slug.toLowerCase().includes(q) ||
      drug.brandNames.some(brand => brand.toLowerCase().includes(q)) ||
      drug.pharmacologicClass.toLowerCase().includes(q)
    );
  }, [drugs, searchQuery]);

  const selectedDrug = selectedId ? getUnifiedDrugMonographByIdOrSlug(selectedId) : undefined;
  const dynamicInteractions = useMemo(
    () => (selectedDrug ? getDynamicDrugInteractionsForMonograph(selectedDrug.id) : null),
    [selectedDrug]
  );

  // Track the visible section (same pattern as the Topics page) so the
  // section chips and the prev/next footer always match what is on screen.
  useEffect(() => {
    if (!selectedDrug || typeof IntersectionObserver === 'undefined') return;
    const elements = UNIFIED_DRUG_MONOGRAPH_SECTIONS
      .map(section => document.getElementById(`mono-section-${section.id}`))
      .filter((element): element is HTMLElement => Boolean(element));
    if (!elements.length) return;
    const observer = new IntersectionObserver(
      entries => {
        const visible = entries
          .filter(entry => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        const id = visible?.target.getAttribute('id')?.replace('mono-section-', '') as UnifiedDrugMonographSectionId | undefined;
        if (id && UNIFIED_DRUG_MONOGRAPH_SECTIONS.some(s => s.id === id)) setActiveSection(id);
      },
      { rootMargin: '-15% 0px -70% 0px', threshold: [0, 0.1, 0.5] }
    );
    elements.forEach(element => observer.observe(element));
    return () => observer.disconnect();
  }, [selectedDrug?.id]);

  const selectDrug = (id: string) => {
    window.history.pushState(window.history.state, '', `${window.location.pathname}${window.location.search}${monographHash(id)}`);
    setSelectedId(id);
    setActiveSection('overview');
    window.scrollTo({ top: 0 });
  };

  const backToList = () => {
    window.history.pushState(window.history.state, '', `${window.location.pathname}${window.location.search}${monographHash()}`);
    setSelectedId(null);
  };

  const openTopic = (topicId: string) => {
    const hash = clinicalTopicHash(topicId);
    window.history.pushState(window.history.state, '', `${window.location.pathname}${window.location.search}${hash}`);
    onNavigate('encyclopedia');
  };

  const goToSection = (sectionId: UnifiedDrugMonographSectionId) => {
    setActiveSection(sectionId);
    scrollToSection(sectionId);
  };

  const activeSectionIndex = UNIFIED_DRUG_MONOGRAPH_SECTIONS.findIndex(s => s.id === activeSection);
  const prevSection = activeSectionIndex > 0 ? UNIFIED_DRUG_MONOGRAPH_SECTIONS[activeSectionIndex - 1] : undefined;
  const nextSection =
    activeSectionIndex >= 0 && activeSectionIndex < UNIFIED_DRUG_MONOGRAPH_SECTIONS.length - 1
      ? UNIFIED_DRUG_MONOGRAPH_SECTIONS[activeSectionIndex + 1]
      : undefined;

  // ---------- List view: one drug per row, tap to open its own page ----------
  if (!selectedDrug) {
    return (
      <div className="space-y-6">
        <div>
          <h1
            className={`flex items-center gap-2 text-base font-bold text-clinical-text ${
              isArabic
                ? 'font-[family-name:var(--clinical-font-display)]'
                : 'font-[family-name:var(--clinical-font-display-latin)]'
            }`}
          >
            <Pill aria-hidden="true" className="size-5 text-clinical-blue" />
            {isArabic ? 'الدراسات الدوائية' : 'Drug Monographs'}
          </h1>
          <p className="mt-1 text-xs leading-5 text-clinical-muted">
            {isArabic
              ? `${drugs.length} دواءً موثقًا من المراجع المضمّنة — اضغط أي دواء لفتح صفحته الكاملة بأقسامه الاثني عشر.`
              : `${drugs.length} referenced drugs from the embedded sources — tap any drug to open its full 12-section page.`}
          </p>
        </div>

        <div className="relative">
          <Search aria-hidden="true" className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-clinical-muted" />
          <input
            type="search"
            value={searchQuery}
            onChange={event => setSearchQuery(event.target.value)}
            placeholder={isArabic ? 'ابحث عن دواء… (مثال: Vancomycin، وارفارين)' : 'Search a drug… (e.g. Vancomycin, Insulin)'}
            aria-label={isArabic ? 'بحث في الأدوية' : 'Search drugs'}
            className="min-h-11 w-full rounded-[length:var(--clinical-radius-card)] border border-clinical-border bg-clinical-surface px-9 py-2 text-sm text-clinical-text placeholder:text-clinical-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clinical-focus"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label={isArabic ? 'مسح البحث' : 'Clear search'}
              className="absolute end-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-[length:var(--clinical-radius-box)] text-clinical-muted hover:bg-clinical-surface-subtle"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          )}
        </div>

        {filteredDrugs.length === 0 ? (
          <ClinicalEmptyState
            icon={<Pill />}
            title={isArabic ? 'لا توجد أدوية مطابقة' : 'No matching drugs'}
            description={isArabic ? 'جرّب اسمًا عامًا أو تجاريًا آخر.' : 'Try another generic or brand name.'}
          />
        ) : (
          <div className="space-y-2.5">
            {filteredDrugs.map(drug => (
              <button
                key={drug.id}
                type="button"
                onClick={() => selectDrug(drug.id)}
                className="w-full rounded-[length:var(--clinical-radius-card)] border border-clinical-border bg-clinical-surface p-4 text-start shadow-clinical transition hover:border-clinical-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clinical-focus"
              >
                <span className="flex items-start justify-between gap-2">
                  <span className="min-w-0">
                    <span className="block truncate font-[family-name:var(--clinical-font-display-latin)] text-sm font-bold text-clinical-text">{drug.genericName}</span>
                    <span className="mt-0.5 block truncate font-[family-name:var(--clinical-font-display)] text-xs text-clinical-muted">{drug.genericNameAr}</span>
                  </span>
                  {drug.isHighAlertMedication && (
                    <span className="flex shrink-0 items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-extrabold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                      <AlertTriangle aria-hidden="true" className="size-3" />
                      {isArabic ? 'تنبيه عالٍ' : 'HIGH-ALERT'}
                    </span>
                  )}
                </span>
                <span className="mt-2 block text-[11px] leading-5 text-clinical-muted">
                  {drug.pharmacologicClass} • {drug.brandNames.join(', ')}
                </span>
                <span className="mt-1 block text-[11px] text-clinical-muted">
                  {isArabic ? 'الأقسام: ' : 'Sections: '}12 • {drug.indications.length} {isArabic ? 'استطبابًا' : 'indications'}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  // ---------- Detail view: dedicated per-drug page, 12 sequential sections ----------
  const drug: UnifiedDrugMonograph = selectedDrug;
  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={backToList}
        className="flex min-h-11 items-center gap-1.5 rounded-[length:var(--clinical-radius-box)] px-2 py-2 text-xs font-bold text-clinical-blue hover:bg-clinical-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clinical-focus"
      >
        {/* "‹" mirrors to "›" in RTL, so back points right in Arabic and
            left in English — same glyph approach as the Topics footer. */}
        <span aria-hidden="true">‹</span>
        {isArabic ? 'قائمة الأدوية' : 'All drugs'}
      </button>

      {/* Educational-draft disclaimer, as in Alerts/Guidelines — merged
          design safety alert: white card with a 6px amber inline-start rail. */}
      <div className="rounded-[length:var(--clinical-radius-card)] border border-clinical-border border-s-[6px] border-s-[color:var(--clinical-amber)] bg-clinical-surface px-4 py-3 text-[11px] leading-5 text-[color:var(--clinical-amber-text)] shadow-clinical">
        {isArabic
          ? 'مرجع تعليمي من الكتب المضمّنة — تحقق من الجرعة والتوصية في المصدر الأصلي قبل التطبيق السريري.'
          : 'Educational reference from the embedded books — verify dose and recommendation against the original source before clinical use.'}
      </div>

      {/* Navy chapter band: drug name in white serif — Latin name in
          Source Serif 4, Arabic name in Noto Naskh Arabic. */}
      <div className="rounded-[length:var(--clinical-radius-card)] bg-[color:var(--clinical-navy)] px-5 py-5 shadow-clinical">
        <h1 className="font-[family-name:var(--clinical-font-display-latin)] text-xl leading-snug font-bold text-white">{drug.genericName}</h1>
        <p className="mt-1 font-[family-name:var(--clinical-font-display)] text-lg leading-snug text-[color:var(--clinical-band-sub)]">{drug.genericNameAr}</p>
      </div>

      {/* Header card: vial drawing beside the drug facts */}
      <div className="rounded-[length:var(--clinical-radius-card)] border border-clinical-border bg-clinical-surface p-6 shadow-clinical">
        <div className="flex gap-4">
          <InsulinVial />
          <div className="min-w-0 flex-1">
            {drug.isHighAlertMedication && (
              <span className="flex w-fit items-center gap-1 rounded-full bg-rose-100 px-2.5 py-1 text-[11px] font-extrabold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                <AlertTriangle aria-hidden="true" className="size-3.5" />
                {isArabic ? 'دواء عالي التنبيه' : 'HIGH-ALERT'}
              </span>
            )}
            {drug.isHighAlertMedication && drug.highAlertNote && (
              <p className="mt-2 text-xs leading-5 text-rose-700 dark:text-rose-300">
                {/* Bidi isolation: the note carries thresholds ("≥ 3.3") whose
                    operator mirrors in RTL and renders inverted without it. */}
                <BidiText text={isArabic ? drug.highAlertNoteAr || drug.highAlertNote : drug.highAlertNote} />
              </p>
            )}
            <dl className="mt-3 space-y-1.5 text-xs">
              <div className="flex gap-2">
                <dt className="w-24 shrink-0 font-bold text-clinical-muted">{isArabic ? 'الفئة:' : 'Class:'}</dt>
                <dd className="min-w-0 text-clinical-text">{drug.pharmacologicClass}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="w-24 shrink-0 font-bold text-clinical-muted">{isArabic ? 'التصنيف:' : 'Category:'}</dt>
                <dd className="min-w-0 text-clinical-text">{isArabic ? drug.therapeuticCategoryAr : drug.therapeuticCategory}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="w-24 shrink-0 font-bold text-clinical-muted">ATC:</dt>
                <dd className="font-mono text-clinical-text">{drug.atcCode}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="w-24 shrink-0 font-bold text-clinical-muted">{isArabic ? 'الأسماء التجارية:' : 'Brands:'}</dt>
                <dd className="min-w-0 text-clinical-text">{drug.brandNames.join(', ')}</dd>
              </div>
            </dl>
            {drug.linkedTopicIds.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {drug.linkedTopicIds.map(topicId => (
                  <button
                    key={topicId}
                    type="button"
                    onClick={() => openTopic(topicId)}
                    className="flex min-h-9 items-center gap-1 rounded-[length:var(--clinical-radius-pill)] border border-clinical-border bg-clinical-surface-subtle px-2.5 text-[11px] font-bold text-clinical-blue hover:bg-clinical-info-soft"
                  >
                    <BookOpen aria-hidden="true" className="size-3.5" />
                    {resolveLinkedTopicLabel(topicId, catalog, lang)}
                  </button>
                ))}
                {drug.linkedCalculatorIds.map(calcId => (
                  <button
                    key={calcId}
                    type="button"
                    onClick={() => onNavigate('calculators')}
                    className="flex min-h-9 items-center gap-1 rounded-[length:var(--clinical-radius-pill)] border border-clinical-border bg-clinical-surface-subtle px-2.5 text-[11px] font-bold text-clinical-blue hover:bg-clinical-info-soft"
                  >
                    <Calculator aria-hidden="true" className="size-3.5" />
                    {resolveCalculatorChipLabel(calcId, lang)}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Section roadmap — chip strip, as in Topics */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar" role="navigation" aria-label={isArabic ? 'أقسام الدراسة الدوائية' : 'Monograph sections'}>
        {UNIFIED_DRUG_MONOGRAPH_SECTIONS.map(section => {
          const active = activeSection === section.id;
          return (
            <button
              key={section.id}
              type="button"
              onClick={() => goToSection(section.id)}
              aria-current={active ? 'location' : undefined}
              className={`flex min-h-11 shrink-0 items-center gap-1.5 rounded-[length:var(--clinical-radius-pill)] border px-3 py-2 text-xs font-semibold whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clinical-focus ${
                active
                  ? 'border-clinical-blue bg-clinical-blue text-white shadow-clinical'
                  : 'border-clinical-border bg-clinical-surface text-clinical-muted hover:bg-clinical-surface-subtle'
              }`}
            >
              <span className="font-[family-name:var(--clinical-font-numbers)] text-[10px] tabular-nums opacity-80">{String(section.number).padStart(2, '0')}</span>
              {isArabic ? section.titleAr : section.titleEn}
            </button>
          );
        })}
      </div>

      {/* The 12 sections, in order — 32px gaps, white 16px cards */}
      <div className="space-y-8">
        {UNIFIED_DRUG_MONOGRAPH_SECTIONS.map(section => (
          <section
            key={section.id}
            id={`mono-section-${section.id}`}
            className="scroll-mt-20 rounded-[length:var(--clinical-radius-card)] border border-clinical-border bg-clinical-surface p-6 shadow-clinical"
          >
            <SectionTitle index={section.number} titleAr={section.titleAr} titleEn={section.titleEn} lang={lang} />
            <MonographSectionBody drug={drug} sectionId={section.id} lang={lang} dynamicInteractions={dynamicInteractions} />
          </section>
        ))}
      </div>

      {/* Sequential prev/next navigation — same treatment as the Topics
          footer: equal-width buttons, labels clamped to 2 lines so a long
          section title cannot stretch one side, and an LTR section counter
          (without the isolate, "1 / 12" displays as "12 / 1" in RTL). */}
      <div className="flex items-stretch justify-between gap-2 pb-2">
        <button
          type="button"
          disabled={!prevSection}
          onClick={() => prevSection && goToSection(prevSection.id)}
          className="flex min-h-11 flex-1 items-center justify-center gap-1 rounded-[length:var(--clinical-radius-card)] border border-clinical-border bg-clinical-surface px-3 py-2 text-xs font-bold text-clinical-text disabled:opacity-40"
        >
          <span aria-hidden="true">‹</span>
          <span className="line-clamp-2 text-start">
            {prevSection ? (isArabic ? `السابق: ${prevSection.titleAr}` : `Previous: ${prevSection.titleEn}`) : isArabic ? 'السابق' : 'Previous'}
          </span>
        </button>
        <span dir="ltr" className="shrink-0 self-center font-[family-name:var(--clinical-font-numbers)] text-[11px] tabular-nums text-clinical-muted">
          {activeSectionIndex + 1} / {UNIFIED_DRUG_MONOGRAPH_SECTIONS.length}
        </span>
        <button
          type="button"
          disabled={!nextSection}
          onClick={() => nextSection && goToSection(nextSection.id)}
          className="flex min-h-11 flex-1 items-center justify-center gap-1 rounded-[length:var(--clinical-radius-card)] bg-clinical-blue px-4 py-2 text-xs font-bold text-white disabled:opacity-40"
        >
          <span className="line-clamp-2 text-start">
            {nextSection ? (isArabic ? `التالي: ${nextSection.titleAr}` : `Next: ${nextSection.titleEn}`) : isArabic ? 'التالي' : 'Next'}
          </span>
          <span aria-hidden="true">›</span>
        </button>
      </div>
    </div>
  );
}

/**
 * Renders one monograph section from the ported data only — nothing here
 * is written from memory. Every clinical item shows its source citation.
 */
function MonographSectionBody({
  drug,
  sectionId,
  lang,
  dynamicInteractions
}: {
  drug: UnifiedDrugMonograph;
  sectionId: UnifiedDrugMonographSectionId;
  lang: Language;
  dynamicInteractions: ReturnType<typeof getDynamicDrugInteractionsForMonograph> | null;
}) {
  const isArabic = lang === 'ar';
  // Bidi isolation: section prose is Arabic clinical text with Latin
  // thresholds and drug names — render it through BidiText so operators
  // ("<", "≥") cannot mirror and invert a threshold on screen.
  const text = (en: string, ar: string) => <BidiText text={isArabic ? ar || en : en} />;

  switch (sectionId) {
    case 'overview':
      return (
        <div className="space-y-3 text-xs leading-6 text-clinical-text">
          {/* Summary: bordered white "abstract" block with a start-side
              blue rule. */}
          <div className="rounded-[length:var(--clinical-radius-box)] border border-clinical-border border-s-[4px] border-s-[color:var(--clinical-blue)] bg-clinical-surface px-4 py-3">
            <p>{text(drug.overviewSummary, drug.overviewSummaryAr)}</p>
          </div>
          <div>
            <div className="mb-1.5 text-xs font-bold text-clinical-muted">
              {isArabic ? 'الحرائك الدوائية' : 'Pharmacokinetics'}
            </div>
            <dl className="space-y-1">
              {([
                [isArabic ? 'البدء:' : 'Onset:', drug.pharmacokinetics.onset],
                [isArabic ? 'الذروة:' : 'Peak:', drug.pharmacokinetics.peak],
                [isArabic ? 'نصف العمر:' : 'Half-life:', drug.pharmacokinetics.halfLife],
                [isArabic ? 'الأيض:' : 'Metabolism:', drug.pharmacokinetics.metabolism],
                [isArabic ? 'الإطراح:' : 'Elimination:', drug.pharmacokinetics.elimination]
              ] as const).map(([label, value]) => (
                <div key={label} className="flex gap-2">
                  <dt className="w-20 shrink-0 font-bold text-clinical-muted">{label}</dt>
                  <dd className="min-w-0">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
          {drug.primaryCitations.slice(0, 2).map((citation, idx) => (
            <Citation key={idx} citation={citation} lang={lang} />
          ))}
        </div>
      );
    case 'indications':
      return (
        <ul className="space-y-3">
          {drug.indications.map((item, idx) => (
            <li key={idx} className="rounded-[length:var(--clinical-radius-box)] border border-clinical-border bg-clinical-surface-subtle p-3">
              <div className="text-xs font-extrabold text-clinical-text">{text(item.indication, item.indicationAr)}</div>
              <div className="mt-1 text-[11px] leading-5 text-clinical-muted">
                {item.patientPopulation} • {item.evidenceStrength}
              </div>
              {(item.clinicalNotes || item.clinicalNotesAr) && (
                <p className="mt-1 text-xs leading-5 text-clinical-text">{text(item.clinicalNotes, item.clinicalNotesAr)}</p>
              )}
              <Citation citation={item.citation} lang={lang} />
            </li>
          ))}
        </ul>
      );
    case 'mechanism':
      return (
        <div className="space-y-3 text-xs leading-6 text-clinical-text">
          <p>{text(drug.mechanismOfAction, drug.mechanismOfActionAr)}</p>
          {drug.primaryCitations.slice(0, 1).map((citation, idx) => (
            <Citation key={idx} citation={citation} lang={lang} />
          ))}
        </div>
      );
    case 'adult-dosing':
      return (
        <ul className="space-y-3">
          {drug.adultDosing.map(item => (
            <li key={item.id} className="rounded-[length:var(--clinical-radius-box)] border border-clinical-border bg-clinical-surface-subtle p-3">
              <div className="text-xs font-extrabold text-clinical-text">{text(item.indication, item.indicationAr)}</div>
              <dl className="mt-2 space-y-1 text-xs">
                {([
                  [isArabic ? 'الطريق:' : 'Route:', item.route],
                  [isArabic ? 'الجرعة الأولية:' : 'Initial dose:', item.initialDose],
                  [isArabic ? 'جرعة الصيانة/الهدف:' : 'Maintenance / target:', item.maintenanceOrTargetDose],
                  [isArabic ? 'الجرعة القصوى:' : 'Max dose:', item.maxDose],
                  [isArabic ? 'المعايرة:' : 'Titration:', text(item.titrationSchedule, item.titrationScheduleAr)]
                ] as const).map(([label, value]) =>
                  value ? (
                    <div key={label} className="flex gap-2">
                      <dt className="w-28 shrink-0 font-bold text-clinical-muted">{label}</dt>
                      <dd className="min-w-0 text-clinical-text">{value}</dd>
                    </div>
                  ) : null
                )}
              </dl>
              {(item.clinicalPearl || item.clinicalPearlAr) && (
                <p className="mt-2 text-xs leading-5 text-clinical-text">
                  <span className="font-bold text-clinical-blue">{isArabic ? 'لؤلؤة سريرية: ' : 'Clinical pearl: '}</span>
                  {text(item.clinicalPearl, item.clinicalPearlAr)}
                </p>
              )}
              <Citation citation={item.citation} lang={lang} />
            </li>
          ))}
        </ul>
      );
    case 'pediatric-dosing': {
      const peds = drug.pediatricDosing;
      return (
        <div className="space-y-2 text-xs leading-6 text-clinical-text">
          {!peds.isSupportedInSources && (
            <p className="rounded-[length:var(--clinical-radius-card)] border border-clinical-border border-s-[6px] border-s-[color:var(--clinical-amber)] bg-clinical-surface px-4 py-3 text-[11px] leading-5 text-[color:var(--clinical-amber-text)]">
              {isArabic
                ? 'الجرعات للأطفال غير مدعومة في المصادر المفهرسة لهذا الدواء.'
                : 'Pediatric dosing is not supported in the indexed sources for this drug.'}
            </p>
          )}
          <p>{text(peds.summary, peds.summaryAr)}</p>
          {peds.weightBasedDose && (
            <p>
              <span className="font-bold text-clinical-muted">{isArabic ? 'جرعة حسب الوزن: ' : 'Weight-based dose: '}</span>
              {peds.weightBasedDose}
            </p>
          )}
          {(peds.precautions || peds.precautionsAr) && (
            <p>
              <span className="font-bold text-clinical-muted">{isArabic ? 'احتياطات: ' : 'Precautions: '}</span>
              {text(peds.precautions || '', peds.precautionsAr || '')}
            </p>
          )}
          <Citation citation={peds.citation} lang={lang} />
        </div>
      );
    }
    case 'renal-adjustment':
    case 'hepatic-adjustment': {
      const items = sectionId === 'renal-adjustment' ? drug.renalAdjustments : drug.hepaticAdjustments;
      if (items.length === 0) {
        return (
          <p className="text-xs leading-6 text-clinical-muted">
            {isArabic
              ? 'لا توجد قاعدة تعديل موثقة لهذا العضو في المصادر المفهرسة.'
              : 'No organ-adjustment rule is documented for this drug in the indexed sources.'}
          </p>
        );
      }
      return (
        <ul className="space-y-3">
          {items.map((item, idx) => (
            <li key={idx} className="rounded-[length:var(--clinical-radius-box)] border border-clinical-border bg-clinical-surface-subtle p-3">
              <div className="text-xs font-extrabold text-clinical-text">
                {text(item.thresholdLabel, item.thresholdLabelAr)}
                {item.renalMetric ? ` (${item.renalMetric})` : ''}
              </div>
              <p className="mt-1 text-xs leading-5 text-clinical-text">{text(item.recommendation, item.recommendationAr)}</p>
              <Citation citation={item.citation} lang={lang} />
            </li>
          ))}
        </ul>
      );
    }
    case 'contraindications':
      return (
        <ul className="space-y-3">
          {drug.contraindicationsAndWarnings.map((item, idx) => (
            <li key={idx} className="rounded-[length:var(--clinical-radius-box)] border border-clinical-border bg-clinical-surface-subtle p-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-extrabold text-clinical-text">{text(item.title, item.titleAr)}</span>
                <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-extrabold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                  {item.type} • {item.severity}
                </span>
              </div>
              <p className="mt-1 text-xs leading-5 text-clinical-text">{text(item.description, item.descriptionAr)}</p>
              <p className="mt-1 text-xs leading-5 text-clinical-text">
                <span className="font-bold text-clinical-blue">{isArabic ? 'الإجراء: ' : 'Action: '}</span>
                {text(item.clinicalAction, item.clinicalActionAr)}
              </p>
              <Citation citation={item.citation} lang={lang} />
            </li>
          ))}
        </ul>
      );
    case 'drug-interactions':
      return (
        <div className="space-y-3">
          <ul className="space-y-3">
            {drug.interactions.map((item, idx) => (
              <li key={idx} className="rounded-[length:var(--clinical-radius-box)] border border-clinical-border bg-clinical-surface-subtle p-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-extrabold text-clinical-text">{text(item.interactingAgent, item.interactingAgentAr)}</span>
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800 dark:bg-amber-950 dark:text-amber-200">
                    {item.severity}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-5 text-clinical-text">{text(item.mechanism, item.mechanismAr)}</p>
                <p className="mt-1 text-xs leading-5 text-clinical-text">
                  <span className="font-bold text-clinical-blue">{isArabic ? 'التدبير: ' : 'Management: '}</span>
                  {text(item.clinicalManagement, item.clinicalManagementAr)}
                </p>
                <Citation citation={item.citation} lang={lang} />
              </li>
            ))}
          </ul>
          {dynamicInteractions && dynamicInteractions.engineDatabaseMatches.length > 0 && (
            <div>
              <div className="mb-1.5 text-xs font-bold text-clinical-muted">
                {isArabic
                  ? `مطابقات إضافية من قاعدة تداخلات التطبيق (${dynamicInteractions.engineDatabaseMatches.length})`
                  : `Additional matches from the in-app interaction database (${dynamicInteractions.engineDatabaseMatches.length})`}
              </div>
              <ul className="space-y-2">
                {dynamicInteractions.engineDatabaseMatches.map((match, idx) => (
                  <li key={idx} className="rounded-[length:var(--clinical-radius-box)] border border-clinical-border bg-clinical-surface-subtle p-3 text-xs leading-5 text-clinical-text">
                    <span className="font-extrabold">{match.interactingDrug}</span>
                    <span className="ms-1.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800 dark:bg-amber-950 dark:text-amber-200">
                      {match.severity}
                    </span>
                    <span className="block mt-1 text-clinical-muted">{match.effect}</span>
                    <span className="block text-clinical-muted">{match.management}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      );
    case 'monitoring':
      return (
        <ul className="space-y-3">
          {drug.monitoringParameters.map((item, idx) => (
            <li key={idx} className="rounded-[length:var(--clinical-radius-box)] border border-clinical-border bg-clinical-surface-subtle p-3">
              <div className="text-xs font-extrabold text-clinical-text">{text(item.parameter, item.parameterAr)}</div>
              <dl className="mt-1.5 space-y-1 text-xs">
                {([
                  [isArabic ? 'التكرار:' : 'Frequency:', item.frequency],
                  [isArabic ? 'الهدف:' : 'Target:', item.targetRange],
                  [isArabic ? 'عند الخلل:' : 'If abnormal:', text(item.actionIfAbnormal, item.actionIfAbnormalAr)]
                ] as const).map(([label, value]) =>
                  value ? (
                    <div key={label} className="flex gap-2">
                      <dt className="w-20 shrink-0 font-bold text-clinical-muted">{label}</dt>
                      <dd className="min-w-0 text-clinical-text">{value}</dd>
                    </div>
                  ) : null
                )}
              </dl>
            </li>
          ))}
        </ul>
      );
    case 'administration':
      return (
        <ul className="space-y-3">
          {drug.administrationGuidelines.map((item, idx) => (
            <li key={idx} className="rounded-[length:var(--clinical-radius-box)] border border-clinical-border bg-clinical-surface-subtle p-3">
              <div className="text-xs font-extrabold text-clinical-text">{text(item.title, item.titleAr)}</div>
              <p className="mt-1 text-xs leading-5 text-clinical-text">{text(item.instruction, item.instructionAr)}</p>
              {item.infusionRateNote && (
                <p className="mt-1 text-xs leading-5 text-clinical-muted">{item.infusionRateNote}</p>
              )}
              {item.compatibilityNote && (
                <p className="mt-1 text-xs leading-5 text-clinical-muted">{item.compatibilityNote}</p>
              )}
            </li>
          ))}
        </ul>
      );
    case 'references':
      return (
        <ul className="space-y-2.5">
          {drug.primaryCitations.map((citation, idx) => (
            // All three lines are English source text: isolate the whole
            // card, or the excerpt's opening quote is reordered mid-line.
            <li key={idx} dir="ltr" className="rounded-[length:var(--clinical-radius-box)] border border-clinical-border bg-clinical-surface-subtle p-3">
              <div className="text-xs font-extrabold text-clinical-text">
                {citation.bookTitle} — {citation.chapterTitle}
              </div>
              <div className="mt-0.5 text-[11px] text-clinical-muted">
                {citation.pageRange}
                {citation.evidenceGrade ? ` • ${citation.evidenceGrade}` : ''}
              </div>
              {citation.verbatimExcerpt && (
                <p className="mt-1 text-[11px] leading-5 text-clinical-muted">“{citation.verbatimExcerpt}”</p>
              )}
            </li>
          ))}
        </ul>
      );
  }
}
