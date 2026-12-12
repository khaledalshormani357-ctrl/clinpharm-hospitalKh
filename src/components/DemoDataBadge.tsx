import { TriangleAlert } from 'lucide-react';
import type { Language } from '../types/clinical';

/**
 * Unmissable "demo data" badge (Phase 1 safety fix C3). Shown whenever
 * bundled synthetic fixtures are active — patients workspace header,
 * patient details view, and the app-wide banner in DashboardLayout.
 * The fixtures are not real patient records and must never be mistaken
 * for them or used for care decisions.
 */
export function DemoDataBadge({
  lang,
  className = ''
}: {
  lang: Language;
  className?: string;
}) {
  return (
    <div
      role="note"
      aria-label={
        lang === 'ar'
          ? 'بيانات تجريبية: ليست سجلات حقيقية'
          : 'Demo data: not real records'
      }
      className={`flex flex-wrap items-center gap-2 rounded-clinical border-2 border-amber-500 bg-amber-100 px-3 py-2 text-amber-950 dark:border-amber-400 dark:bg-amber-950/60 dark:text-amber-100 ${className}`}
    >
      <TriangleAlert aria-hidden="true" className="size-4 shrink-0 text-amber-600 dark:text-amber-300" />
      <span className="text-xs font-black leading-5">
        {lang === 'ar' ? (
          <>
            بيانات تجريبية — <span className="whitespace-nowrap">Demo data</span>
          </>
        ) : (
          <>
            <span className="whitespace-nowrap">Demo data</span> — بيانات تجريبية
          </>
        )}
      </span>
      <span className="text-[11px] font-semibold leading-5">
        {lang === 'ar'
          ? 'ليست سجلات حقيقية ولا تُستخدم للرعاية.'
          : 'Not real records — not for patient care.'}
      </span>
    </div>
  );
}
