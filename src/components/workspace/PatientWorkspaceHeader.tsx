import { useState } from 'react';
import { AlertTriangle, Building2, ClipboardPlus, FlaskConical, GraduationCap, LogOut, MoreHorizontal, Plus, Users } from 'lucide-react';
import { ClinicalPanel } from '../ui/clinical';
import type { Language, Patient } from '../../types/clinical';

interface PatientWorkspaceHeaderProps {
  lang: Language;
  patients: Patient[];
  /** True while the synthetic demo fixtures are loaded (Phase 1 fix C3). */
  demoMode: boolean;
  onToggleDemoMode: (enabled: boolean) => void;
  onOpenTraining: () => void;
  onAddPatient: () => void;
}

export function PatientWorkspaceHeader({ lang, patients, demoMode, onToggleDemoMode, onOpenTraining, onAddPatient }: PatientWorkspaceHeaderProps) {
  const isArabic = lang === 'ar';
  const critical = patients.filter(patient => patient.status === 'critical').length;
  const observation = patients.filter(patient => patient.status === 'observation').length;
  const dischargePlanned = patients.filter(patient => patient.status === 'discharge_planned').length;

  const metrics = [
    { label: isArabic ? 'إجمالي المرضى' : 'Total patients', value: patients.length, icon: Users, tone: 'text-clinical-info' },
    { label: isArabic ? 'حالات حرجة' : 'Critical', value: critical, icon: AlertTriangle, tone: 'text-clinical-danger' },
    { label: isArabic ? 'تحت الملاحظة' : 'Under observation', value: observation, icon: ClipboardPlus, tone: 'text-clinical-warning' },
    { label: isArabic ? 'خروج مخطط' : 'Discharge planned', value: dischargePlanned, icon: LogOut, tone: 'text-clinical-success' },
  ];

  // Redesign: one primary action per screen state. "إدخال مريض" stays
  // visible; the secondary actions (demo-data toggle, case guide) move one
  // level deeper behind a "More" menu (progressive disclosure).
  const [moreOpen, setMoreOpen] = useState(false);

  return (
    <div className="space-y-3">
      <ClinicalPanel
        title={
          <span className="flex items-center gap-2">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-icon-box,#eaf0f8)]"><Building2 aria-hidden="true" className="size-5 text-clinical-blue" /></span>
            {isArabic ? 'جولة الصيدلة الإكلينيكية بالأجنحة' : 'Inpatient clinical pharmacy rounds'}
          </span>
        }
        description={
          isArabic
            ? 'مساحة عمل موحّدة لمراجعة المرضى، المخاطر الدوائية، ووثائق الجولة اليومية.'
            : 'A unified workspace for patient review, medication safety, and daily rounding documentation.'
        }
        actions={
          <div className="relative flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMoreOpen(value => !value)}
              aria-expanded={moreOpen}
              aria-label={isArabic ? 'إجراءات إضافية' : 'More actions'}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-clinical border border-clinical-border px-3 text-xs font-semibold text-clinical-text hover:bg-clinical-surface-subtle"
            >
              <MoreHorizontal aria-hidden="true" className="size-4 text-clinical-blue" />
              {isArabic ? 'المزيد' : 'More'}
            </button>
            <button type="button" onClick={onAddPatient} className="inline-flex min-h-10 items-center gap-2 rounded-clinical bg-clinical-blue px-3 text-xs font-semibold text-white hover:brightness-95">
              <Plus aria-hidden="true" className="size-4" />
              {isArabic ? 'إدخال مريض' : 'New admission'}
            </button>
            {moreOpen && (
              <>
                <button
                  type="button"
                  aria-label={isArabic ? 'إغلاق القائمة' : 'Close menu'}
                  onClick={() => setMoreOpen(false)}
                  className="fixed inset-0 z-10 cursor-default"
                />
                <div className="absolute right-0 top-full z-20 mt-2 w-64 rounded-[var(--clinical-radius-card,16px)] border border-clinical-border bg-clinical-surface p-2 shadow-clinical">
                  <button
                    type="button"
                    onClick={() => { onToggleDemoMode(!demoMode); setMoreOpen(false); }}
                    aria-pressed={demoMode}
                    title={
                      isArabic
                        ? 'تحميل سجلات تجريبية اصطناعية للعرض والتطوير فقط — ليست سجلات حقيقية'
                        : 'Load synthetic demo records for display/development only — not real records'
                    }
                    className={
                      demoMode
                        ? 'flex min-h-11 w-full items-center gap-2 rounded-clinical border-2 border-[var(--clinical-amber,#d9a441)] bg-[var(--clinical-warning-soft,#fff5db)] px-3 text-start text-xs font-bold text-[var(--clinical-warning,#805600)] hover:brightness-95'
                        : 'flex min-h-11 w-full items-center gap-2 rounded-clinical border border-clinical-border px-3 text-start text-xs font-semibold text-clinical-text hover:bg-clinical-surface-subtle'
                    }
                  >
                    <FlaskConical aria-hidden="true" className="size-4 shrink-0 text-clinical-warning" />
                    {demoMode
                      ? isArabic ? 'إيقاف البيانات التجريبية' : 'Exit demo data'
                      : isArabic ? 'تحميل بيانات تجريبية' : 'Load demo data'}
                  </button>
                  <button
                    type="button"
                    onClick={() => { onOpenTraining(); setMoreOpen(false); }}
                    className="mt-1.5 flex min-h-11 w-full items-center gap-2 rounded-clinical border border-clinical-border px-3 text-start text-xs font-semibold text-clinical-text hover:bg-clinical-surface-subtle"
                  >
                    <GraduationCap aria-hidden="true" className="size-4 shrink-0 text-clinical-warning" />
                    {isArabic ? 'دليل الحالات' : 'Case guide'}
                  </button>
                </div>
              </>
            )}
          </div>
        }
      >
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {metrics.map(({ label, value, icon: Icon, tone }) => (
            <div key={label} className="rounded-[var(--clinical-radius-box,10px)] border border-clinical-border bg-clinical-surface-subtle px-3 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-clinical-muted">{label}</span>
                <Icon aria-hidden="true" className={`size-4 ${tone}`} />
              </div>
              <div className="mt-1 text-xl font-bold tracking-tight font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums text-clinical-text" dir="ltr">{value}</div>
            </div>
          ))}
        </div>
      </ClinicalPanel>
    </div>
  );
}
