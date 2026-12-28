import type { ReactNode } from 'react';
import { ArrowLeft, Globe, Library, Moon, Sun } from 'lucide-react';
import { useTheme } from '@/context/themeContext';
import { useLanguage } from '@/context/languageContext';
import type { AppRoute } from '@/components/layout/appShell';

interface AuthLayoutProps {
  onNavigate: (route: AppRoute) => void;
  children: ReactNode;
}

export default function AuthLayout({ onNavigate, children }: AuthLayoutProps) {
  const { theme, toggleTheme } = useTheme();
  const { language, toggleLanguage, t } = useLanguage();

  return (
    <div className="relative z-10 min-h-screen w-full bg-transparent text-[var(--ink)] flex flex-col justify-between">
      <header className="w-full border-b border-[var(--hairline-subtle)] frosted-bar sticky top-0 z-20">
        <div className="max-w-[1440px] mx-auto px-[18px] sm:px-[24px] h-[64px] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onNavigate({ name: 'catalog' })}
            className="inline-flex items-center gap-2.5 min-h-[44px] cursor-pointer text-left"
          >
            <span className="w-8 h-8 rounded-[9px] bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#1D1D1F] flex items-center justify-center shrink-0">
              <Library className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="font-display text-[17px] font-semibold text-[var(--ink)] tracking-tight">
              PustakaFlow
            </span>
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? t('themeLight') : t('themeDark')}
              className="min-w-[44px] min-h-[44px] rounded-full inline-flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--canvas)] hover:text-[var(--ink)] cursor-pointer transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
            </button>
            <button
              type="button"
              onClick={toggleLanguage}
              aria-label={t('menuLanguage')}
              className="min-h-[44px] px-3 rounded-full inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--ink-secondary)] hover:bg-[var(--canvas)] hover:text-[var(--ink)] cursor-pointer transition-colors"
            >
              <Globe className="w-4 h-4" aria-hidden="true" />
              <span>{language.toUpperCase()}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ name: 'catalog' })}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-full text-[13px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--canvas)] hover:text-[var(--ink)] cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">{t('backToCatalog')}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-[18px] py-[36px]">
        <div className="w-full max-w-[430px]">{children}</div>
      </main>

      <footer className="border-t border-[var(--hairline-subtle)] py-[16px] px-[18px] text-center text-[12px] text-[var(--ink-muted)]">
        PustakaFlow | {t('footerRight')}
      </footer>
    </div>
  );
}
