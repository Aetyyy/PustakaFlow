import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Bell, Bookmark, BookPlus, CheckCircle2, Info } from 'lucide-react';
import { apiFetch } from '@/lib/apiClient';
import { useLibrary } from '@/context/libraryContext';
import { useAuth } from '@/context/authContext';
import { useLanguage } from '@/context/languageContext';
import { MAX_BORROW_LIMIT, isDemoAccountEmail } from '@/lib/constants';
import { isQuotaOccupyingStatus } from '@/lib/loanHelpers';
import type { AppRoute } from '@/components/layout/appShell';
import Card from '@/components/ui/card';
import Badge from '@/components/ui/badge';
import Button from '@/components/ui/button';
import BookCover from '@/components/ui/bookCover';
import Skeleton from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/ui/stateFeedback';

interface BookDetailPageProps {
  bookId: string;
  onNavigate: (route: AppRoute) => void;
}

export default function BookDetailPage({ bookId, onNavigate }: BookDetailPageProps) {
  const { books, loans, isLoading, error, reload, requestBorrow } = useLibrary();
  const { user } = useAuth();
  const { t } = useLanguage();
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [waitlistJoined, setWaitlistJoined] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('pf_bookmarks');
      const list = raw ? (JSON.parse(raw) as string[]) : [];
      setIsBookmarked(list.includes(bookId));
    } catch {
      setIsBookmarked(false);
    }
  }, [bookId]);

  const toggleBookmark = () => {
    if (isDemoAccountEmail(user?.email)) return;
    try {
      const raw = localStorage.getItem('pf_bookmarks');
      const list = raw ? (JSON.parse(raw) as string[]) : [];
      const next = list.includes(bookId)
        ? list.filter((id) => id !== bookId)
        : [...list, bookId];
      localStorage.setItem('pf_bookmarks', JSON.stringify(next));
      setIsBookmarked(next.includes(bookId));
    } catch {
      // Ignore storage errors
    }
  };
  const [isSubmitting, setIsSubmitting] = useState(false);

  const book = useMemo(() => books.find((b) => b.id === bookId), [books, bookId]);

  const userActiveLoans = useMemo(() => {
    if (!user) return [];
    return loans.filter((l) => l.userId === user.id && isQuotaOccupyingStatus(l.status));
  }, [loans, user]);

  const alreadyRequested = useMemo(() => {
    if (!book) return false;
    return userActiveLoans.some((l) => l.bookId === book.id);
  }, [userActiveLoans, book]);

  if (error) {
    return <ErrorState message={error} onRetry={() => void reload()} />;
  }

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-12 gap-[28px]">
        <div className="md:col-span-4 lg:col-span-3">
          <Skeleton className="aspect-[2/3] w-full" />
        </div>
        <div className="md:col-span-8 lg:col-span-9 space-y-[16px]">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  if (!book) {
    return (
      <EmptyState
        title={t('emptyCatalogTitle')}
        description={t('emptyCatalogDesc')}
        actionLabel={t('backToCatalog')}
        onAction={() => onNavigate({ name: 'catalog' })}
      />
    );
  }

  const isAvailable = book.availableStock > 0;
  const isbn = book.catalogIsbn === undefined ? book.isbn : book.catalogIsbn;
  const isDemoMode = isDemoAccountEmail(user?.email);
  const quotaFull = userActiveLoans.length >= MAX_BORROW_LIMIT;
  const canBorrow = Boolean(user && isAvailable && !quotaFull && !alreadyRequested && !isDemoMode);

  let disabledReason = '';
  if (isDemoMode) {
    disabledReason = 'Akun demo hanya memiliki akses lihat (read-only).';
  } else if (alreadyRequested && feedback?.type !== 'success') {
    disabledReason = t('alreadyRequestedReason');
  } else if (!isAvailable) {
    disabledReason = t('outOfStockReason');
  } else if (quotaFull) {
    disabledReason = t('quotaFullReason');
  }

  const handleBorrow = async () => {
    if (!user) {
      onNavigate({ name: 'login' });
      return;
    }
    setFeedback(null);
    setIsSubmitting(true);
    try {
      await requestBorrow(book.id, user);
      setFeedback({ type: 'success', text: t('borrowSuccess') });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Request failed.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-[24px]">
      <div>
        <Button variant="ghost" size="sm" onClick={() => onNavigate({ name: 'catalog' })} className="-ml-3">
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          {t('backToCatalog')}
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-[32px] items-start">
        <div className="md:col-span-4 lg:col-span-3 w-full">
          <div className="rounded-[20px] bg-[var(--canvas-parchment)] p-[24px] flex items-center justify-center border border-[var(--hairline-subtle)]">
            <BookCover book={book} elevated className="max-w-[220px]" />
          </div>
        </div>

        <div className="md:col-span-8 lg:col-span-9 space-y-[22px]">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              {[...new Set([book.category, ...(book.categories ?? [])])].map((category) => (
                <Badge key={category} variant="primary">
                  {category}
                </Badge>
              ))}
              <Badge variant={isAvailable ? 'success' : 'error'}>
                {isAvailable
                  ? `${t('availableStockPrefix')} ${book.availableStock}`
                  : t('outOfStock')}
              </Badge>
            </div>
            <h1 className="text-[28px] sm:text-[36px] font-semibold text-[var(--ink)] leading-[1.15] tracking-[-0.025em]">
              {book.title}
            </h1>
            {book.subtitle && <p className="text-[17px] text-[var(--ink-secondary)]">{book.subtitle}</p>}
            <p className="text-[15px] text-[var(--ink-muted)]">
              {t('byAuthor')} <span className="font-medium text-[var(--ink)]">{book.author}</span>
            </p>
          </div>

          <Card surface="subtle" className="p-[20px]">
            <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-[18px]">
              <div>
                <dt className="text-[12px] font-medium text-[var(--ink-muted)]">{t('isbnLabel')}</dt>
                <dd className="mt-1 font-mono text-[13px] text-[var(--ink)] break-all">
                  {isbn ?? t('notRecorded')}
                  {book.isbn10 && book.isbn10 !== isbn && <span className="block">{book.isbn10}</span>}
                </dd>
              </div>
              <div>
                <dt className="text-[12px] font-medium text-[var(--ink-muted)]">{t('stockCodeLabel')}</dt>
                <dd className="mt-1 font-mono text-[13px] text-[var(--ink)]">{book.stockCode}</dd>
              </div>
              <div>
                <dt className="text-[12px] font-medium text-[var(--ink-muted)]">{t('publisherLabel')}</dt>
                <dd className="mt-1 text-[13px] text-[var(--ink)]">{book.publisher || t('notRecorded')}</dd>
              </div>
              <div>
                <dt className="text-[12px] font-medium text-[var(--ink-muted)]">{t('yearLabel')}</dt>
                <dd className="mt-1 font-mono text-[13px] text-[var(--ink)]">
                  {book.publishedYear || t('notRecorded')}
                </dd>
              </div>
              <div>
                <dt className="text-[12px] font-medium text-[var(--ink-muted)]">{t('totalStockLabel')}</dt>
                <dd className="mt-1 font-mono text-[13px] text-[var(--ink)]">
                  {book.totalStock} {t('copiesUnit')}
                </dd>
              </div>
              <div>
                <dt className="text-[12px] font-medium text-[var(--ink-muted)]">{t('availableStockLabel')}</dt>
                <dd className="mt-1 font-mono text-[13px] text-[var(--ink)]">
                  {book.availableStock} {t('copiesUnit')}
                </dd>
              </div>
              {book.pages && (
                <div>
                  <dt className="text-[12px] font-medium text-[var(--ink-muted)]">{t('pagesLabel')}</dt>
                  <dd className="mt-1 font-mono text-[13px] text-[var(--ink)]">{book.pages}</dd>
                </div>
              )}
              {book.language && (
                <div>
                  <dt className="text-[12px] font-medium text-[var(--ink-muted)]">{t('languageLabel')}</dt>
                  <dd className="mt-1 text-[13px] text-[var(--ink)]">{book.language}</dd>
                </div>
              )}
            </dl>
          </Card>

          <div className="space-y-2">
            <h2 className="text-[18px] font-semibold text-[var(--ink)]">{t('synopsisLabel')}</h2>
            <p className="text-[16px] text-[var(--ink-secondary)] leading-[1.6]">
              {book.synopsis || t('synopsisEmpty')}
            </p>
          </div>

          <Card surface="white" className="p-[22px] space-y-[16px]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[12px] font-medium text-[var(--ink-muted)]">{t('availabilityStatus')}</p>
                <p className="mt-0.5 font-mono text-[16px] font-semibold text-[var(--ink)]">
                  {book.availableStock} / {book.totalStock} {t('copiesUnit')}
                </p>
              </div>
              {user && (
                <div className="text-right">
                  <p className="text-[12px] font-medium text-[var(--ink-muted)]">{t('yourQuota')}</p>
                  <p className="mt-0.5 font-mono text-[16px] font-semibold text-[var(--ink)]">
                    {userActiveLoans.length} / {MAX_BORROW_LIMIT} {t('booksUnit')}
                  </p>
                </div>
              )}
            </div>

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

            {!user ? (
              <div className="space-y-2">
                <Button size="lg" onClick={() => onNavigate({ name: 'login' })} className="w-full sm:w-auto">
                  {t('signInToBorrow')}
                </Button>
                <p className="text-[13px] text-[var(--ink-muted)]">{t('signInToBorrowHint')}</p>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <Button
                    size="lg"
                    disabled={!canBorrow || isSubmitting}
                    onClick={() => void handleBorrow()}
                    className="w-full sm:w-auto"
                  >
                    <BookPlus className="w-4 h-4" aria-hidden="true" />
                    {isSubmitting ? t('borrowSubmitting') : t('borrowAction')}
                  </Button>
                  {!isAvailable && (
                    <Button
                      type="button"
                      variant="outline"
                      size="lg"
                      disabled={waitlistJoined || isDemoMode}
                      onClick={async () => {
                        try {
                          await apiFetch('/api/waitlist', {
                            method: 'POST',
                            body: JSON.stringify({
                              book_id: bookId,
                              user_id: user.id,
                              user_name: user.name,
                              created_at: new Date().toISOString(),
                            }),
                          });
                          setWaitlistJoined(true);
                          setFeedback({
                            type: 'success',
                            text: 'Anda masuk daftar tunggu. Notifikasi akan muncul saat buku kembali tersedia.',
                          });
                        } catch (err) {
                          setFeedback({
                            type: 'error',
                            text: err instanceof Error ? err.message : 'Gagal masuk daftar tunggu.',
                          });
                        }
                      }}
                      className="w-full sm:w-auto"
                    >
                      <Bell className="w-4 h-4" aria-hidden="true" />
                      {waitlistJoined ? 'Dalam Daftar Tunggu' : 'Daftar Tunggu'}
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    disabled={isDemoMode}
                    onClick={toggleBookmark}
                    aria-pressed={isBookmarked}
                    className={`w-full sm:w-auto ${
                      isBookmarked
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                        : ''
                    }`}
                  >
                    <Bookmark
                      className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`}
                      aria-hidden="true"
                    />
                    {isBookmarked ? 'Tersimpan' : 'Simpan Buku'}
                  </Button>
                </div>
                {!canBorrow && disabledReason && (
                  <p className="text-[13px] text-[var(--status-danger-text)] font-medium">
                    {disabledReason}
                  </p>
                )}
                {feedback?.type === 'success' && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => onNavigate({ name: 'dashboard' })}
                      className="text-[13px] font-medium text-[var(--accent-link)] hover:underline cursor-pointer"
                    >
                      {t('viewDashboardLink')}
                    </button>
                  </div>
                )}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
