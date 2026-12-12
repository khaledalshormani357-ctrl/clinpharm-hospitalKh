import { ListTree } from 'lucide-react';
import type { ClinicalTopicSection, TopicSectionKey } from '../../types/knowledgeGraph';
import type { Language } from '../../types/clinical';
import { BidiText } from '../../lib/bidiText';

interface Props {
  sections: ClinicalTopicSection[];
  activeSection?: TopicSectionKey;
  lang: Language;
  onNavigate: (sectionKey: TopicSectionKey) => void;
}

// Merged B+C tokens (worker A owns src/index.css): each var() carries the
// merged-design value as fallback until the tokens land.
const numbersFontStyle = { fontFamily: 'var(--clinical-font-numbers, "Readex Pro", ui-monospace, monospace)' } as const;

function SectionLinks({ sections, activeSection, lang, onNavigate }: Props) {
  return (
    <nav aria-label={lang === 'ar' ? 'أقسام الموضوع' : 'Topic sections'} className="space-y-1">
      {sections.map(section => {
        const active = activeSection === section.sectionKey;
        return (
          <button key={section.id} type="button" onClick={() => onNavigate(section.sectionKey)} aria-current={active ? 'location' : undefined} className={`min-h-11 w-full rounded-[var(--clinical-radius-box,10px)] px-2.5 py-2 text-start text-xs leading-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clinical-focus ${active ? 'border-s-2 border-clinical-blue bg-[var(--clinical-icon-box,#eaf0f8)] font-semibold text-clinical-navy' : 'text-clinical-muted hover:bg-clinical-surface-subtle hover:text-clinical-text'}`}>
            <span style={numbersFontStyle} className="me-1.5 text-[11px] tabular-nums">{String(section.sectionOrder).padStart(2, '0')}</span>
            <BidiText text={lang === 'ar' ? section.titleAr : section.titleEn} />
          </button>
        );
      })}
    </nav>
  );
}

export function TopicSectionNavigation(props: Props) {
  const isArabic = props.lang === 'ar';
  const { sections, activeSection, lang, onNavigate } = props;
  return (
    <>
      {/* Redesign: the table of contents is the roadmap. On phones it is an
          always-visible horizontal chip strip (no collapsed details to open);
          on wide screens it stays a sticky sidebar. */}
      <div className="mb-4 xl:hidden">
        <div className="mb-1.5 flex items-center gap-2 text-xs font-bold text-clinical-muted">
          <ListTree aria-hidden="true" className="size-4 text-clinical-blue" />
          <span>{isArabic ? 'خارطة أقسام الموضوع' : 'Topic roadmap'}</span>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar" role="navigation" aria-label={isArabic ? 'أقسام الموضوع' : 'Topic sections'}>
          {sections.map(section => {
            const active = activeSection === section.sectionKey;
            return (
              <button
                key={section.id}
                type="button"
                onClick={() => onNavigate(section.sectionKey)}
                aria-current={active ? 'location' : undefined}
                className={`flex min-h-11 shrink-0 items-center gap-1.5 rounded-[var(--clinical-radius-pill,999px)] border px-3.5 py-2 text-xs font-semibold whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clinical-focus ${
                  active
                    ? 'border-clinical-navy bg-clinical-navy text-white shadow-clinical'
                    : 'border-clinical-border bg-clinical-surface text-clinical-text hover:bg-clinical-surface-subtle'
                }`}
              >
                <span style={numbersFontStyle} className="text-[11px] tabular-nums opacity-80">{String(section.sectionOrder).padStart(2, '0')}</span>
                <BidiText text={lang === 'ar' ? section.titleAr : section.titleEn} />
              </button>
            );
          })}
        </div>
      </div>
      <aside className="sticky top-20 hidden max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-[var(--clinical-radius-card,16px)] border border-clinical-border bg-clinical-surface p-3 shadow-clinical xl:block" aria-label={isArabic ? 'في هذه الصفحة' : 'On this page'}>
        <h2 className="mb-2 px-2 text-sm font-bold text-clinical-text">{isArabic ? 'في هذه الصفحة' : 'On this page'}</h2>
        <SectionLinks {...props} />
      </aside>
    </>
  );
}
