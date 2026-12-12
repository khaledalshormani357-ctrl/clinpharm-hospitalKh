import { Calculator, Printer } from 'lucide-react';
import type { Language } from '../../types/clinical';
import { ClinicalBadge, ClinicalPanel } from '../ui/clinical';

export type CalculatorCategory = 'all' | 'pediatrics' | 'pk_renal_electrolytes' | 'cardio_icu_hepatic' | 'converters';
interface Props { lang: Language; categoryFilter: CalculatorCategory; onCategoryChange: (category: CalculatorCategory) => void; calculatorCount: number; onPrint: () => void; }

const categories: { key: CalculatorCategory; ar: string; en: string }[] = [
  { key: 'all', ar: 'كل الحاسبات', en: 'All calculators' },
  { key: 'pediatrics', ar: 'الأطفال والسوائل وPALS', en: 'Pediatrics, fluids & PALS' },
  { key: 'pk_renal_electrolytes', ar: 'الكلى والشوارد وTDM', en: 'Renal, electrolytes & TDM' },
  { key: 'cardio_icu_hepatic', ar: 'القلب والعناية والكبد', en: 'Cardio, ICU & hepatic' },
  { key: 'converters', ar: 'محولات الأدوية', en: 'Drug converters' },
];

// Redesign: the header keeps the title, the category filter (step 1 of the
// picker) and the PDF report action. The 15-calculator tab strip was
// removed — calculator selection is now a stepped picker grid in the panel
// (one task per screen), so the crowded horizontal tab bar is gone.
export function CalculatorWorkspaceHeader({ lang, categoryFilter, onCategoryChange, calculatorCount, onPrint }: Props) {
  const isArabic = lang === 'ar';
  return <ClinicalPanel
    title={<span className="flex items-center gap-2"><span className="flex size-9 shrink-0 items-center justify-center rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-icon-box,#eaf0f8)]"><Calculator aria-hidden="true" className="size-5 text-clinical-blue" /></span>{isArabic ? 'مركز الحاسبات السريرية' : 'Clinical calculator workspace'}</span>}
    description={isArabic ? 'اختر الحاسبة من الخطوة الأولى، ثم أدخل القيم وراجع النتيجة والتحذير السريري.' : 'Pick a calculator in step 1, then enter values and review the result and clinical safety context.'}
    actions={<button type="button" onClick={onPrint} className="inline-flex min-h-10 items-center gap-1.5 rounded-clinical border border-clinical-border px-3 text-xs font-semibold text-clinical-text hover:bg-clinical-surface-subtle"><Printer aria-hidden="true" className="size-4 text-clinical-blue" />{isArabic ? 'تقرير PDF' : 'PDF report'}</button>}
  >
    <div className="mb-3 flex items-center gap-2 text-xs text-clinical-muted"><ClinicalBadge tone="info">{calculatorCount} {isArabic ? 'حاسبة' : 'calculators'}</ClinicalBadge><span>{isArabic ? 'معادلات سريرية محلية — تحقق من السياق قبل اتخاذ القرار.' : 'Local clinical equations — verify context before making decisions.'}</span></div>
    <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label={isArabic ? 'مجموعات الحاسبات' : 'Calculator suites'}>{categories.map(category => <button key={category.key} type="button" role="tab" aria-selected={categoryFilter === category.key} onClick={() => onCategoryChange(category.key)} className={`min-h-10 shrink-0 rounded-clinical px-3 text-xs font-semibold ${categoryFilter === category.key ? 'bg-[var(--clinical-blue,#2456a6)] text-white' : 'border border-clinical-border text-clinical-muted hover:bg-clinical-surface-subtle'}`}>{isArabic ? category.ar : category.en}</button>)}</div>
  </ClinicalPanel>;
}
