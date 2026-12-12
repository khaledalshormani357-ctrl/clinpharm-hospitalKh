import {
  Calculator,
  Ellipsis,
  Home,
  Network,
  ShieldAlert,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { AppTab } from '../../lib/navigation';
import type { Language } from '../../types/clinical';

interface Props {
  activeTab: AppTab;
  lang: Language;
  labels: { home: string; patients: string; encyclopedia: string; calculators: string; alerts: string; more: string };
  onNavigate: (tab: AppTab) => void;
  onOpenDrawer: () => void;
}

export function MobileBottomNavigation({ activeTab, lang, labels, onNavigate, onOpenDrawer }: Props) {
  const safetyActive = activeTab === 'alerts' || activeTab === 'interventions';
  const moreActive = ['reconciliation', 'training', 'users_admin', 'guidelines', 'monographs', 'handover'].includes(activeTab);
  // Zation-style bottom nav: 5 primary destinations + More. Home first,
  // then Rounds, Topics, Calculators, Safety — the rest live in the drawer.
  const items: Array<{ tab: AppTab; label: string; icon: LucideIcon; active: boolean; onClick: () => void }> = [
    { tab: 'home', label: labels.home, icon: Home, active: activeTab === 'home', onClick: () => onNavigate('home') },
    { tab: 'patients', label: labels.patients, icon: Users, active: activeTab === 'patients', onClick: () => onNavigate('patients') },
    { tab: 'encyclopedia', label: labels.encyclopedia, icon: Network, active: activeTab === 'encyclopedia', onClick: () => onNavigate('encyclopedia') },
    { tab: 'calculators', label: labels.calculators, icon: Calculator, active: activeTab === 'calculators', onClick: () => onNavigate('calculators') },
    { tab: safetyActive ? activeTab : 'alerts', label: labels.alerts, icon: ShieldAlert, active: safetyActive, onClick: () => onNavigate(activeTab === 'alerts' ? 'interventions' : 'alerts') },
  ];

  return (
    <nav
      aria-label={lang === 'ar' ? 'التنقل السفلي' : 'Mobile bottom navigation'}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--clinical-border,#e3e0d8)] bg-[var(--clinical-surface,#ffffff)] pb-safe shadow-[0_-4px_20px_rgba(0,0,0,0.06)] md:hidden"
    >
      <div className="mx-auto grid h-16 max-w-md grid-cols-6 px-1">
        {items.map(({ tab, label, icon: Icon, active, onClick }) => (
          <button
            key={tab}
            type="button"
            onClick={onClick}
            aria-current={active ? 'page' : undefined}
            className={`flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-[14px] px-1 text-[10px] leading-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-clinical-focus ${active ? 'bg-[var(--clinical-blue,#2456a6)] font-bold text-white' : 'font-medium text-[var(--clinical-muted,#657786)]'}`}
          >
            <span className="flex size-8 items-center justify-center rounded-full">
              <Icon aria-hidden="true" className="size-4" />
            </span>
            <span className="max-w-full truncate">{label}</span>
          </button>
        ))}
        <button
          type="button"
          onClick={onOpenDrawer}
          aria-haspopup="dialog"
          aria-current={moreActive ? 'page' : undefined}
          aria-label={labels.more}
          className={`flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-[14px] px-1 text-[10px] leading-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-clinical-focus ${moreActive ? 'bg-[var(--clinical-blue,#2456a6)] font-bold text-white' : 'font-medium text-[var(--clinical-muted,#657786)]'}`}
        >
          <span className="flex size-8 items-center justify-center rounded-full">
            <Ellipsis aria-hidden="true" className="size-5" />
          </span>
          <span className="max-w-full truncate">{labels.more}</span>
        </button>
      </div>
    </nav>
  );
}
