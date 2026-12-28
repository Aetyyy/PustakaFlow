import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookMarked,
  ChevronDown,
  Globe,
  Library,
  LogOut,
  Moon,
  Shield,
  Sun,
  UserRound,
} from 'lucide-react';
import type { User } from '@/types/library';
import { useTheme } from '@/context/themeContext';
import { useLanguage } from '@/context/languageContext';
import { cn } from '@/lib/utils';
import type { AppRoute } from './appShell';

interface ProfileMenuProps {
  user: User;
  onNavigate: (route: AppRoute) => void;
  onLogout: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function ProfileMenu({ user, onNavigate, onLogout }: ProfileMenuProps) {
  const { theme, setTheme } = useTheme();
  const { language, setLanguage, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const isAdmin = user.role === 'ADMIN';
  const initials = getInitials(user.name);

  const navigateAndClose = (route: AppRoute) => {
    setOpen(false);
    onNavigate(route);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`${user.name} menu`}
        className={cn(
          'inline-flex items-center gap-2 min-h-[44px] pl-1.5 pr-3 rounded-full cursor-pointer transition-all duration-150',
          'bg-[var(--surface-pearl)] border border-[var(--hairline-subtle)] hover:border-[var(--hairline)] active:scale-[0.97]',
          open && 'border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/15'
        )}
      >
        <span className="w-8 h-8 rounded-full bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#1D1D1F] text-[12px] font-semibold flex items-center justify-center shrink-0">
          {initials}
        </span>
        <span className="hidden sm:inline-block text-[13px] font-medium text-[var(--ink)] max-w-[120px] truncate">
          {user.name.split(' ')[0]}
        </span>
        <ChevronDown
          className={cn(
            'w-3.5 h-3.5 text-[var(--ink-muted)] transition-transform duration-150',
            open && 'rotate-180'
          )}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            key="profile-menu-popover"
            role="menu"
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-0 mt-2 w-[290px] origin-top-right rounded-[18px] bg-[var(--surface-elevated)] border border-[var(--hairline-subtle)] shadow-[var(--shadow-dropdown)] overflow-hidden z-50"
          >
          {/* User Identity Header */}
          <div className="p-4 border-b border-[var(--hairline-subtle)] bg-[var(--canvas-parchment)]/60 flex items-center gap-3">
            <span className="w-11 h-11 rounded-full bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#1D1D1F] text-[14px] font-semibold flex items-center justify-center shrink-0">
              {initials}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-semibold text-[var(--ink)] truncate">{user.name}</p>
              <p className="text-[12px] text-[var(--ink-muted)] truncate">{user.email}</p>
              <div className="mt-1 flex items-center gap-2">
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-[var(--accent-soft)] text-[var(--accent-link)]">
                  {isAdmin ? t('menuAdminSubtitle') : t('menuProfileSubtitle')}
                </span>
                <span className="font-mono text-[10px] text-[var(--ink-muted)]">
                  {user.memberCode}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Navigation */}
          <div className="p-2 border-b border-[var(--hairline-subtle)]">
            <button
              type="button"
              role="menuitem"
              onClick={() => navigateAndClose({ name: 'catalog' })}
              className="w-full min-h-[44px] px-3 rounded-[12px] text-[14px] font-medium text-[var(--ink)] hover:bg-[var(--canvas-parchment)] flex items-center gap-2.5 cursor-pointer transition-colors"
            >
              <Library className="w-4 h-4 text-[var(--accent-link)]" aria-hidden="true" />
              <span>{t('navCatalog')}</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => navigateAndClose({ name: 'profile' })}
              className="w-full min-h-[44px] px-3 rounded-[12px] text-[14px] font-medium text-[var(--ink)] hover:bg-[var(--canvas-parchment)] flex items-center gap-2.5 cursor-pointer transition-colors"
            >
              <UserRound className="w-4 h-4 text-[var(--accent-link)]" aria-hidden="true" />
              <span>{language === 'en' ? 'My Profile' : 'Profil Saya'}</span>
            </button>

            {isAdmin ? (
              <button
                type="button"
                role="menuitem"
                onClick={() => navigateAndClose({ name: 'admin' })}
                className="w-full min-h-[44px] px-3 rounded-[12px] text-[14px] font-medium text-[var(--ink)] hover:bg-[var(--canvas-parchment)] flex items-center gap-2.5 cursor-pointer transition-colors"
              >
                <Shield className="w-4 h-4 text-[var(--accent-link)]" aria-hidden="true" />
                <span>{t('navAdmin')}</span>
              </button>
            ) : (
              <button
                type="button"
                role="menuitem"
                onClick={() => navigateAndClose({ name: 'dashboard' })}
                className="w-full min-h-[44px] px-3 rounded-[12px] text-[14px] font-medium text-[var(--ink)] hover:bg-[var(--canvas-parchment)] flex items-center gap-2.5 cursor-pointer transition-colors"
              >
                <BookMarked className="w-4 h-4 text-[var(--accent-link)]" aria-hidden="true" />
                <span>{t('navDashboard')}</span>
              </button>
            )}
          </div>

          {/* Theme & Language Preferences */}
          <div className="p-3 space-y-3 border-b border-[var(--hairline-subtle)]">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-[13px] text-[var(--ink-secondary)]">
                {theme === 'dark' ? (
                  <Moon className="w-4 h-4 text-[var(--accent-link)]" aria-hidden="true" />
                ) : (
                  <Sun className="w-4 h-4 text-[var(--accent-link)]" aria-hidden="true" />
                )}
                {t('menuTheme')}
              </span>
              <div className="inline-flex p-0.5 rounded-full bg-[var(--canvas-parchment)] border border-[var(--hairline-subtle)]">
                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  className={cn(
                    'px-2.5 py-1 rounded-full text-[12px] font-medium cursor-pointer transition-colors',
                    theme === 'light'
                      ? 'bg-[var(--surface-elevated)] text-[var(--ink)] shadow-[var(--shadow-subtle)]'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                  )}
                >
                  {t('themeLight')}
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className={cn(
                    'px-2.5 py-1 rounded-full text-[12px] font-medium cursor-pointer transition-colors',
                    theme === 'dark'
                      ? 'bg-[var(--surface-elevated)] text-[var(--ink)] shadow-[var(--shadow-subtle)]'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                  )}
                >
                  {t('themeDark')}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-[13px] text-[var(--ink-secondary)]">
                <Globe className="w-4 h-4 text-[var(--accent-link)]" aria-hidden="true" />
                {t('menuLanguage')}
              </span>
              <div className="inline-flex p-0.5 rounded-full bg-[var(--canvas-parchment)] border border-[var(--hairline-subtle)]">
                <button
                  type="button"
                  onClick={() => setLanguage('id')}
                  className={cn(
                    'px-2.5 py-1 rounded-full text-[12px] font-medium cursor-pointer transition-colors',
                    language === 'id'
                      ? 'bg-[var(--surface-elevated)] text-[var(--ink)] shadow-[var(--shadow-subtle)]'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                  )}
                >
                  ID
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
                  className={cn(
                    'px-2.5 py-1 rounded-full text-[12px] font-medium cursor-pointer transition-colors',
                    language === 'en'
                      ? 'bg-[var(--surface-elevated)] text-[var(--ink)] shadow-[var(--shadow-subtle)]'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                  )}
                >
                  EN
                </button>
              </div>
            </div>
          </div>

          {/* Sign Out */}
          <div className="p-2">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onLogout();
              }}
              className="w-full min-h-[44px] px-3 rounded-[12px] text-[14px] font-medium text-[var(--status-danger-text)] hover:bg-[var(--status-danger-bg)] flex items-center gap-2.5 cursor-pointer transition-colors"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>{t('navSignOut')}</span>
            </button>
          </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
