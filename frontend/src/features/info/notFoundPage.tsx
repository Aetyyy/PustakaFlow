import { ArrowLeft, Compass, Home, ShieldAlert } from 'lucide-react';
import { useLanguage } from '@/context/languageContext';
import type { AppRoute } from '@/components/layout/appShell';
import Button from '@/components/ui/button';
import Card from '@/components/ui/card';

interface StatusPageProps {
  onNavigate: (route: AppRoute) => void;
}

export default function NotFoundPage({ onNavigate }: StatusPageProps) {
  const { language } = useLanguage();
  const isEn = language === 'en';

  return (
    <div className="min-h-[60vh] flex items-center justify-center py-10">
      <Card
        surface="white"
        className="max-w-lg w-full p-8 sm:p-10 text-center space-y-5 bg-[var(--surface-elevated)]/90 backdrop-blur-md"
      >
        <div className="mx-auto w-14 h-14 rounded-full bg-[var(--accent-soft)] text-[var(--accent-link)] flex items-center justify-center">
          <Compass className="w-7 h-7" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <p className="font-mono text-[13px] font-semibold tracking-widest text-[var(--accent-link)]">
            ERROR 404
          </p>
          <h1 className="font-display text-[28px] sm:text-[34px] font-semibold text-[var(--ink)] leading-tight">
            {isEn ? 'Page not found' : 'Halaman tidak ditemukan'}
          </h1>
          <p className="text-[14px] sm:text-[15px] text-[var(--ink-muted)] leading-relaxed">
            {isEn
              ? 'The page you are looking for may have been moved, deleted, or the URL might be incorrect.'
              : 'Halaman yang Anda cari mungkin telah dipindahkan, dihapus, atau alamat URL tidak sesuai.'}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row justify-center gap-2.5 pt-2">
          <Button onClick={() => onNavigate({ name: 'home' })}>
            <Home className="w-4 h-4" aria-hidden="true" />
            {isEn ? 'Back to Home' : 'Kembali ke Beranda'}
          </Button>
          <Button variant="outline" onClick={() => onNavigate({ name: 'catalog' })}>
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            {isEn ? 'Open Catalog' : 'Buka Katalog'}
          </Button>
        </div>
      </Card>
    </div>
  );
}

export function AccessDeniedPage({ onNavigate }: StatusPageProps) {
  const { language } = useLanguage();
  const isEn = language === 'en';

  return (
    <div className="min-h-screen bg-transparent flex items-center justify-center p-6">
      <Card
        surface="white"
        className="max-w-lg w-full p-8 sm:p-10 text-center space-y-5 bg-[var(--surface-elevated)]/90 backdrop-blur-md border-[var(--status-danger-border)]"
      >
        <div className="mx-auto w-14 h-14 rounded-full bg-[var(--status-danger-bg)] text-[var(--status-danger-text)] flex items-center justify-center">
          <ShieldAlert className="w-7 h-7" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <p className="font-mono text-[13px] font-semibold tracking-widest text-[var(--status-danger-text)]">
            ERROR 403
          </p>
          <h1 className="font-display text-[28px] sm:text-[32px] font-semibold text-[var(--ink)] leading-tight">
            {isEn ? 'Access denied' : 'Akses ditolak'}
          </h1>
          <p className="text-[14px] sm:text-[15px] text-[var(--ink-muted)] leading-relaxed">
            {isEn
              ? 'You do not have permission to view this page. Please sign in with a librarian (ADMIN) account.'
              : 'Anda tidak memiliki izin untuk membuka halaman ini. Silakan masuk dengan akun Pustakawan (ADMIN).'}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row justify-center gap-2.5 pt-2">
          <Button onClick={() => onNavigate({ name: 'login' })}>
            {isEn ? 'Sign In' : 'Masuk ke Akun'}
          </Button>
          <Button variant="outline" onClick={() => onNavigate({ name: 'home' })}>
            {isEn ? 'Back to Home' : 'Kembali ke Beranda'}
          </Button>
        </div>
      </Card>
    </div>
  );
}
