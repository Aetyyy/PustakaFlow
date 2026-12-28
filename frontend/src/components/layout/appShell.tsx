import type { ReactNode } from 'react';
import {
  BookMarked,
  ClipboardCheck,
  Globe,
  Home,
  Info,
  Library,
  LogIn,
  Moon,
  Phone,
  Shield,
  Sun,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '@/context/authContext';
import { useTheme } from '@/context/themeContext';
import { useLanguage } from '@/context/languageContext';
import { cn } from '@/lib/utils';
import Button from '@/components/ui/button';
import ProfileMenu from './profileMenu';
import Footer from './footer';

export type AppRoute =
  | { name: 'home' }
  | { name: 'catalog' }
  | { name: 'book-detail'; bookId: string }
  | { name: 'dashboard' }
  | { name: 'profile' }
  | { name: 'admin' }
  | { name: 'admin-loans' }
  | { name: 'admin-books' }
  | { name: 'admin-books-new' }
  | { name: 'admin-users' }
  | { name: 'admin-logs' }
  | { name: 'login' }
  | { name: 'register' }
  | { name: 'about' }
  | { name: 'contact' }
  | { name: 'not-found' };

interface AppShellProps {
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
  children: ReactNode;
}

export default function AppShell({ route, onNavigate, children }: AppShellProps) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { language, toggleLanguage, t } = useLanguage();

  const isMember = user?.role === 'MEMBER';
  const isAdmin = user?.role === 'ADMIN';
  const isAdminRoute =
    route.name === 'admin' ||
    route.name === 'admin-loans' ||
    route.name === 'admin-books' ||
    route.name === 'admin-books-new' ||
    route.name === 'admin-users' ||
    route.name === 'admin-logs';

  return (
    <div className="relative z-10 min-h-screen bg-transparent text-[var(--ink)] flex flex-col">
      {/* Apple Frosted Sticky Top Navigation */}
      <header className="sticky top-0 z-30 frosted-bar border-b border-[var(--hairline-soft)]">
        <div className="max-w-[1440px] mx-auto px-[14px] sm:px-[24px] h-[60px] sm:h-[64px] flex items-center justify-between gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => onNavigate({ name: 'home' })}
            className="inline-flex items-center gap-2 min-h-[44px] cursor-pointer text-left shrink-0 active:scale-[0.97] transition-transform"
          >
            <span className="w-8 h-8 rounded-[9px] bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#1D1D1F] flex items-center justify-center shrink-0">
              <Library className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="font-display text-[16px] sm:text-[17px] font-semibold text-[var(--ink)] tracking-tight">
              PustakaFlow
            </span>
          </button>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1">
            <button
              type="button"
              onClick={() => onNavigate({ name: 'home' })}
              className={cn(
                'min-h-[44px] px-[16px] rounded-full text-[14px] font-medium cursor-pointer transition-colors duration-150',
                route.name === 'home'
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-link)]'
                  : 'text-[var(--ink-secondary)] hover:bg-[var(--canvas-parchment)] hover:text-[var(--ink)]'
              )}
            >
              {language === 'en' ? 'Home' : 'Beranda'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ name: 'catalog' })}
              className={cn(
                'min-h-[44px] px-[16px] rounded-full text-[14px] font-medium cursor-pointer transition-colors duration-150',
                route.name === 'catalog' || route.name === 'book-detail'
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-link)]'
                  : 'text-[var(--ink-secondary)] hover:bg-[var(--canvas-parchment)] hover:text-[var(--ink)]'
              )}
            >
              {t('navCatalog')}
            </button>
            {!user && (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'about' })}
                  className={cn(
                    'min-h-[44px] px-[16px] rounded-full text-[14px] font-medium cursor-pointer transition-colors duration-150',
                    route.name === 'about'
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-link)]'
                      : 'text-[var(--ink-secondary)] hover:bg-[var(--canvas-parchment)] hover:text-[var(--ink)]'
                  )}
                >
                  {t('navAbout')}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'contact' })}
                  className={cn(
                    'min-h-[44px] px-[16px] rounded-full text-[14px] font-medium cursor-pointer transition-colors duration-150',
                    route.name === 'contact'
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-link)]'
                      : 'text-[var(--ink-secondary)] hover:bg-[var(--canvas-parchment)] hover:text-[var(--ink)]'
                  )}
                >
                  {t('navContact')}
                </button>
              </>
            )}
            {isMember && (
              <button
                type="button"
                onClick={() => onNavigate({ name: 'dashboard' })}
                className={cn(
                  'min-h-[44px] px-[16px] rounded-full text-[14px] font-medium cursor-pointer transition-colors duration-150',
                  route.name === 'dashboard'
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-link)]'
                    : 'text-[var(--ink-secondary)] hover:bg-[var(--canvas-parchment)] hover:text-[var(--ink)]'
                )}
              >
                {t('navDashboard')}
              </button>
            )}
          </nav>

          {/* Right Cluster: Profile Avatar Dropdown (Logged In) or Quick Toggles + Sign In (Guest) */}
          <div className="flex items-center gap-2 shrink-0">
            {user ? (
              <ProfileMenu
                user={user}
                onNavigate={onNavigate}
                onLogout={() => {
                  void logout();
                  onNavigate({ name: 'catalog' });
                }}
              />
            ) : (
              <>
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={theme === 'dark' ? t('themeLight') : t('themeDark')}
                  className="min-w-[44px] min-h-[44px] rounded-full inline-flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--canvas-parchment)] hover:text-[var(--ink)] cursor-pointer transition-colors active:scale-[0.95]"
                >
                  {theme === 'dark' ? (
                    <Sun className="w-[18px] h-[18px]" aria-hidden="true" />
                  ) : (
                    <Moon className="w-[18px] h-[18px]" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={toggleLanguage}
                  aria-label={t('menuLanguage')}
                  className="min-h-[44px] px-3 rounded-full inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--ink-secondary)] hover:bg-[var(--canvas-parchment)] hover:text-[var(--ink)] cursor-pointer transition-colors active:scale-[0.95]"
                >
                  <Globe className="w-4 h-4" aria-hidden="true" />
                  <span>{language.toUpperCase()}</span>
                </button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => onNavigate({ name: 'login' })}
                >
                  <LogIn className="w-4 h-4" aria-hidden="true" />
                  {t('navSignIn')}
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-[14px] sm:px-[24px] py-[20px] sm:py-[28px] pb-[calc(92px+env(safe-area-inset-bottom))] md:pb-[56px]">
        {children}
      </main>

      <Footer onNavigate={onNavigate} />

      {/* Role-aware Mobile Bottom Bar (no Admin tab; access admin via ProfileMenu) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 frosted-bar border-t border-[var(--hairline-soft)] px-[8px] pt-[6px] pb-[max(8px,env(safe-area-inset-bottom))]"
      >
        <div
          className={cn(
            'grid gap-1 max-w-md mx-auto',
            isAdmin ? 'grid-cols-3' : 'grid-cols-4'
          )}
        >
          <button
            type="button"
            onClick={() => onNavigate({ name: 'home' })}
            className={cn(
              'min-h-[48px] rounded-[12px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer transition-colors',
              route.name === 'home'
                ? 'text-[var(--accent-link)] bg-[var(--accent-soft)]'
                : 'text-[var(--ink-muted)]'
            )}
          >
            <Home className="w-5 h-5" aria-hidden="true" />
            <span>{language === 'en' ? 'Home' : 'Beranda'}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate({ name: 'catalog' })}
            className={cn(
              'min-h-[48px] rounded-[12px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer transition-colors',
              route.name === 'catalog' || route.name === 'book-detail'
                ? 'text-[var(--accent-link)] bg-[var(--accent-soft)]'
                : 'text-[var(--ink-muted)]'
            )}
          >
            <Library className="w-5 h-5" aria-hidden="true" />
            <span>{t('navCatalogShort')}</span>
          </button>

          {!user ? (
            <>
              <button
                type="button"
                onClick={() => onNavigate({ name: 'about' })}
                className={cn(
                  'min-h-[48px] rounded-[12px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer transition-colors',
                  route.name === 'about'
                    ? 'text-[var(--accent-link)] bg-[var(--accent-soft)]'
                    : 'text-[var(--ink-muted)]'
                )}
              >
                <Info className="w-5 h-5" aria-hidden="true" />
                <span>{t('navAbout')}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ name: 'contact' })}
                className={cn(
                  'min-h-[48px] rounded-[12px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer transition-colors',
                  route.name === 'contact'
                    ? 'text-[var(--accent-link)] bg-[var(--accent-soft)]'
                    : 'text-[var(--ink-muted)]'
                )}
              >
                <Phone className="w-5 h-5" aria-hidden="true" />
                <span>{t('navContact')}</span>
              </button>
            </>
          ) : (
            <>
              {!isAdmin && (
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'dashboard' })}
                  className={cn(
                    'min-h-[48px] rounded-[12px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer transition-colors',
                    route.name === 'dashboard'
                      ? 'text-[var(--accent-link)] bg-[var(--accent-soft)]'
                      : 'text-[var(--ink-muted)]'
                  )}
                >
                  <BookMarked className="w-5 h-5" aria-hidden="true" />
                  <span>{t('navLoansShort')}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onNavigate({ name: 'profile' })}
                className={cn(
                  'min-h-[48px] rounded-[12px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer transition-colors',
                  route.name === 'profile'
                    ? 'text-[var(--accent-link)] bg-[var(--accent-soft)]'
                    : 'text-[var(--ink-muted)]'
                )}
              >
                <UserIcon className="w-5 h-5" aria-hidden="true" />
                <span>{language === 'en' ? 'Profile' : 'Profil'}</span>
              </button>
            </>
          )}
        </div>
      </nav>
    </div>
  );
}
