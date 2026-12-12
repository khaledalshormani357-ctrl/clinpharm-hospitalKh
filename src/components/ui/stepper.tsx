import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Language } from '../../types/clinical';

export interface StepperStep {
  id: string;
  labelAr: string;
  labelEn: string;
}

interface StepperProps {
  steps: StepperStep[];
  current: number;
  onStepChange: (index: number) => void;
  lang: Language;
  /** Accessible label for the step list (defaults to Steps / الخطوات). */
  ariaLabel?: string;
}

/**
 * Shared stepped-flow indicator (redesign, Direction B): one task per
 * screen, with a progress bar and tappable step chips. Steps are purely
 * presentational — panels keep all of their own state and validation, and
 * only render the current step's content.
 *
 * Touch targets are >= 44px; chevrons mirror for RTL (forward is leftward
 * in Arabic, rightward in English).
 */
export function Stepper({ steps, current, onStepChange, lang, ariaLabel }: StepperProps) {
  const isArabic = lang === 'ar';
  const total = steps.length;
  const progress = total > 1 ? Math.round((current / (total - 1)) * 100) : 100;
  return (
    <div className="space-y-2.5" data-testid="stepper">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-bold font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums text-clinical-muted">
          {isArabic ? `الخطوة ${current + 1} من ${total}` : `Step ${current + 1} of ${total}`}
        </span>
        <span className="font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums text-[11px] text-clinical-muted" dir="ltr">
          {progress}%
        </span>
      </div>
      <div
        className="h-1.5 overflow-hidden rounded-full bg-[var(--clinical-divider,#e2e2dc)]"
        role="progressbar"
        aria-valuenow={current + 1}
        aria-valuemin={1}
        aria-valuemax={total}
        aria-label={ariaLabel || (isArabic ? 'تقدم الخطوات' : 'Step progress')}
      >
        <div
          className="h-full rounded-full bg-clinical-blue transition-all duration-300 motion-reduce:transition-none"
          style={{ width: `${progress}%` }}
        />
      </div>
      <ol
        aria-label={ariaLabel || (isArabic ? 'خطوات' : 'Steps')}
        className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar"
      >
        {steps.map((step, idx) => {
          const isCurrent = idx === current;
          const isDone = idx < current;
          return (
            <li key={step.id} className="shrink-0">
              <button
                type="button"
                onClick={() => onStepChange(idx)}
                aria-current={isCurrent ? 'step' : undefined}
                className={`flex min-h-11 items-center gap-2 rounded-clinical border px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clinical-focus ${
                  isCurrent
                    ? 'border-clinical-blue bg-clinical-blue text-white shadow-clinical'
                    : isDone
                      ? 'border-clinical-border bg-clinical-info-soft text-clinical-blue'
                      : 'border-clinical-border bg-clinical-surface text-clinical-muted hover:bg-clinical-surface-subtle'
                }`}
              >
                <span
                  className={`flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-[family-name:var(--clinical-font-display,serif)] ${
                    isCurrent
                      ? 'bg-white/25 text-white'
                      : isDone
                        ? 'bg-clinical-blue text-white'
                        : 'bg-[var(--clinical-icon-box,#eaf0f8)] text-[var(--clinical-blue,#2456a6)]'
                  }`}
                >
                  {isDone ? <Check aria-hidden="true" className="size-3" /> : idx + 1}
                </span>
                <span className="whitespace-nowrap">{isArabic ? step.labelAr : step.labelEn}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

interface StepperNavProps {
  current: number;
  total: number;
  onBack: () => void;
  onNext: () => void;
  lang: Language;
  /** Disable the Next button (e.g. current step failed validation). */
  nextDisabled?: boolean;
  /** Label for the Next button on the last step (e.g. Save). Defaults to Next. */
  nextLabel?: string;
  /** Hide the Back button on the first step. Defaults to true (shown only when current > 0). */
  showBack?: boolean;
}

/** Back / Next footer for a stepped flow. One primary action per screen. */
export function StepperNav({
  current,
  total,
  onBack,
  onNext,
  lang,
  nextDisabled = false,
  nextLabel,
  showBack = true
}: StepperNavProps) {
  const isArabic = lang === 'ar';
  const isFirst = current === 0;
  const isLast = current === total - 1;
  // RTL: forward is leftward, so Next points left and Back points right.
  const NextIcon = isArabic ? ChevronLeft : ChevronRight;
  const BackIcon = isArabic ? ChevronRight : ChevronLeft;
  return (
    <div className="flex items-center justify-between gap-2 border-t border-clinical-border pt-3">
      {showBack && !isFirst ? (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-clinical border border-clinical-border px-4 text-xs font-semibold text-clinical-text hover:bg-clinical-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clinical-focus"
        >
          <BackIcon aria-hidden="true" className="size-4" />
          {isArabic ? 'السابق' : 'Back'}
        </button>
      ) : (
        <span aria-hidden="true" />
      )}
      <button
        type="button"
        onClick={onNext}
        disabled={nextDisabled}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-clinical bg-clinical-blue px-5 text-xs font-bold text-white hover:brightness-95 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clinical-focus"
      >
        {nextLabel || (isLast ? (isArabic ? 'تم' : 'Done') : isArabic ? 'التالي' : 'Next')}
        {!isLast && <NextIcon aria-hidden="true" className="size-4" />}
      </button>
    </div>
  );
}
