/**
 * Zation-style home gateway (approved page map, 2026-12-10): the crowded
 * dashboard action grid is gone. Home is search-first — one big search
 * over topics, drugs and patients — plus exactly 4 quick links and the
 * recently viewed topics. Every section lives on its own full page.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calculator,
  Clock,
  Library,
  Pill,
  Search,
  Stethoscope,
  Users,
  X
} from 'lucide-react';
import type { AppTab } from '../lib/navigation';
import type { Language, Patient } from '../types/clinical';
import { useClinicalKnowledgeGraph } from '../hooks/useClinicalKnowledgeGraph';
import { useTopicHistory } from '../hooks/useTopicHistory';
import { clinicalTopicHash } from '../lib/knowledgeGraph/topicRoutes';
import { getAllUnifiedDrugMonographs } from '../lib/unifiedDrugMonographEngine';
import { ClinicalEmptyState, ClinicalPanel } from './ui/clinical';

interface Props {
  lang: Language;
  patients: Patient[];
  onNavigate: (tab: AppTab) => void;
  onOpenPatient: (patient: Patient) => void;
}

export function ClinicalHomePage({ lang, patients, onNavigate, onOpenPatient }: Props) {
  const isArabic = lang === 'ar';
  const { catalog, search } = useClinicalKnowledgeGraph();
  const { recentTopics } = useTopicHistory();
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);
  // Merged B+C tokens (worker A owns src/index.css): each var() carries the
  // merged-design value as fallback until the tokens land.
  const displayFontStyle = {
    fontFamily: isArabic
      ? 'var(--clinical-font-display, "Noto Naskh Arabic", "Source Serif 4", serif)'
      : 'var(--clinical-font-display-latin, "Source Serif 4", Georgia, serif)'
  } as const;
  const numbersFontStyle = { fontFamily: 'var(--clinical-font-numbers, "Readex Pro", ui-monospace, monospace)' } as const;

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(searchQuery), 180);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const topicResults = useMemo(() => {
    const q = debouncedQuery.trim();
    if (!q) return [];
    return search(q).slice(0, 4).map(match => match.topic);
  }, [debouncedQuery, search]);

  const drugResults = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    if (!q) return [];
    return getAllUnifiedDrugMonographs()
      .filter(drug =>
        drug.genericName.toLowerCase().includes(q) ||
        drug.genericNameAr.includes(debouncedQuery.trim()) ||
        drug.slug.toLowerCase().includes(q) ||
        drug.brandNames.some(brand => brand.toLowerCase().includes(q))
      )
      .slice(0, 4);
  }, [debouncedQuery]);

  const patientResults = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    if (!q) return [];
    return patients
      .filter(p =>
        p.name.toLowerCase().includes(q) ||
        p.nameEn.toLowerCase().includes(q) ||
        p.mrn.toLowerCase().includes(q) ||
        p.room.toLowerCase().includes(q)
      )
      .slice(0, 4);
  }, [debouncedQuery, patients]);

  const hasQuery = debouncedQuery.trim().length > 0;
  const hasResults = topicResults.length > 0 || drugResults.length > 0 || patientResults.length > 0;

  const openTopic = (slug: string) => {
    const hash = clinicalTopicHash(slug);
    window.history.pushState(window.history.state, '', `${window.location.pathname}${window.location.search}${hash}`);
    onNavigate('encyclopedia');
  };

  const openDrug = (id: string) => {
    window.history.pushState(window.history.state, '', `${window.location.pathname}${window.location.search}#/monographs/${encodeURIComponent(id)}`);
    onNavigate('monographs');
  };

  const recentTopicItems = useMemo(
    () =>
      recentTopics
        .map(id => catalog.find(item => item.id === id))
        .filter((item): item is NonNullable<typeof item> => Boolean(item))
        .slice(0, 6),
    [recentTopics, catalog]
  );

  const quickLinks: Array<{ tab: AppTab; icon: typeof BookOpen; titleAr: string; titleEn: string; hintAr: string; hintEn: string }> = [
    { tab: 'encyclopedia', icon: BookOpen, titleAr: 'المواضيع السريرية', titleEn: 'Clinical Topics', hintAr: 'الموسوعة بأقسامها المتتالية', hintEn: 'Encyclopedia, section by section' },
    { tab: 'monographs', icon: Pill, titleAr: 'الدراسات الدوائية', titleEn: 'Drug Monographs', hintAr: 'صفحة مستقلة لكل دواء', hintEn: 'A dedicated page per drug' },
    { tab: 'guidelines', icon: Library, titleAr: 'المكتبة والمراجع', titleEn: 'Library & References', hintAr: 'الكتب السبعة والفصول', hintEn: 'The 7 books and chapters' },
    { tab: 'calculators', icon: Calculator, titleAr: 'الحاسبات السريرية', titleEn: 'Clinical Calculators', hintAr: 'حاسبة واحدة في كل شاشة', hintEn: 'One calculator per screen' }
  ];

  return (
    <div className="space-y-8">
      {/* Search-first gateway — navy chapter band, white serif title, large
          pill search with a circular blue go button. */}
      <div className="overflow-hidden rounded-[var(--clinical-radius-card,16px)] bg-clinical-navy shadow-clinical">
        <div className="p-5 sm:p-6">
          <div className="mb-4 flex items-start gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-[var(--clinical-radius-box,10px)] bg-white/10 text-white">
              <Stethoscope aria-hidden="true" className="size-5" />
            </span>
            <div className="min-w-0">
              <h1 style={displayFontStyle} className="text-2xl leading-9 text-white sm:text-[28px]">
                {isArabic ? 'بوابة المعرفة السريرية' : 'Clinical Knowledge Gateway'}
              </h1>
              <p className="mt-1 text-sm leading-6 text-[var(--clinical-band-sub,#c8d6e2)]">
                {isArabic
                  ? 'ابحث في المواضيع والأدوية والمرضى — ثم انتقل إلى صفحة القسم مباشرة.'
                  : 'Search topics, drugs and patients — then jump straight to the section page.'}
              </p>
            </div>
          </div>
          <div className="relative">
            <Search aria-hidden="true" className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-clinical-muted" />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={event => setSearchQuery(event.target.value)}
              placeholder={isArabic ? 'ابحث… موضوع، دواء، مريض' : 'Search… topic, drug, patient'}
              aria-label={isArabic ? 'بحث شامل' : 'Unified search'}
              className="min-h-14 w-full rounded-[var(--clinical-radius-pill,999px)] border-0 bg-white py-3 pe-[6.5rem] ps-12 text-base text-clinical-text placeholder:text-clinical-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clinical-focus"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={isArabic ? 'مسح البحث' : 'Clear search'}
                className="absolute end-14 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-clinical-muted hover:bg-clinical-surface-subtle"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => searchInputRef.current?.focus()}
              aria-label={isArabic ? 'بحث' : 'Search'}
              className="absolute end-1.5 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-clinical-blue text-white transition-colors hover:bg-clinical-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              {isArabic ? <ArrowLeft aria-hidden="true" className="size-5" /> : <ArrowRight aria-hidden="true" className="size-5" />}
            </button>
          </div>
        </div>
      </div>

      {hasQuery && (
        <div className="rounded-[var(--clinical-radius-card,16px)] border border-clinical-border bg-clinical-surface p-4 shadow-clinical sm:p-5">
          <div className="space-y-3">
            {!hasResults && (
              <p className="text-sm text-clinical-muted">
                {isArabic ? 'لا توجد نتائج مطابقة — جرّب: DKA، فانكومايسين.' : 'No matching results — try DKA or Vancomycin.'}
              </p>
            )}
            {topicResults.length > 0 && (
              <div>
                <div className="mb-1.5 text-xs font-bold text-clinical-muted">
                  {isArabic ? `مواضيع (${topicResults.length})` : `Topics (${topicResults.length})`}
                </div>
                {topicResults.map(topic => (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => openTopic(topic.slug)}
                    className="flex min-h-11 w-full items-center gap-2 rounded-[var(--clinical-radius-box,10px)] border border-clinical-border px-3 py-2 text-start text-sm font-semibold text-clinical-text hover:bg-clinical-surface-subtle"
                  >
                    <BookOpen aria-hidden="true" className="size-4 shrink-0 text-clinical-blue" />
                    <span className="min-w-0 truncate">{isArabic ? topic.arabicName : topic.englishName}</span>
                  </button>
                ))}
              </div>
            )}
            {drugResults.length > 0 && (
              <div>
                <div className="mb-1.5 text-xs font-bold text-clinical-muted">
                  {isArabic ? `أدوية (${drugResults.length})` : `Drugs (${drugResults.length})`}
                </div>
                {drugResults.map(drug => (
                  <button
                    key={drug.id}
                    type="button"
                    onClick={() => openDrug(drug.id)}
                    className="flex min-h-11 w-full items-center gap-2 rounded-[var(--clinical-radius-box,10px)] border border-clinical-border px-3 py-2 text-start text-sm font-semibold text-clinical-text hover:bg-clinical-surface-subtle"
                  >
                    <Pill aria-hidden="true" className="size-4 shrink-0 text-clinical-blue" />
                    <span className="min-w-0 truncate">{drug.genericName}</span>
                    <span className="shrink-0 text-xs text-clinical-muted">{drug.brandNames[0]}</span>
                  </button>
                ))}
              </div>
            )}
            {patientResults.length > 0 && (
              <div>
                <div className="mb-1.5 text-xs font-bold text-clinical-muted">
                  {isArabic ? `مرضى (${patientResults.length})` : `Patients (${patientResults.length})`}
                </div>
                {patientResults.map(patient => (
                  <button
                    key={patient.id}
                    type="button"
                    onClick={() => onOpenPatient(patient)}
                    className="flex min-h-11 w-full items-center gap-2 rounded-[var(--clinical-radius-box,10px)] border border-clinical-border px-3 py-2 text-start text-sm font-semibold text-clinical-text hover:bg-clinical-surface-subtle"
                  >
                    <Users aria-hidden="true" className="size-4 shrink-0 text-clinical-blue" />
                    <span className="min-w-0 truncate">{isArabic ? patient.name : patient.nameEn}</span>
                    <span className="shrink-0 font-mono text-xs text-clinical-muted">{patient.room}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Exactly 4 quick links — large 2×2 tiles, white 16px cards with
          #eaf0f8 icon boxes. */}
      <div className="grid grid-cols-2 gap-4">
        {quickLinks.map(link => {
          const Icon = link.icon;
          return (
            <button
              key={link.tab}
              type="button"
              onClick={() => onNavigate(link.tab)}
              className="rounded-[var(--clinical-radius-card,16px)] border border-clinical-border bg-clinical-surface p-5 text-start shadow-clinical transition-colors hover:border-clinical-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clinical-focus"
            >
              <span className="mb-3 flex size-12 items-center justify-center rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-icon-box,#eaf0f8)] text-clinical-blue">
                <Icon aria-hidden="true" className="size-5" />
              </span>
              <span className="block text-[15px] font-bold leading-6 text-clinical-text">
                {isArabic ? link.titleAr : link.titleEn}
              </span>
              <span className="mt-0.5 block text-xs leading-5 text-clinical-muted">
                {isArabic ? link.hintAr : link.hintEn}
              </span>
            </button>
          );
        })}
      </div>

      {/* Recently viewed topics */}
      <ClinicalPanel title={isArabic ? 'شوهد مؤخرًا' : 'Recently viewed'} className="rounded-[var(--clinical-radius-card,16px)]">
        {recentTopicItems.length === 0 ? (
          <ClinicalEmptyState
            icon={<Clock />}
            title={isArabic ? 'لا توجد مواضيع حديثة بعد' : 'No recent topics yet'}
            description={isArabic ? 'المواضيع التي تفتحها ستظهر هنا للوصول السريع.' : 'Topics you open will appear here for quick access.'}
          />
        ) : (
          <div className="space-y-2">
            {recentTopicItems.map(item => (
              <button
                key={item.id}
                type="button"
                onClick={() => openTopic(item.slug)}
                className="flex min-h-11 w-full items-center gap-2 rounded-[var(--clinical-radius-box,10px)] border border-clinical-border px-3 py-2 text-start text-sm font-semibold text-clinical-text hover:bg-clinical-surface-subtle"
              >
                <Clock aria-hidden="true" className="size-4 shrink-0 text-clinical-muted" />
                <span className="min-w-0 truncate">{isArabic ? item.arabicName : item.englishName}</span>
                <span style={numbersFontStyle} className="shrink-0 text-xs tabular-nums text-clinical-muted">
                  {item.contributingSourceCount} {isArabic ? 'مراجع' : 'sources'}
                </span>
              </button>
            ))}
          </div>
        )}
      </ClinicalPanel>
    </div>
  );
}
