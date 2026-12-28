import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useAuth } from '@/context/authContext';
import { useLanguage } from '@/context/languageContext';
import type { AppRoute } from '@/components/layout/appShell';
import Button from '@/components/ui/button';
import Card from '@/components/ui/card';
import AuthLayout from './authLayout';

interface LoginPageProps {
  onNavigate: (route: AppRoute) => void;
}

export default function LoginPage({ onNavigate }: LoginPageProps) {
  const { login } = useAuth();
  const { language, t } = useLanguage();
  const isEn = language === 'en';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setEmailError('');
    setPasswordError('');
    setFormError('');

    let valid = true;
    if (!email.trim() || !email.includes('@')) {
      setEmailError(isEn ? 'Enter a valid email address.' : 'Masukkan alamat email yang valid.');
      valid = false;
    }
    if (password.trim().length < 6) {
      setPasswordError(isEn ? 'Password must be at least 6 characters.' : 'Kata sandi minimal 6 karakter.');
      valid = false;
    }
    if (!valid) return;

    setIsSubmitting(true);
    try {
      const loggedIn = await login(email, password);
      if (loggedIn.role === 'ADMIN') {
        onNavigate({ name: 'admin' });
      } else {
        onNavigate({ name: 'dashboard' });
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout onNavigate={onNavigate}>
      <Card surface="white" className="p-[28px] sm:p-[32px] space-y-[22px] shadow-[var(--shadow-subtle)]">
        <div className="space-y-1.5">
          <h1 className="font-display text-[24px] font-semibold text-[var(--ink)] leading-tight tracking-[-0.025em]">
            {t('loginTitle')}
          </h1>
          <p className="text-[14px] text-[var(--ink-muted)]">{t('loginDesc')}</p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-[16px]">
          <div className="space-y-1.5">
            <label htmlFor="login-email" className="block text-[13px] font-medium text-[var(--ink)]">
              {t('emailLabel')}
            </label>
            <div className="relative">
              <Mail
                className="w-4 h-4 text-[var(--ink-muted)] absolute left-[14px] top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="nama@pustakaflow.id"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={emailError ? 'true' : undefined}
                className="w-full min-h-[48px] pl-[42px] pr-[16px] rounded-[12px] bg-[var(--surface-elevated)] border border-[var(--hairline)] text-[14px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-focus)] focus:outline-none focus:ring-3 focus:ring-[var(--accent-focus)]/15 transition-all"
              />
            </div>
            {emailError && (
              <p role="alert" className="text-[12px] font-medium text-[var(--status-danger-text)]">
                {emailError}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="login-password" className="block text-[13px] font-medium text-[var(--ink)]">
              {t('passwordLabel')}
            </label>
            <div className="relative">
              <Lock
                className="w-4 h-4 text-[var(--ink-muted)] absolute left-[14px] top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder={t('passwordPlaceholder')}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={passwordError ? 'true' : undefined}
                className="w-full min-h-[48px] pl-[42px] pr-[48px] rounded-[12px] bg-[var(--surface-elevated)] border border-[var(--hairline)] text-[14px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-focus)] focus:outline-none focus:ring-3 focus:ring-[var(--accent-focus)]/15 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? t('hidePassword') : t('showPassword')}
                className="absolute right-0.5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {passwordError && (
              <p role="alert" className="text-[12px] font-medium text-[var(--status-danger-text)]">
                {passwordError}
              </p>
            )}
          </div>

          {formError && (
            <div
              role="alert"
              className="p-[12px] rounded-[12px] bg-[var(--status-danger-bg)] border border-[var(--status-danger-border)] text-[13px] font-medium text-[var(--status-danger-text)]"
            >
              {formError}
            </div>
          )}

          <Button type="submit" size="lg" disabled={isSubmitting} className="w-full">
            {isSubmitting ? t('signingIn') : t('navSignIn')}
          </Button>
        </form>

        <p className="text-center text-[14px] text-[var(--ink-muted)]">
          {t('noAccount')}{' '}
          <button
            type="button"
            onClick={() => onNavigate({ name: 'register' })}
            className="font-medium text-[var(--accent-link)] hover:underline cursor-pointer"
          >
            {t('registerLink')}
          </button>
        </p>

        <div className="p-[14px] rounded-[12px] bg-[var(--canvas-parchment)] border border-[var(--hairline-subtle)] text-[12px] text-[var(--ink-secondary)] space-y-1">
          <p className="font-semibold text-[var(--ink)]">{t('testAccountsTitle')}</p>
          <p>
            Admin: <span className="font-mono text-[var(--ink)]">admin@pustakaflow.id</span> /{' '}
            <span className="font-mono text-[var(--ink)]">Admin123!</span>
          </p>
          <p>
            Member: <span className="font-mono text-[var(--ink)]">anggota@pustakaflow.id</span> /{' '}
            <span className="font-mono text-[var(--ink)]">Anggota123!</span>
          </p>
        </div>
      </Card>
    </AuthLayout>
  );
}
