import * as React from 'react';
import { Globe, Menu, Moon, Stethoscope, Sun } from 'lucide-react';
import type { Language } from '../../types/clinical';

interface Props {
  appName: string;
  contextLabel: string;
  activeLabel: string;
  lang: Language;
  darkMode: boolean;
  onToggleLanguage: () => void;
  onToggleTheme: () => void;
  onOpenMenu: () => void;
  children?: React.ReactNode;
}

export function GlobalHeader({
  appName,
  contextLabel,
  activeLabel,
  lang,
  darkMode,
  onToggleLanguage,
  onToggleTheme,
  onOpenMenu,
  children,
}: Props) {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--clinical-navy,#173b57)] bg-[var(--clinical-navy,#173b57)] shadow-clinical">
      <div className="mx-auto flex h-14 max-w-screen-2xl items-center justify-between gap-2 px-3 sm:h-16 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label={lang === 'ar' ? 'فتح قائمة التنقل' : 'Open navigation menu'}
            aria-haspopup="dialog"
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-clinical border border-white/25 text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--clinical-band-sub,#c8d6e2)] md:hidden"
          >
            <Menu aria-hidden="true" className="size-5" />
          </button>
          <div className="flex size-9 shrink-0 items-center justify-center rounded-clinical bg-[var(--clinical-blue,#2456a6)] text-white sm:size-10">
            <Stethoscope aria-hidden="true" className="size-5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-[family-name:var(--clinical-font-display,serif)] truncate text-sm font-bold tracking-tight text-white sm:text-base">
              {appName}
            </h1>
            <p className="truncate text-[11px] text-[var(--clinical-band-sub,#c8d6e2)]">
              <span className="md:hidden" aria-live="polite">{activeLabel}</span>
              <span className="hidden md:inline">{contextLabel}</span>
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          <div className="hidden items-center gap-1.5 md:flex">{children}</div>
          <button
            type="button"
            onClick={onToggleLanguage}
            aria-label={lang === 'ar' ? 'Switch to English' : 'التبديل إلى العربية'}
            className="inline-flex min-h-10 min-w-10 items-center justify-center gap-1 rounded-clinical border border-white/25 px-2 text-xs font-semibold text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--clinical-band-sub,#c8d6e2)]"
          >
            <Globe aria-hidden="true" className="size-4 text-[var(--clinical-band-sub,#c8d6e2)]" />
            <span>{lang === 'ar' ? 'EN' : 'AR'}</span>
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={darkMode ? (lang === 'ar' ? 'الوضع الفاتح' : 'Light mode') : (lang === 'ar' ? 'الوضع الداكن' : 'Dark mode')}
            aria-pressed={darkMode}
            className="inline-flex size-10 items-center justify-center rounded-clinical border border-white/25 text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--clinical-band-sub,#c8d6e2)]"
          >
            {darkMode ? <Sun aria-hidden="true" className="size-4 text-[var(--clinical-amber,#d9a441)]" /> : <Moon aria-hidden="true" className="size-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
