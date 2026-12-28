import { useEffect, useState } from 'react';
import {
  Activity,
  BookOpen,
  ChevronUp,
  ClipboardList,
  Globe,
  Home,
  Info,
  LayoutDashboard,
  Library,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Sun,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/authContext';
import { useTheme } from '@/context/themeContext';
import { useLanguage } from '@/context/languageContext';
import { cn } from '@/lib/utils';
import Button from '@/components/ui/button';
import type { AppRoute } from './appShell';

export type AdminSection = 'overview' | 'approvals' | 'books' | 'books-new' | 'users' | 'logs';

interface AdminSidebarProps {
  activeSection: AdminSection;
  pendingCount: number;
  overdueCount: number;
  booksCount: number;
  logsCount: number;
  onNavigate: (route: AppRoute) => void;
  onAddBook: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function AdminSidebar({
  activeSection,
  pendingCount,
  overdueCount,
  booksCount,
  logsCount,
  onNavigate,
  onAddBook,
  collapsed,
  onToggleCollapse,
}: AdminSidebarProps) {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { language, setLanguage, t } = useLanguage();
  const isEn = language === 'en';
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileProfileOpen, setMobileProfileOpen] = useState(false);

  const isBooksActive = activeSection === 'books' || activeSection === 'books-new';

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const handleNav = (route: AppRoute) => {
    onNavigate(route);
    setMobileOpen(false);
  };

  const renderSidebarBody = (isCollapsed: boolean) => (
    <div className="flex flex-col h-full bg-[var(--surface-elevated)] border-r border-[var(--hairline-subtle)] text-[var(--ink)]">
      {/* Brand Header + Minimize Toggle (clicking PustakaFlow goes to Beranda) */}
      <div
        className={cn(
          'h-[68px] flex items-center shrink-0 border-b border-[var(--hairline-subtle)]',
          isCollapsed ? 'justify-center px-2' : 'justify-between px-4'
        )}
      >
        <button
          type="button"
          onClick={() => handleNav({ name: 'home' })}
          title={isEn ? 'Home' : 'Beranda'}
          className="inline-flex items-center gap-2.5 min-h-[44px] cursor-pointer text-left active:scale-[0.97] transition-transform"
        >
          <span className="w-8 h-8 rounded-[9px] bg-[var(--accent-primary)] text-white flex items-center justify-center shrink-0">
            <Library className="w-4 h-4" aria-hidden="true" />
          </span>
          {!isCollapsed && (
            <span className="font-display text-[17px] font-semibold tracking-tight text-[var(--ink)]">
              PustakaFlow
            </span>
          )}
        </button>

        {!isCollapsed && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={isEn ? 'Minimize sidebar' : 'Ciutkan sidebar'}
            title={isEn ? 'Minimize sidebar' : 'Ciutkan sidebar'}
            className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-full text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--canvas-parchment)] cursor-pointer transition-colors"
          >
            <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {isCollapsed && (
        <div className="hidden lg:flex justify-center pt-3">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={isEn ? 'Expand sidebar' : 'Lebarkan sidebar'}
            title={isEn ? 'Expand sidebar' : 'Lebarkan sidebar'}
            className="inline-flex items-center justify-center w-10 h-10 rounded-full text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--canvas-parchment)] cursor-pointer transition-colors"
          >
            <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Main Vertical Navigation */}
      <nav
        aria-label={isEn ? 'Admin navigation' : 'Navigasi Admin'}
        className="flex-1 px-3 py-3 space-y-1 overflow-y-auto"
      >
        <button
          type="button"
          onClick={() => handleNav({ name: 'admin' })}
          title={isCollapsed ? (isEn ? 'Overview' : 'Ringkasan') : undefined}
          className={cn(
            'w-full min-h-[44px] rounded-[10px] text-[14px] font-medium cursor-pointer transition-colors flex items-center',
            isCollapsed ? 'justify-center px-0' : 'justify-between px-3',
            activeSection === 'overview'
              ? 'bg-[var(--accent-soft)] text-[var(--accent-link)]'
              : 'text-[var(--ink-secondary)] hover:bg-[var(--canvas-parchment)] hover:text-[var(--ink)]'
          )}
        >
          <span className="inline-flex items-center gap-2.5">
            <LayoutDashboard className="w-4 h-4 shrink-0" aria-hidden="true" />
            {!isCollapsed && <span>{isEn ? 'Overview' : 'Ringkasan'}</span>}
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleNav({ name: 'admin-loans' })}
          title={isCollapsed ? (isEn ? 'Approvals' : 'Persetujuan') : undefined}
          className={cn(
            'relative w-full min-h-[44px] rounded-[10px] text-[14px] font-medium cursor-pointer transition-colors flex items-center',
            isCollapsed ? 'justify-center px-0' : 'justify-between px-3',
            activeSection === 'approvals'
              ? 'bg-[var(--accent-soft)] text-[var(--accent-link)]'
              : 'text-[var(--ink-secondary)] hover:bg-[var(--canvas-parchment)] hover:text-[var(--ink)]'
          )}
        >
          <span className="inline-flex items-center gap-2.5">
            <ClipboardList className="w-4 h-4 shrink-0" aria-hidden="true" />
            {!isCollapsed && <span>{isEn ? 'Approvals' : 'Persetujuan'}</span>}
          </span>
          {pendingCount > 0 &&
            (isCollapsed ? (
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[var(--accent-primary)]" />
            ) : (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-[var(--accent-primary)] text-white">
                {pendingCount}
              </span>
            ))}
        </button>

        <button
          type="button"
          onClick={() => handleNav({ name: 'admin-books' })}
          title={isCollapsed ? (isEn ? 'Book Catalog' : 'Katalog Buku') : undefined}
          className={cn(
            'w-full min-h-[44px] rounded-[10px] text-[14px] font-medium cursor-pointer transition-colors flex items-center',
            isCollapsed ? 'justify-center px-0' : 'justify-between px-3',
            isBooksActive
              ? 'bg-[var(--accent-soft)] text-[var(--accent-link)]'
              : 'text-[var(--ink-secondary)] hover:bg-[var(--canvas-parchment)] hover:text-[var(--ink)]'
          )}
        >
          <span className="inline-flex items-center gap-2.5">
            <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
            {!isCollapsed && <span>{isEn ? 'Book Catalog' : 'Katalog Buku'}</span>}
          </span>
          {!isCollapsed && (
            <span className="font-mono text-[11px] text-[var(--ink-muted)]">{booksCount}</span>
          )}
        </button>

        <button
          type="button"
          onClick={() => handleNav({ name: 'admin-users' })}
          title={isCollapsed ? (isEn ? 'Users' : 'Pengguna') : undefined}
          className={cn(
            'w-full min-h-[44px] rounded-[10px] text-[14px] font-medium cursor-pointer transition-colors flex items-center',
            isCollapsed ? 'justify-center px-0' : 'gap-2.5 px-3',
            activeSection === 'users'
              ? 'bg-[var(--accent-soft)] text-[var(--accent-link)]'
              : 'text-[var(--ink-secondary)] hover:bg-[var(--canvas-parchment)] hover:text-[var(--ink)]'
          )}
        >
          <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
          {!isCollapsed && <span>{isEn ? 'Users' : 'Pengguna'}</span>}
        </button>

        <button
          type="button"
          onClick={() => handleNav({ name: 'admin-logs' })}
          title={isCollapsed ? (isEn ? 'Activity Logs' : 'Log Aktivitas') : undefined}
          className={cn(
            'w-full min-h-[44px] rounded-[10px] text-[14px] font-medium cursor-pointer transition-colors flex items-center',
            isCollapsed ? 'justify-center px-0' : 'justify-between px-3',
            activeSection === 'logs'
              ? 'bg-[var(--accent-soft)] text-[var(--accent-link)]'
              : 'text-[var(--ink-secondary)] hover:bg-[var(--canvas-parchment)] hover:text-[var(--ink)]'
          )}
        >
          <span className="inline-flex items-center gap-2.5">
            <Activity className="w-4 h-4 shrink-0" aria-hidden="true" />
            {!isCollapsed && <span>{isEn ? 'Activity Logs' : 'Log Aktivitas'}</span>}
          </span>
          {!isCollapsed && (
            <span className="font-mono text-[11px] text-[var(--ink-muted)]">{logsCount}</span>
          )}
        </button>
      </nav>

      {/* Bottom Queue Summary Card + Primary Pill Action */}
      <div className={cn('p-3 space-y-3 shrink-0', isCollapsed && 'flex flex-col items-center')}>
        {!isCollapsed && (
          <div className="relative rounded-[14px] bg-[var(--canvas-parchment)] border border-[var(--hairline-subtle)] p-4 pt-6 text-center">
            <span className="absolute -top-4 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-[var(--surface-elevated)] border border-[var(--hairline-subtle)] shadow-[var(--shadow-subtle)] flex items-center justify-center text-[var(--accent-link)]">
              <Info className="w-4 h-4" aria-hidden="true" />
            </span>
            <p className="text-[13px] font-semibold text-[var(--ink)]">
              {overdueCount > 0
                ? isEn ? 'Attention needed' : 'Perlu tindak lanjut'
                : isEn ? 'Queue status' : 'Status antrean'}
            </p>
            <p className="mt-1 text-[12px] text-[var(--ink-muted)] leading-relaxed">
              {overdueCount > 0
                ? isEn
                  ? `${overdueCount} overdue loans require return confirmation.`
                  : `${overdueCount} pinjaman terlambat perlu konfirmasi pengembalian.`
                : pendingCount > 0
                  ? isEn
                    ? `${pendingCount} requests waiting in approvals.`
                    : `${pendingCount} pengajuan menunggu persetujuan Anda.`
                  : isEn
                    ? 'All loans and extensions are up to date.'
                    : 'Semua peminjaman dan perpanjangan sudah tertangani.'}
            </p>
            <button
              type="button"
              onClick={() => handleNav({ name: 'admin-loans' })}
              className="mt-2 text-[12px] font-semibold text-[var(--accent-link)] hover:underline cursor-pointer"
            >
              {isEn ? 'Open approvals' : 'Buka persetujuan'}
            </button>
          </div>
        )}

        {isCollapsed ? (
          <Button
            variant="primary"
            size="icon"
            disabled={user?.email?.toLowerCase() === 'admin@pustakaflow.id'}
            title={isEn ? 'New Book' : 'Tambah Buku'}
            aria-label={isEn ? 'New Book' : 'Tambah Buku'}
            onClick={() => {
              setMobileOpen(false);
              onAddBook();
            }}
          >
            <Plus className="w-5 h-5" aria-hidden="true" />
          </Button>
        ) : (
          <Button
            variant="primary"
            className="w-full"
            disabled={user?.email?.toLowerCase() === 'admin@pustakaflow.id'}
            onClick={() => {
              setMobileOpen(false);
              onAddBook();
            }}
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            {isEn ? 'New Book' : 'Tambah Buku'}
          </Button>
        )}

        {/* Mobile-only Collapsible User Controls inside Drawer */}
        {user && (
          <div className="lg:hidden pt-2 border-t border-[var(--hairline-subtle)] pb-[env(safe-area-inset-bottom)]">
            <div className="rounded-[14px] bg-[var(--canvas-parchment)] border border-[var(--hairline-subtle)] overflow-hidden">
              <button
                type="button"
                onClick={() => setMobileProfileOpen((prev) => !prev)}
                aria-expanded={mobileProfileOpen}
                className="w-full p-3 flex items-center gap-2.5 text-left cursor-pointer hover:bg-[var(--hairline-subtle)]/40 transition-colors"
              >
                <span className="w-9 h-9 rounded-full bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#1D1D1F] text-[12px] font-semibold flex items-center justify-center shrink-0">
                  {getInitials(user.name)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold text-[var(--ink)] truncate">{user.name}</p>
                  <p className="text-[11px] text-[var(--ink-muted)] truncate">
                    {user.role === 'ADMIN' ? t('menuAdminSubtitle') : t('menuProfileSubtitle')}
                  </p>
                </div>
                <ChevronUp
                  className={cn(
                    'w-4 h-4 text-[var(--ink-muted)] transition-transform duration-150 shrink-0',
                    !mobileProfileOpen && 'rotate-180'
                  )}
                  aria-hidden="true"
                />
              </button>

              {mobileProfileOpen && (
                <div className="p-3 pt-2 border-t border-[var(--hairline-subtle)] space-y-3 bg-[var(--surface-elevated)]">
                  <p className="text-[11px] text-[var(--ink-muted)] truncate px-1">{user.email}</p>

                  <div className="flex items-center justify-between gap-2 px-1">
                    <span className="inline-flex items-center gap-1.5 text-[12px] text-[var(--ink-secondary)]">
                      {theme === 'dark' ? (
                        <Moon className="w-3.5 h-3.5 text-[var(--accent-link)]" aria-hidden="true" />
                      ) : (
                        <Sun className="w-3.5 h-3.5 text-[var(--accent-link)]" aria-hidden="true" />
                      )}
                      {t('menuTheme')}
                    </span>
                    <div className="inline-flex p-0.5 rounded-full bg-[var(--canvas-parchment)] border border-[var(--hairline-subtle)]">
                      <button
                        type="button"
                        onClick={() => setTheme('light')}
                        className={cn(
                          'px-2.5 py-1 rounded-full text-[11px] font-medium cursor-pointer transition-colors',
                          theme === 'light'
                            ? 'bg-[var(--surface-elevated)] text-[var(--ink)] shadow-[var(--shadow-subtle)]'
                            : 'text-[var(--ink-muted)]'
                        )}
                      >
                        {t('themeLight')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setTheme('dark')}
                        className={cn(
                          'px-2.5 py-1 rounded-full text-[11px] font-medium cursor-pointer transition-colors',
                          theme === 'dark'
                            ? 'bg-[var(--surface-elevated)] text-[var(--ink)] shadow-[var(--shadow-subtle)]'
                            : 'text-[var(--ink-muted)]'
                        )}
                      >
                        {t('themeDark')}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 px-1">
                    <span className="inline-flex items-center gap-1.5 text-[12px] text-[var(--ink-secondary)]">
                      <Globe className="w-3.5 h-3.5 text-[var(--accent-link)]" aria-hidden="true" />
                      {t('menuLanguage')}
                    </span>
                    <div className="inline-flex p-0.5 rounded-full bg-[var(--canvas-parchment)] border border-[var(--hairline-subtle)]">
                      <button
                        type="button"
                        onClick={() => setLanguage('id')}
                        className={cn(
                          'px-2.5 py-1 rounded-full text-[11px] font-medium cursor-pointer transition-colors',
                          language === 'id'
                            ? 'bg-[var(--surface-elevated)] text-[var(--ink)] shadow-[var(--shadow-subtle)]'
                            : 'text-[var(--ink-muted)]'
                        )}
                      >
                        ID
                      </button>
                      <button
                        type="button"
                        onClick={() => setLanguage('en')}
                        className={cn(
                          'px-2.5 py-1 rounded-full text-[11px] font-medium cursor-pointer transition-colors',
                          language === 'en'
                            ? 'bg-[var(--surface-elevated)] text-[var(--ink)] shadow-[var(--shadow-subtle)]'
                            : 'text-[var(--ink-muted)]'
                        )}
                      >
                        EN
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-[var(--hairline-subtle)]">
                    <button
                      type="button"
                      onClick={() => {
                        setMobileProfileOpen(false);
                        handleNav({ name: 'profile' });
                      }}
                      className="min-h-[40px] px-2.5 rounded-[10px] bg-[var(--canvas-parchment)] border border-[var(--hairline-subtle)] text-[12px] font-medium text-[var(--ink)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <UserRound className="w-3.5 h-3.5 text-[var(--accent-link)]" aria-hidden="true" />
                      <span className="truncate">{isEn ? 'Profile' : 'Profil'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileProfileOpen(false);
                        setMobileOpen(false);
                        void logout();
                        onNavigate({ name: 'catalog' });
                      }}
                      className="min-h-[40px] px-2.5 rounded-[10px] bg-[var(--status-danger-bg)] border border-[var(--status-danger-border)] text-[12px] font-medium text-[var(--status-danger-text)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                      <span className="truncate">{t('navSignOut')}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Admin Top Bar (PustakaFlow goes to Beranda) */}
      <div className="lg:hidden sticky top-0 z-30 h-[58px] frosted-bar border-b border-[var(--hairline-soft)] px-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open admin menu"
            className="min-w-[44px] min-h-[44px] rounded-full inline-flex items-center justify-center text-[var(--ink)] hover:bg-[var(--canvas-parchment)] cursor-pointer shrink-0 touch-manipulation"
          >
            <Menu className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => handleNav({ name: 'home' })}
            className="font-display text-[16px] font-semibold text-[var(--ink)] truncate cursor-pointer min-h-[44px] inline-flex items-center"
          >
            PustakaFlow
          </button>
        </div>
        <button
          type="button"
          onClick={() => handleNav({ name: 'catalog' })}
          className="min-h-[40px] px-3 rounded-full text-[13px] font-medium text-[var(--accent-link)] hover:bg-[var(--accent-soft)] cursor-pointer shrink-0"
        >
          {t('navCatalogShort')}
        </button>
      </div>

      {/* Same Mobile Bottom Bar as non-admin pages (no Admin tab) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 frosted-bar border-t border-[var(--hairline-soft)] px-[8px] pt-[6px] pb-[max(8px,env(safe-area-inset-bottom))]"
      >
        <div className="grid grid-cols-3 gap-1 max-w-md mx-auto">
          <button
            type="button"
            onClick={() => handleNav({ name: 'home' })}
            className="min-h-[48px] rounded-[12px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-[var(--ink-muted)] cursor-pointer transition-colors"
          >
            <Home className="w-5 h-5" aria-hidden="true" />
            <span>{isEn ? 'Home' : 'Beranda'}</span>
          </button>
          <button
            type="button"
            onClick={() => handleNav({ name: 'catalog' })}
            className="min-h-[48px] rounded-[12px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-[var(--ink-muted)] cursor-pointer transition-colors"
          >
            <Library className="w-5 h-5" aria-hidden="true" />
            <span>{t('navCatalogShort')}</span>
          </button>
          <button
            type="button"
            onClick={() => handleNav({ name: 'profile' })}
            className="min-h-[48px] rounded-[12px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-[var(--ink-muted)] cursor-pointer transition-colors"
          >
            <UserRound className="w-5 h-5" aria-hidden="true" />
            <span>{isEn ? 'Profile' : 'Profil'}</span>
          </button>
        </div>
      </nav>

      {/* Mobile Drawer (Always mounted for instant 0ms, 60fps GPU slide on iOS Safari) */}
      <div
        className={`lg:hidden fixed inset-0 z-50 flex transition-[visibility] duration-300 ${
          mobileOpen ? 'visible pointer-events-auto' : 'invisible pointer-events-none'
        }`}
        role="dialog"
        aria-modal="true"
        aria-hidden={!mobileOpen}
        aria-label="Admin navigation"
      >
        <div
          onClick={() => setMobileOpen(false)}
          className={`fixed inset-0 bg-black/55 transition-opacity duration-300 ${
            mobileOpen ? 'opacity-100' : 'opacity-0'
          }`}
        />
        <div
          className={`relative z-10 w-[280px] max-w-[86vw] h-full shadow-2xl transform-gpu will-change-transform transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            mobileOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close admin menu"
            className="absolute top-3.5 right-3 z-20 min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:bg-[var(--canvas-parchment)] cursor-pointer touch-manipulation"
          >
            <X className="w-5 h-5" />
          </button>
          {renderSidebarBody(false)}
        </div>
      </div>

      {/* Desktop Collapsible Sidebar */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 transition-[width] duration-200 sticky top-0 h-screen',
          collapsed ? 'w-[76px]' : 'w-[252px]'
        )}
      >
        {renderSidebarBody(collapsed)}
      </aside>
    </>
  );
}
