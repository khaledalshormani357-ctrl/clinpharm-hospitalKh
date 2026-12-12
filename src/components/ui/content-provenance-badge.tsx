import {
  AlertCircle,
  BookCheck,
  CheckCircle2,
  Clock3,
  FileCheck2,
  Layers3,
  type LucideIcon
} from 'lucide-react';
import type { Language } from '../../types/clinical';
import type { ContentProvenanceState, SourceLayer } from '../../lib/knowledgeGraph/provenance';
import { sourceLayerLabel } from '../../lib/knowledgeGraph/provenance';

export interface ContentProvenanceBadgeProps {
  state: ContentProvenanceState;
  lang: Language;
  className?: string;
}

const STATE_PRESENTATION: Record<ContentProvenanceState, { label: Record<Language, string>; icon: LucideIcon; tone: string }> = {
  verbatim: {
    label: { ar: 'نص مستخرج من المرجع', en: 'Extracted source text' },
    icon: FileCheck2,
    tone: 'border-[var(--clinical-border,#e3e0d8)] bg-[var(--clinical-icon-box,#eaf0f8)] text-[var(--clinical-blue,#2456a6)]'
  },
  summarized: {
    label: { ar: 'ملخص مضمّن — ليس النص الأصلي', en: 'Embedded summary — not original source text' },
    icon: Layers3,
    tone: 'border-[var(--clinical-border,#e3e0d8)] bg-[var(--clinical-surface-subtle,#f8fafb)] text-[var(--clinical-muted,#657786)]'
  },
  'pharmacist-reviewed': {
    label: { ar: 'مراجعة صيدلي موثقة', en: 'Pharmacist-reviewed record' },
    icon: CheckCircle2,
    tone: 'border-[var(--clinical-success,#176b4d)]/40 bg-[var(--clinical-success-soft,#e9f5ef)] text-[var(--clinical-success,#176b4d)]'
  },
  'guideline-recommendation': {
    label: { ar: 'توصية من مصدر إرشادي', en: 'Guideline-source recommendation' },
    icon: BookCheck,
    tone: 'border-[var(--clinical-border,#e3e0d8)] bg-[var(--clinical-icon-box,#eaf0f8)] text-[var(--clinical-blue,#2456a6)]'
  },
  'pending-review': {
    label: { ar: 'بانتظار المراجعة', en: 'Pending review' },
    icon: Clock3,
    tone: 'border-[var(--clinical-amber,#d9a441)]/50 bg-[var(--clinical-warning-soft,#fff5db)] text-[var(--clinical-warning,#805600)]'
  },
  'source-metadata-unavailable': {
    label: { ar: 'بيانات المصدر غير متاحة', en: 'Source metadata unavailable' },
    icon: AlertCircle,
    tone: 'border-[var(--clinical-danger,#a52a24)]/40 bg-[var(--clinical-danger-soft,#fff0ef)] text-[var(--clinical-danger,#a52a24)]'
  }
};

/** The caller supplies a data-derived state; this component only renders it. */
export function ContentProvenanceBadge({ state, lang, className = '' }: ContentProvenanceBadgeProps) {
  const presentation = STATE_PRESENTATION[state];
  const Icon = presentation.icon;
  return (
    <span
      className={`inline-flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold leading-5 ${presentation.tone} ${className}`}
      aria-label={presentation.label[lang]}
    >
      <Icon aria-hidden="true" className="size-3.5 shrink-0" />
      <span>{presentation.label[lang]}</span>
    </span>
  );
}

export interface SourceLayerBadgeProps {
  layer: SourceLayer;
  lang: Language;
  className?: string;
}

export function SourceLayerBadge({ layer, lang, className = '' }: SourceLayerBadgeProps) {
  return (
    <span className={`inline-flex items-center rounded-full border border-clinical-border bg-clinical-surface-subtle px-2.5 py-1 text-xs font-medium text-clinical-muted ${className}`}>
      {sourceLayerLabel(layer, lang)}
    </span>
  );
}
