import { useState } from 'react';
import { BookMarked, BookOpen, CloudDownload, ExternalLink, List, MoreHorizontal, Printer, Share2, Sparkles } from 'lucide-react';
import type { Language } from '../../types/clinical';
import { ClinicalBadge, ClinicalPanel } from '../ui/clinical';

interface Props { lang: Language; bookCount: number; chapterCount: number; activeBookTitle: string; onImport: () => void; onAsk: () => void; onPrint: () => void; onShare: () => void; onToggleToc: () => void; }

// Redesign: one primary action per screen state. "Ask Copilot" stays
// visible; the secondary actions (import, print, share, Drive) move one
// level deeper behind a "More" menu (progressive disclosure).
// NOTE: the menu is rendered as a sibling AFTER the ClinicalPanel, not
// inside it — ClinicalPanel clips overflow (overflow-hidden), so a menu
// inside it is cut off at the panel's bottom edge. The wrapper is relative
// and the menu drops below the card (the buttons row is the card's last
// row, so it still lands directly under the trigger).
export function LibraryWorkspaceHeader({ lang, bookCount, chapterCount, activeBookTitle, onImport, onAsk, onPrint, onShare, onToggleToc }: Props) {
  const isArabic = lang === 'ar';
  const [moreOpen, setMoreOpen] = useState(false);
  const closeMore = () => setMoreOpen(false);
  return (
    <div className="relative">
      <ClinicalPanel
        title={<span className="flex items-center gap-2"><span className="flex size-9 shrink-0 items-center justify-center rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-icon-box,#eaf0f8)]"><BookMarked aria-hidden="true" className="size-5 text-clinical-blue" /></span>{isArabic ? 'المكتبة والمراجع السريرية' : 'Clinical library & references'}</span>}
        description={isArabic ? 'ابحث في الفصول، راجع المصدر، وافتح صفحة PDF الأصلية عند توفرها دون فقدان سياق القراءة.' : 'Search chapters, inspect provenance, and open the original PDF page without losing reading context.'}
        actions={<div className="flex flex-wrap justify-end gap-2"><ClinicalBadge tone="info"><BookOpen aria-hidden="true" className="size-3.5" />{bookCount} {isArabic ? 'مراجع' : 'sources'}</ClinicalBadge><ClinicalBadge tone="verified">{chapterCount} {isArabic ? 'فصول' : 'chapters'}</ClinicalBadge><button type="button" onClick={onToggleToc} className="inline-flex min-h-9 items-center gap-1.5 rounded-clinical border border-clinical-border px-2.5 text-xs font-semibold text-clinical-text hover:bg-clinical-surface-subtle lg:hidden"><List aria-hidden="true" className="size-4" />{isArabic ? 'الفهرس' : 'Contents'}</button></div>}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 text-xs text-clinical-muted"><span className="font-semibold text-clinical-text">{isArabic ? 'المصدر الحالي: ' : 'Current source: '}</span><span className="truncate" dir="ltr">{activeBookTitle}</span></div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={onAsk} className="inline-flex min-h-10 items-center gap-1.5 rounded-clinical border border-clinical-warning/30 bg-clinical-warning-soft px-3 text-xs font-semibold text-clinical-warning hover:brightness-95"><Sparkles aria-hidden="true" className="size-4" />{isArabic ? 'اسأل المساعد' : 'Ask Copilot'}</button>
            <button type="button" onClick={() => setMoreOpen(value => !value)} aria-expanded={moreOpen} aria-label={isArabic ? 'إجراءات إضافية' : 'More actions'} className="inline-flex min-h-10 items-center gap-1.5 rounded-clinical border border-clinical-border px-3 text-xs font-semibold text-clinical-text hover:bg-clinical-surface-subtle"><MoreHorizontal aria-hidden="true" className="size-4" />{isArabic ? 'المزيد' : 'More'}</button>
          </div>
        </div>
      </ClinicalPanel>
      {moreOpen && (
        <>
          <button type="button" aria-label={isArabic ? 'إغلاق القائمة' : 'Close menu'} onClick={closeMore} className="fixed inset-0 z-10 cursor-default" />
          <div className="absolute right-0 top-full z-20 mt-2 w-60 rounded-[var(--clinical-radius-card,16px)] border border-clinical-border bg-clinical-surface p-2 shadow-clinical">
            <button type="button" onClick={() => { onImport(); closeMore(); }} className="flex min-h-11 w-full items-center gap-2 rounded-clinical px-3 text-start text-xs font-semibold text-clinical-text hover:bg-clinical-surface-subtle"><CloudDownload aria-hidden="true" className="size-4 shrink-0 text-clinical-success" />{isArabic ? 'استيراد PDF' : 'Import PDF'}</button>
            <button type="button" onClick={() => { onPrint(); closeMore(); }} className="mt-1 flex min-h-11 w-full items-center gap-2 rounded-clinical px-3 text-start text-xs font-semibold text-clinical-text hover:bg-clinical-surface-subtle"><Printer aria-hidden="true" className="size-4 shrink-0" />{isArabic ? 'طباعة الفصل' : 'Print chapter'}</button>
            <button type="button" onClick={() => { onShare(); closeMore(); }} className="mt-1 flex min-h-11 w-full items-center gap-2 rounded-clinical px-3 text-start text-xs font-semibold text-clinical-text hover:bg-clinical-surface-subtle"><Share2 aria-hidden="true" className="size-4 shrink-0" />{isArabic ? 'مشاركة الفصل' : 'Share chapter'}</button>
            <a href="https://www.google.com/drive/" target="_blank" rel="noopener noreferrer" className="mt-1 flex min-h-11 w-full items-center gap-2 rounded-clinical px-3 text-start text-xs font-semibold text-clinical-text hover:bg-clinical-surface-subtle"><ExternalLink aria-hidden="true" className="size-4 shrink-0" />{isArabic ? 'فتح Google Drive' : 'Open Google Drive'}</a>
          </div>
        </>
      )}
    </div>
  );
}
