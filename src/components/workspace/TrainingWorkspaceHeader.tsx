import { Database, FileDown, GraduationCap } from 'lucide-react';
import type { Language } from '../../types/clinical';
import { ClinicalBadge, ClinicalPanel } from '../ui/clinical';

interface Props { lang: Language; syndromeCount: number; caseCount: number; onOpenReference: () => void; onExportReference: () => void; }

// Redesign: the three-mode card grid was removed — mode navigation is now a
// stepped flow (Stepper + StepperNav) in TrainingPanel, one task per screen.
// This header keeps the title, counts and the reference/export actions.
export function TrainingWorkspaceHeader({ lang, syndromeCount, caseCount, onOpenReference, onExportReference }: Props) {
  const isArabic = lang === 'ar';
  return <ClinicalPanel
    title={<span className="flex items-center gap-2"><span className="flex size-9 shrink-0 items-center justify-center rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-icon-box,#eaf0f8)]"><GraduationCap aria-hidden="true" className="size-5 text-clinical-blue" /></span>{isArabic ? 'أكاديمية التدريب والحالات السريرية' : 'Clinical training & case academy'}</span>}
    description={isArabic ? 'تعلّم المنهجية، طبّقها على حالات تفاعلية، ثم اختبر جاهزية التطبيق بحالات معيارية.' : 'Learn the workflow, apply it to interactive cases, then validate the app with benchmark scenarios.'}
    actions={<div className="flex flex-wrap gap-2"><ClinicalBadge tone="info">{syndromeCount} {isArabic ? 'متلازمات' : 'syndromes'}</ClinicalBadge><ClinicalBadge tone="verified">{caseCount} {isArabic ? 'حالات' : 'cases'}</ClinicalBadge></div>}
  >
    <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2 text-xs text-clinical-muted"><Database aria-hidden="true" className="size-4 text-clinical-blue" />{isArabic ? 'قاعدة تدريب محلية مرتبطة بالمراجع السريرية' : 'Local training database linked to clinical references'}</div><div className="flex gap-2"><button type="button" onClick={onOpenReference} className="inline-flex min-h-9 items-center gap-1.5 rounded-clinical border border-clinical-border px-2.5 text-xs font-semibold text-clinical-text hover:bg-clinical-surface-subtle"><Database aria-hidden="true" className="size-3.5 text-clinical-blue" />{isArabic ? 'فتح الدليل' : 'Open guide'}</button><button type="button" onClick={onExportReference} className="inline-flex min-h-9 items-center gap-1.5 rounded-clinical border border-clinical-border px-2.5 text-xs font-semibold text-clinical-text hover:bg-clinical-surface-subtle"><FileDown aria-hidden="true" className="size-3.5 text-clinical-success" />{isArabic ? 'تصدير' : 'Export'}</button></div></div>
  </ClinicalPanel>;
}
