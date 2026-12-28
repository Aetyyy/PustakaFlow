import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { useAuth } from '@/context/authContext';
import { useLanguage } from '@/context/languageContext';
import type { AppRoute } from '@/components/layout/appShell';
import Button from '@/components/ui/button';
import Card from '@/components/ui/card';
import AuthLayout from './authLayout';

interface RegisterPageProps {
  onNavigate: (route: AppRoute) => void;
}

export default function RegisterPage({ onNavigate }: RegisterPageProps) {
  const { register } = useAuth();
  const { language, t } = useLanguage();
  const isEn = language === 'en';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string }>({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: { name?: string; email?: string; password?: string } = {};
    if (name.trim().length < 3) nextErrors.name = isEn ? 'Full name must be at least 3 characters.' : 'Nama lengkap minimal 3 karakter.';
    if (!email.trim() || !email.includes('@')) nextErrors.email = isEn ? 'Enter a valid email address.' : 'Masukkan alamat email yang valid.';
    if (password.trim().length < 6) nextErrors.password = isEn ? 'Password must be at least 6 characters.' : 'Kata sandi minimal 6 karakter.';
    setErrors(nextErrors);
    setFormError('');
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      await register({ name, email, password, role: 'MEMBER' });
      onNavigate({ name: 'dashboard' });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout onNavigate={onNavigate}>
      <Card surface="white" className="p-[28px] sm:p-[32px] space-y-[22px] shadow-[var(--shadow-subtle)]">
        <div className="space-y-1.5">
          <h1 className="font-display text-[24px] font-semibold text-[var(--ink)] leading-tight tracking-[-0.025em]">
            {t('registerTitle')}
          </h1>
          <p className="text-[14px] text-[var(--ink-muted)]">{t('registerDesc')}</p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-[16px]">
          <div className="space-y-1.5">
            <label htmlFor="reg-name" className="block text-[13px] font-medium text-[var(--ink)]">
              {t('nameLabel')}
            </label>
            <div className="relative">
              <User
                className="w-4 h-4 text-[var(--ink-muted)] absolute left-[14px] top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="reg-name"
                type="text"
                autoComplete="name"
                placeholder={t('namePlaceholder')}
                value={name}
                onChange={(e) => setName(e.target.value)}
                aria-invalid={errors.name ? 'true' : undefined}
                className="w-full min-h-[48px] pl-[42px] pr-[16px] rounded-[12px] bg-[var(--surface-elevated)] border border-[var(--hairline)] text-[14px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-focus)] focus:outline-none focus:ring-3 focus:ring-[var(--accent-focus)]/15 transition-all"
              />
            </div>
            {errors.name && (
              <p role="alert" className="text-[12px] font-medium text-[var(--status-danger-text)]">
                {errors.name}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-email" className="block text-[13px] font-medium text-[var(--ink)]">
              {t('emailLabel')}
            </label>
            <div className="relative">
              <Mail
                className="w-4 h-4 text-[var(--ink-muted)] absolute left-[14px] top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                placeholder="nama@email.id"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={errors.email ? 'true' : undefined}
                className="w-full min-h-[48px] pl-[42px] pr-[16px] rounded-[12px] bg-[var(--surface-elevated)] border border-[var(--hairline)] text-[14px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-focus)] focus:outline-none focus:ring-3 focus:ring-[var(--accent-focus)]/15 transition-all"
              />
            </div>
            {errors.email && (
              <p role="alert" className="text-[12px] font-medium text-[var(--status-danger-text)]">
                {errors.email}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-password" className="block text-[13px] font-medium text-[var(--ink)]">
              {t('passwordLabel')}
            </label>
            <div className="relative">
              <Lock
                className="w-4 h-4 text-[var(--ink-muted)] absolute left-[14px] top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder={isEn ? 'At least 6 characters' : 'Minimal 6 karakter'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={errors.password ? 'true' : undefined}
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
            {errors.password && (
              <p role="alert" className="text-[12px] font-medium text-[var(--status-danger-text)]">
                {errors.password}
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
            {isSubmitting ? t('registering') : t('registerSubmit')}
          </Button>
        </form>

        <p className="text-center text-[14px] text-[var(--ink-muted)]">
          {t('hasAccount')}{' '}
          <button
            type="button"
            onClick={() => onNavigate({ name: 'login' })}
            className="font-medium text-[var(--accent-link)] hover:underline cursor-pointer"
          >
            {t('loginLink')}
          </button>
        </p>
      </Card>
    </AuthLayout>
  );
}
