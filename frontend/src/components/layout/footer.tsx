import { Clock, Library, Mail, MapPin, Phone } from 'lucide-react';
import { useLanguage } from '@/context/languageContext';
import type { AppRoute } from './appShell';

interface FooterProps {
  onNavigate: (route: AppRoute) => void;
}

export default function Footer({ onNavigate }: FooterProps) {
  const { t } = useLanguage();

  return (
    <footer className="bg-[var(--canvas-parchment)] border-t border-[var(--hairline-subtle)] text-[var(--ink-secondary)] pb-[calc(84px+env(safe-area-inset-bottom))] md:pb-0">
      <div className="max-w-[1440px] mx-auto px-[18px] sm:px-[24px] py-[48px]">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-[30px]">
          <div className="md:col-span-4 space-y-[12px]">
            <button
              type="button"
              onClick={() => onNavigate({ name: 'catalog' })}
              className="inline-flex items-center gap-2.5 cursor-pointer text-left min-h-[44px]"
            >
              <span className="w-8 h-8 rounded-[9px] bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#1D1D1F] flex items-center justify-center shrink-0">
                <Library className="w-4 h-4" aria-hidden="true" />
              </span>
              <span className="font-display text-[17px] font-semibold text-[var(--ink)] tracking-tight">
                PustakaFlow
              </span>
            </button>
            <p className="text-[14px] text-[var(--ink-muted)] leading-relaxed max-w-sm">
              {t('footerDesc')}
            </p>
          </div>

          <div className="md:col-span-3 space-y-[8px]">
            <h3 className="font-display text-[12px] font-semibold uppercase tracking-wider text-[var(--ink)]">
              {t('footerNav')}
            </h3>
            <ul className="text-[14px]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'catalog' })}
                  className="min-h-[44px] inline-flex items-center text-[var(--ink-secondary)] hover:text-[var(--accent-link)] cursor-pointer transition-colors"
                >
                  {t('navCatalog')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'about' })}
                  className="min-h-[44px] inline-flex items-center text-[var(--ink-secondary)] hover:text-[var(--accent-link)] cursor-pointer transition-colors"
                >
                  {t('footerAboutRules')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'contact' })}
                  className="min-h-[44px] inline-flex items-center text-[var(--ink-secondary)] hover:text-[var(--accent-link)] cursor-pointer transition-colors"
                >
                  {t('footerContactLocation')}
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-5 space-y-[12px]">
            <h3 className="font-display text-[12px] font-semibold uppercase tracking-wider text-[var(--ink)]">
              {t('footerHoursTitle')}
            </h3>
            <ul className="space-y-2.5 text-[14px] text-[var(--ink-muted)]">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[var(--accent-link)] shrink-0 mt-1" aria-hidden="true" />
                <span>Jl. Ganesha No. 24, Lebak Siliwangi, Bandung 40132</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-[var(--accent-link)] shrink-0 mt-1" aria-hidden="true" />
                <span>{t('footerHoursText')}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[var(--accent-link)] shrink-0" aria-hidden="true" />
                <span className="font-mono text-[13px]">(022) 250-4189</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[var(--accent-link)] shrink-0" aria-hidden="true" />
                <span>layanan@pustakaflow.id</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-[28px] pt-[18px] border-t border-[var(--hairline-subtle)] flex flex-col sm:flex-row items-center justify-between gap-2 text-[12px] text-[var(--ink-muted)]">
          <p>PustakaFlow Digital Library.</p>
          <p>{t('footerRight')}</p>
        </div>
      </div>
    </footer>
  );
}
