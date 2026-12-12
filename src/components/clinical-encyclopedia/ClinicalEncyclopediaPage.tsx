import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, Database, Search, X } from 'lucide-react';
import { useClinicalKnowledgeGraph } from '../../hooks/useClinicalKnowledgeGraph';
import { useTopicHistory } from '../../hooks/useTopicHistory';
import { buildSpecialtyGroups } from '../../lib/knowledgeGraph/specialtyGroups';
import { clinicalTopicHash, parseClinicalTopicHash } from '../../lib/knowledgeGraph/topicRoutes';
import type { ClinicalTopic, TopicSectionKey } from '../../types/knowledgeGraph';
import type { Language } from '../../types/clinical';
import { ClinicalEmptyState, ClinicalPanel } from '../ui/clinical';
import { ClinicalTopicHeader } from './ClinicalTopicHeader';
import { ClinicalTopicLayout } from './ClinicalTopicLayout';
import { ClinicalTopicSidebar, type TopicListFilter, type TopicSortMode } from './ClinicalTopicSidebar';
import { TopicSectionNavigation } from './TopicSectionNavigation';
import { ClinicalSectionRenderer } from './ClinicalSectionRenderer';
import { hasDrawerHistoryMarker, useBackDismiss } from '../../hooks/useBackDismiss';

interface Props {
  lang: Language;
  onOpenReference: (uri: string) => void;
}

function scrollToTopicSection(sectionKey: TopicSectionKey, lang: Language) {
  const element = document.getElementById(`topic-section-${sectionKey}`);
  if (!element || typeof element.scrollIntoView !== 'function') return;
  element.scrollIntoView({ behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
}

export function ClinicalEncyclopediaPage({ lang, onOpenReference }: Props) {
  const { catalog, getTopic, search, resolveUri } = useClinicalKnowledgeGraph();
  const { favorites, recentTopics, toggleFavorite, recordVisit } = useTopicHistory();
  const [topicRoute, setTopicRoute] = useState(() => typeof window === 'undefined' ? null : parseClinicalTopicHash(window.location.hash));
  const [mobileTopicDrawerOpen, setMobileTopicDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchTopicIds, setSearchTopicIds] = useState<string[] | undefined>();
  const [filter, setFilter] = useState<TopicListFilter>('all');
  const [sortMode, setSortMode] = useState<TopicSortMode>('category');
  const [activeSectionKey, setActiveSectionKey] = useState<TopicSectionKey | undefined>();
  const closeTopicDrawer = useCallback(() => {
    setMobileTopicDrawerOpen(false);
    if (typeof window !== 'undefined' && hasDrawerHistoryMarker(window.history.state)) window.history.back();
  }, []);
  useBackDismiss(mobileTopicDrawerOpen, () => setMobileTopicDrawerOpen(false));
  const groups = useMemo(() => buildSpecialtyGroups(catalog), [catalog]);
  const topicCatalogRecord = topicRoute
    ? catalog.find(item => item.slug === topicRoute.topicSlug || item.id === topicRoute.topicSlug)
    : catalog[0];
  const topic: ClinicalTopic | null = topicCatalogRecord ? getTopic(topicCatalogRecord.id) ?? null : null;
  const populatedSections = useMemo(
    () => topic?.sectionsManifest.filter(section => section.availabilityStatus === 'populated').sort((a, b) => a.sectionOrder - b.sectionOrder) || [],
    [topic]
  );
  const defaultSection = populatedSections[0]?.sectionKey;
  const currentSectionKey = topicRoute?.sectionKey && populatedSections.some(section => section.sectionKey === topicRoute.sectionKey)
    ? topicRoute.sectionKey
    : defaultSection;

  useEffect(() => {
    const syncRoute = () => setTopicRoute(parseClinicalTopicHash(window.location.hash));
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchTopicIds(undefined);
      return;
    }
    const timer = window.setTimeout(() => {
      setSearchTopicIds(search(searchQuery).map(match => match.topic.id));
    }, 180);
    return () => window.clearTimeout(timer);
  }, [search, searchQuery]);

  useEffect(() => {
    if (topic) recordVisit(topic.id);
  }, [topic?.id, recordVisit]);

  useEffect(() => {
    setActiveSectionKey(currentSectionKey);
  }, [topic?.id, currentSectionKey]);

  useEffect(() => {
    if (!topicRoute?.sectionKey) return;
    const section = populatedSections.find(item => item.sectionKey === topicRoute.sectionKey);
    if (!section) return;
    const scroll = () => scrollToTopicSection(section.sectionKey, lang);
    if (typeof window.requestAnimationFrame !== 'function') {
      scroll();
      return;
    }
    const frame = window.requestAnimationFrame(scroll);
    return () => window.cancelAnimationFrame?.(frame);
  }, [topic?.id, topicRoute?.sectionKey, populatedSections, lang]);

  useEffect(() => {
    if (!topic || typeof IntersectionObserver === 'undefined') return;
    const elements = populatedSections
      .map(section => document.getElementById(`topic-section-${section.sectionKey}`))
      .filter((element): element is HTMLElement => Boolean(element));
    if (!elements.length) return;
    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(entry => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      const key = visible?.target.getAttribute('data-section-key') as TopicSectionKey | null;
      if (key) setActiveSectionKey(key);
    }, { rootMargin: '-15% 0px -70% 0px', threshold: [0, 0.1, 0.5] });
    elements.forEach(element => observer.observe(element));
    return () => observer.disconnect();
  }, [topic?.id, populatedSections]);

  const updateHash = (slug: string, sectionKey?: TopicSectionKey, replace = false) => {
    const hash = clinicalTopicHash(slug, sectionKey);
    const url = `${window.location.pathname}${window.location.search}${hash}`;
    const method = replace ? 'replaceState' : 'pushState';
    window.history[method](window.history.state, '', url);
    setTopicRoute(parseClinicalTopicHash(hash));
  };

  const handleSelectTopic = (topicId: string) => {
    const selected = catalog.find(item => item.id === topicId);
    const replaceDrawerEntry = mobileTopicDrawerOpen && hasDrawerHistoryMarker(window.history.state);
    if (selected) updateHash(selected.slug, undefined, replaceDrawerEntry);
    if (replaceDrawerEntry) window.history.replaceState({}, '', window.location.href);
    setFilter('all');
    setSearchQuery('');
    setSearchTopicIds(undefined);
    setMobileTopicDrawerOpen(false);
  };

  const handleNavigateSection = (sectionKey: TopicSectionKey) => {
    if (!topic || !populatedSections.some(section => section.sectionKey === sectionKey)) return;
    setActiveSectionKey(sectionKey);
    updateHash(topic.slug, sectionKey);
    scrollToTopicSection(sectionKey, lang);
  };

  const canResolveUri = (uri: string) => Boolean(resolveUri(uri));
  const handleOpenKnowledgeTarget = (uri: string) => {
    const target = resolveUri(uri);
    if (!target) return;
    if (target.targetType === 'knowledge_topic' && target.topicSlug) {
      updateHash(target.topicSlug, target.sectionKey);
      setMobileTopicDrawerOpen(false);
      return;
    }
    onOpenReference(uri);
  };

  const isArabic = lang === 'ar';
  if (!topic) {
    const unknown = Boolean(topicRoute?.topicSlug);
    return (
      <div dir={isArabic ? 'rtl' : 'ltr'} className="min-h-[60vh] bg-clinical-bg p-4 sm:p-6">
        <ClinicalPanel title={isArabic ? 'الموسوعة السريرية' : 'Clinical encyclopedia'}>
          <ClinicalEmptyState title={unknown ? (isArabic ? 'الموضوع غير موجود' : 'Topic not found') : (isArabic ? 'لا توجد موضوعات بعد' : 'No topics available yet')} description={unknown ? (isArabic ? 'الرابط لا يطابق موضوعًا في مستودع المعرفة الحالي.' : 'The link does not match a topic in the current knowledge repository.') : undefined} icon={<Database />} />
        </ClinicalPanel>
      </div>
    );
  }

  return (
    <ClinicalTopicLayout
      lang={lang}
      sidebar={
        <ClinicalTopicSidebar
          topics={catalog}
          groups={groups}
          selectedTopicId={topic.id}
          selectedSpecialtyId={null}
          favoriteIds={favorites}
          recentIds={recentTopics}
          searchQuery={searchQuery}
          searchTopicIds={searchTopicIds}
          filter={filter}
          sortMode={sortMode}
          lang={lang}
          mobileOpen={mobileTopicDrawerOpen}
          onSearchChange={setSearchQuery}
          onFilterChange={setFilter}
          onSortModeChange={setSortMode}
          onSpecialtySelect={() => undefined}
          onSelectTopic={handleSelectTopic}
          onToggleFavorite={toggleFavorite}
          onCloseMobile={closeTopicDrawer}
        />
      }
      header={<>
        {/* Redesign: search-first entry. The topic list drawer stays for
            favourites/recents, but the primary way in is this search bar —
            it reuses the same search state as the sidebar. */}
        <div className="mb-4 rounded-[var(--clinical-radius-card,16px)] border border-clinical-border bg-clinical-surface p-3 shadow-clinical">
          <div className="relative">
            <Search aria-hidden="true" className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-clinical-muted" />
            <input
              type="search"
              value={searchQuery}
              onChange={event => setSearchQuery(event.target.value)}
              placeholder={isArabic ? 'ابحث عن موضوع سريري…' : 'Search clinical topics…'}
              aria-label={isArabic ? 'بحث في المواضيع السريرية' : 'Search clinical topics'}
              className="min-h-12 w-full rounded-[var(--clinical-radius-pill,999px)] border border-clinical-border bg-clinical-surface-subtle py-2 pe-11 ps-10 text-sm text-clinical-text placeholder:text-clinical-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clinical-focus"
            />
            {searchQuery && (
              <button type="button" onClick={() => setSearchQuery('')} aria-label={isArabic ? 'مسح البحث' : 'Clear search'} className="absolute end-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-clinical-muted hover:bg-clinical-surface-subtle">
                <X aria-hidden="true" className="size-4" />
              </button>
            )}
          </div>
          {searchQuery.trim() && searchTopicIds && (
            <div className="mt-2 space-y-1.5">
              <div className="text-xs font-bold text-clinical-muted">
                {searchTopicIds.length === 0
                  ? isArabic ? 'لا توجد مواضيع مطابقة — جرّب: الحماض الكيتوني، قصور القلب.' : 'No matching topics — try DKA or heart failure.'
                  : isArabic ? `مواضيع مطابقة (${searchTopicIds.length}):` : `Matching topics (${searchTopicIds.length}):`}
              </div>
              {catalog.filter(item => searchTopicIds.includes(item.id)).slice(0, 6).map(item => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTopic(item.id)}
                  className="flex min-h-11 w-full items-center justify-between gap-2 rounded-[var(--clinical-radius-box,10px)] border border-clinical-border px-3 py-2 text-start text-xs font-semibold text-clinical-text hover:bg-clinical-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clinical-focus"
                >
                  <span className="min-w-0 truncate">{isArabic ? item.arabicName : item.englishName}</span>
                  <span style={{ fontFamily: 'var(--clinical-font-numbers, "Readex Pro", ui-monospace, monospace)' }} className="shrink-0 text-[11px] tabular-nums text-clinical-muted">{item.contributingSourceCount} {isArabic ? 'مراجع' : 'sources'}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        <ClinicalTopicHeader topic={topic} lang={lang} isFavorite={favorites.includes(topic.id)} onToggleFavorite={() => toggleFavorite(topic.id)} onOpenTopics={() => setMobileTopicDrawerOpen(true)} />
      </>}
      sectionNavigation={<TopicSectionNavigation sections={populatedSections} activeSection={activeSectionKey} lang={lang} onNavigate={handleNavigateSection} />}
    >
      {populatedSections.length ? (
        <div className="space-y-8">
          {populatedSections.map(section => (
            <ClinicalSectionRenderer
              key={`${topic.id}-${section.id}`}
              topic={topic}
              section={section}
              lang={lang}
              active={activeSectionKey === section.sectionKey}
              isSummary={section.sectionKey === 'overview_definition'}
              canResolveUri={canResolveUri}
              onOpenReference={onOpenReference}
              onOpenTopicTarget={handleOpenKnowledgeTarget}
            />
          ))}
          {/* Sequential prev/next section navigation (Zation-style pages):
              one section at a time, step forward/back instead of scrolling
              through a crowded page. */}
          {(() => {
            const currentIndex = populatedSections.findIndex(s => s.sectionKey === currentSectionKey);
            const prevSection = currentIndex > 0 ? populatedSections[currentIndex - 1] : undefined;
            const nextSection =
              currentIndex >= 0 && currentIndex < populatedSections.length - 1
                ? populatedSections[currentIndex + 1]
                : undefined;
            return (
              <div className="mt-4 flex items-stretch justify-between gap-2 border-t border-clinical-border pt-4">
                <button
                  type="button"
                  disabled={!prevSection}
                  onClick={() => prevSection && handleNavigateSection(prevSection.sectionKey)}
                  className="flex min-h-11 flex-1 items-center justify-center gap-1 rounded-[var(--clinical-radius-box,10px)] border border-clinical-border bg-clinical-surface px-3 py-2 text-xs font-bold text-clinical-text hover:bg-clinical-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clinical-focus disabled:opacity-40"
                >
                  <span aria-hidden="true">‹</span>
                  <span className="line-clamp-2 text-start">
                    {prevSection
                      ? `${isArabic ? 'السابق: ' : 'Previous: '}${isArabic ? prevSection.titleAr : prevSection.titleEn}`
                      : isArabic ? 'السابق' : 'Previous'}
                  </span>
                </button>
                {/* LTR isolate: without it, "1 / 19" displays as "19 / 1" in RTL. */}
                <span dir="ltr" style={{ fontFamily: 'var(--clinical-font-numbers, "Readex Pro", ui-monospace, monospace)' }} className="shrink-0 self-center text-xs tabular-nums text-clinical-muted">
                  {currentIndex >= 0 ? `${currentIndex + 1} / ${populatedSections.length}` : ''}
                </span>
                <button
                  type="button"
                  disabled={!nextSection}
                  onClick={() => nextSection && handleNavigateSection(nextSection.sectionKey)}
                  className="flex min-h-11 flex-1 items-center justify-center gap-1 rounded-[var(--clinical-radius-box,10px)] bg-clinical-blue px-4 py-2 text-xs font-bold text-white hover:bg-clinical-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clinical-focus disabled:opacity-40"
                >
                  <span className="line-clamp-2 text-start">
                    {nextSection
                      ? `${isArabic ? 'التالي: ' : 'Next: '}${isArabic ? nextSection.titleAr : nextSection.titleEn}`
                      : isArabic ? 'التالي' : 'Next'}
                  </span>
                  <span aria-hidden="true">›</span>
                </button>
              </div>
            );
          })()}
        </div>
      ) : (
        <ClinicalEmptyState title={isArabic ? 'لا توجد أقسام بمحتوى متاح حاليًا' : 'No populated sections available'} description={isArabic ? 'لم تُنشأ أقسام بديلة أو موضوعات تجريبية.' : 'No placeholder sections or topics were created.'} icon={<BookOpen />} />
      )}
    </ClinicalTopicLayout>
  );
}
