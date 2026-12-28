'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Bookmark, CheckCircle2, Info, Lock, ShieldAlert, UserRound } from 'lucide-react';
import { useAuth } from '@/context/authContext';
import { useLibrary } from '@/context/libraryContext';
import { useLanguage } from '@/context/languageContext';
import { apiFetch } from '@/lib/apiClient';
import type { AppRoute } from '@/components/layout/appShell';
import Card from '@/components/ui/card';
import Badge from '@/components/ui/badge';
import Button from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import BookCover from '@/components/ui/bookCover';

interface ProfilePageProps {
  onNavigate: (route: AppRoute) => void;
}

const DEMO_EMAILS = new Set(['admin@pustakaflow.id', 'anggota@pustakaflow.id']);

export default function ProfilePage({ onNavigate }: ProfilePageProps) {
  const { user, isLoading: authLoading } = useAuth();
  const { books } = useLibrary();
  const { language } = useLanguage();
  const isEn = language === 'en';

  const isDemo = Boolean(user && DEMO_EMAILS.has(user.email.toLowerCase()));
  const [name, setName] = useState('');
  const [verifyEmail, setVerifyEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [bookmarkIds, setBookmarkIds] = useState<string[]>([]);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setVerifyEmail('');
    }
  }, [user]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('pf_bookmarks');
      setBookmarkIds(raw ? (JSON.parse(raw) as string[]) : []);
    } catch {
      setBookmarkIds([]);
    }
  }, []);

  const favoriteBooks = useMemo(
    () => books.filter((b) => bookmarkIds.includes(b.id)),
    [books, bookmarkIds]
  );

  const removeBookmark = (bookId: string) => {
    const next = bookmarkIds.filter((id) => id !== bookId);
    setBookmarkIds(next);
    try {
      localStorage.setItem('pf_bookmarks', JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  if (authLoading) {
    return (
      <div className="max-w-4xl mx-auto py-12">
        <div className="h-48 rounded-3xl skeleton-liquid" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[var(--ink)]">
          {isEn ? 'Please sign in first' : 'Silakan masuk terlebih dahulu'}
        </h1>
        <Button onClick={() => onNavigate({ name: 'login' })}>
          {isEn ? 'Sign In' : 'Masuk'}
        </Button>
      </div>
    );
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isDemo) return;
    setFeedback(null);
    setSaving(true);
    try {
      const updated = await apiFetch<{
        id: string;
        name: string;
        email: string;
        role: 'ADMIN' | 'MEMBER';
        member_code: string;
        is_active: boolean;
      }>('/api/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({
          name: name.trim(),
          email: verifyEmail.trim(),
          current_password: currentPassword || null,
          new_password: newPassword || null,
        }),
      });
      sessionStorage.setItem(
        'pustakaflow_session_user',
        JSON.stringify({
          ...user,
          name: updated.name,
        })
      );
      setCurrentPassword('');
      setNewPassword('');
      setVerifyEmail('');
      setFeedback({
        type: 'success',
        text: isEn
          ? 'Profile updated successfully.'
          : 'Profil berhasil diperbarui.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : isEn
              ? 'Failed to update profile.'
              : 'Gagal memperbarui profil.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-[28px] py-2">
      <div className="space-y-1">
        <p className="text-[12px] font-semibold uppercase tracking-wider text-[var(--accent-link)]">
          {isEn ? 'Account Settings' : 'Pengaturan Akun'}
        </p>
        <h1 className="font-display text-[28px] sm:text-[34px] font-semibold text-[var(--ink)] tracking-tight">
          {isEn ? 'My Profile' : 'Profil Saya'}
        </h1>
      </div>

      {/* Account Info + Edit Form */}
      <Card surface="white" className="p-[22px] sm:p-[28px] space-y-5">
        <div className="flex flex-wrap items-center gap-3 pb-4 border-b border-[var(--hairline-subtle)]">
          <span className="w-12 h-12 rounded-full bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#1D1D1F] flex items-center justify-center">
            <UserRound className="w-6 h-6" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-[17px] font-semibold text-[var(--ink)] truncate">{user.name}</p>
            <p className="text-[13px] text-[var(--ink-muted)] truncate">{user.email}</p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Badge variant={user.role === 'ADMIN' ? 'primary' : 'neutral'}>{user.role}</Badge>
            <span className="font-mono text-[12px] text-[var(--ink-muted)]">{user.memberCode}</span>
          </div>
        </div>

        {isDemo && (
          <div className="p-[14px] rounded-[12px] bg-[var(--status-warning-bg)] border border-[var(--status-warning-border)] text-[13px] font-medium text-[var(--status-warning-text)] flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              {isEn
                ? 'Demo accounts cannot modify profile details or password.'
                : 'Akun demo tidak dapat mengubah nama, email, maupun kata sandi.'}
            </span>
          </div>
        )}

        {feedback && (
          <div
            role="status"
            className={
              feedback.type === 'success'
                ? 'p-[14px] rounded-[12px] bg-[var(--status-success-bg)] border border-[var(--status-success-border)] text-[13px] font-medium text-[var(--status-success-text)] flex items-start gap-2'
                : 'p-[14px] rounded-[12px] bg-[var(--status-danger-bg)] border border-[var(--status-danger-border)] text-[13px] font-medium text-[var(--status-danger-text)] flex items-start gap-2'
            }
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label={isEn ? 'Full Name' : 'Nama Lengkap'}
            value={name}
            disabled={isDemo}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Input
            label={isEn ? 'Verify Current Email' : 'Verifikasi Email Saat Ini'}
            type="email"
            placeholder={user.email}
            value={verifyEmail}
            disabled={isDemo}
            onChange={(e) => setVerifyEmail(e.target.value)}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={isEn ? 'Current Password (for password change)' : 'Kata Sandi Lama (untuk ganti sandi)'}
              type="password"
              value={currentPassword}
              disabled={isDemo}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••••"
            />
            <Input
              label={isEn ? 'New Password (optional)' : 'Kata Sandi Baru (opsional)'}
              type="password"
              minLength={6}
              value={newPassword}
              disabled={isDemo}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder={isEn ? 'Min. 6 characters' : 'Min. 6 karakter'}
            />
          </div>
          <Button type="submit" disabled={isDemo || saving}>
            <Lock className="w-4 h-4" aria-hidden="true" />
            {saving
              ? isEn
                ? 'Saving...'
                : 'Menyimpan...'
              : isEn
                ? 'Save Changes'
                : 'Simpan Perubahan'}
          </Button>
        </form>
      </Card>

      {/* Bookmarked / Favorite Books */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Bookmark className="w-5 h-5 text-[var(--accent-link)]" aria-hidden="true" />
          <h2 className="text-[20px] font-semibold text-[var(--ink)]">
            {isEn
              ? `Saved Books (${favoriteBooks.length})`
              : `Buku Favorit (${favoriteBooks.length})`}
          </h2>
        </div>

        {favoriteBooks.length === 0 ? (
          <Card surface="white" className="p-8 text-center text-[14px] text-[var(--ink-muted)]">
            {isEn
              ? 'No saved books yet. Open any book detail page and tap Save Book.'
              : 'Belum ada buku favorit. Buka detail buku lalu tekan Simpan Buku.'}
          </Card>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {favoriteBooks.map((book) => (
              <Card key={book.id} surface="white" className="p-3 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'book-detail', bookId: book.id })}
                  className="text-left cursor-pointer space-y-2"
                >
                  <BookCover book={book} />
                  <p className="text-[13px] font-semibold text-[var(--ink)] line-clamp-2">
                    {book.title}
                  </p>
                  <p className="text-[12px] text-[var(--ink-muted)] line-clamp-1">{book.author}</p>
                </button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => removeBookmark(book.id)}
                  className="mt-auto"
                >
                  {isEn ? 'Remove' : 'Hapus'}
                </Button>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
