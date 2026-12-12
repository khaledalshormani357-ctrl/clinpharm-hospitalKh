import { BookOpen, CalendarDays, ListTree, Menu, Star } from 'lucide-react';
import type { ClinicalTopic } from '../../types/knowledgeGraph';
import type { Language } from '../../types/clinical';
import { ClinicalPanel } from '../ui/clinical';
import { BidiText } from '../../lib/bidiText';

interface Props {
  topic: ClinicalTopic;
  lang: Language;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onOpenTopics: () => void;
}

function formatRecordedDate(value: string, lang: Language): string | null {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar' : 'en', { year: 'numeric', month: 'short', day: 'numeric' }).format(date);
}

export function ClinicalTopicHeader({ topic, lang, isFavorite, onToggleFavorite, onOpenTopics }: Props) {
  const isArabic = lang === 'ar';
  const recordedDate = formatRecordedDate(topic.lastReviewedAt, lang);
  const title = isArabic ? topic.arabicName : topic.englishName;
  // Redesign: summary card first — an at-a-glance strip derived from the
  // topic record itself (no new clinical content).
  const populatedCount = topic.sectionsManifest.filter(section => section.availabilityStatus === 'populated').length;
  // Merged B+C tokens (worker A owns src/index.css): each var() carries the
  // merged-design value as fallback until the tokens land.
  const displayFontStyle = {
    fontFamily: isArabic
      ? 'var(--clinical-font-display, "Noto Naskh Arabic", "Source Serif 4", serif)'
      : 'var(--clinical-font-display-latin, "Source Serif 4", Georgia, serif)'
  } as const;
  const otherNameFontStyle = {
    fontFamily: isArabic
      ? 'var(--clinical-font-display-latin, "Source Serif 4", Georgia, serif)'
      : 'var(--clinical-font-display, "Noto Naskh Arabic", "Source Serif 4", serif)'
  } as const;
  return (
    <ClinicalPanel className="mb-4 rounded-[var(--clinical-radius-card,16px)]" contentClassName="p-0 sm:p-0" data-testid="clinical-topic-header">
      {/* Navy chapter band: white serif topic name, band-sub meta. */}
      <div className="bg-clinical-navy px-4 py-5 sm:px-6 sm:py-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <button type="button" onClick={onOpenTopics} aria-label={isArabic ? 'فتح قائمة الموضوعات' : 'Open topic list'} className="inline-flex size-11 shrink-0 items-center justify-center rounded-[var(--clinical-radius-box,10px)] border border-white/25 text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white md:hidden">
              <Menu aria-hidden="true" className="size-5" />
            </button>
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 font-semibold text-white">{isArabic ? topic.specialtyAr : topic.specialty}</span>
                <span className="rounded-full border border-white/25 px-2.5 py-1 text-white/90">{topic.topicType.replaceAll('_', ' ')}</span>
                {topic.status === 'conflicting_evidence' && <span className="rounded-full border border-white/25 bg-white/10 px-2.5 py-1 font-semibold text-white">{isArabic ? 'يتضمن تعارضًا مسجلًا' : 'Conflict recorded'}</span>}
              </div>
              <h1 style={displayFontStyle} className="text-2xl leading-9 text-white sm:text-[28px]" dir={isArabic ? 'rtl' : 'ltr'}><BidiText text={title} /></h1>
              {!isArabic && topic.arabicName && <p style={otherNameFontStyle} className="text-base text-[var(--clinical-band-sub,#c8d6e2)]" dir="rtl">{topic.arabicName}</p>}
              {isArabic && topic.englishName && <p style={otherNameFontStyle} className="text-base text-[var(--clinical-band-sub,#c8d6e2)]" dir="ltr">{topic.englishName}</p>}
            </div>
          </div>
          <button type="button" onClick={onToggleFavorite} aria-pressed={isFavorite} aria-label={isFavorite ? (isArabic ? 'إزالة من المفضلة' : 'Remove from favorites') : (isArabic ? 'إضافة إلى المفضلة' : 'Add to favorites')} className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-[var(--clinical-radius-box,10px)] border border-white/25 px-3 text-sm font-medium text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
            <Star aria-hidden="true" className={`size-4 ${isFavorite ? 'fill-white text-white' : 'text-[var(--clinical-band-sub,#c8d6e2)]'}`} />
            <span className="hidden sm:inline">{isFavorite ? (isArabic ? 'في المفضلة' : 'Saved') : (isArabic ? 'حفظ' : 'Save')}</span>
          </button>
        </div>
      </div>
      {/* White body: description, at-a-glance, record meta, disclaimer. */}
      <div className="space-y-4 p-4 sm:p-5">
        {/* Bidi isolation: Arabic description mixes Latin thresholds
          ("HFpEF; >= 50%", "HFmrEF; 41–49%") that mirror in RTL and
          render inverted without an LTR isolate — see src/lib/bidiText. */}
        <p className="max-w-prose text-[15px] leading-7 text-clinical-muted" dir={isArabic ? 'rtl' : 'ltr'}><BidiText text={isArabic ? topic.descriptionAr : topic.descriptionEn} /></p>
        <div className="flex flex-wrap items-center gap-1.5" aria-label={isArabic ? 'نظرة عامة على الموضوع' : 'Topic at a glance'}>
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--clinical-icon-box,#eaf0f8)] px-2.5 py-1 text-xs font-bold text-clinical-blue">
            <ListTree aria-hidden="true" className="size-3.5" />
            {isArabic ? `${populatedCount} من ${topic.sectionsManifest.length} أقسام موثقة` : `${populatedCount} of ${topic.sectionsManifest.length} sections documented`}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--clinical-icon-box,#eaf0f8)] px-2.5 py-1 text-xs font-bold text-clinical-blue">
            <BookOpen aria-hidden="true" className="size-3.5" />
            {isArabic ? `${topic.contributingSources.length} مصادر مشاركة` : `${topic.contributingSources.length} contributing sources`}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-clinical-border pt-3 text-xs text-clinical-muted">
          {topic.hierarchyPath.length > 0 && <span className="inline-flex items-center gap-1"><BookOpen aria-hidden="true" className="size-3.5" />{topic.hierarchyPath.join(' › ')}</span>}
          {topic.icd10Codes.length > 0 && <span>{isArabic ? 'ICD-10' : 'ICD-10'}: {topic.icd10Codes.join(', ')}</span>}
          {topic.snomedCodes.length > 0 && <span>SNOMED CT: {topic.snomedCodes.join(', ')}</span>}
          {recordedDate && <span className="inline-flex items-center gap-1"><CalendarDays aria-hidden="true" className="size-3.5" />{isArabic ? 'تاريخ المراجعة المسجل' : 'Recorded review date'}: <time dateTime={topic.lastReviewedAt}>{recordedDate}</time></span>}
        </div>
        <p className="text-xs leading-5 text-clinical-muted">{isArabic ? 'هذه بيانات موضوع من مستودع المعرفة، وليست تقييمًا لمريض أو توصية علاجية شخصية.' : 'This is a knowledge-repository topic record, not a patient assessment or individualized treatment recommendation.'}</p>
      </div>
    </ClinicalPanel>
  );
}
