import { useEffect, useMemo, useState } from 'react';
import { clearApiCache, getApiBase, getFinePerDay } from '@/lib/apiClient';
import { libraryService } from '@/services/libraryService';
import { AlertTriangle, CalendarPlus, CheckCircle2, Info } from 'lucide-react';
import { useAuth } from '@/context/authContext';
import { useLibrary } from '@/context/libraryContext';
import { useLanguage } from '@/context/languageContext';
import { MAX_BORROW_LIMIT, isDemoAccountEmail } from '@/lib/constants';
import {
  canRequestRenewal,
  getDaysDelta,
  isLoanOverdue,
  isQuotaOccupyingStatus,
} from '@/lib/loanHelpers';
import { formatDateID } from '@/lib/utils';
import type { AppRoute } from '@/components/layout/appShell';
import Card from '@/components/ui/card';
import Badge from '@/components/ui/badge';
import Button from '@/components/ui/button';
import Tabs from '@/components/ui/tabs';
import Skeleton from '@/components/ui/skeleton';
import LoanStatusBadge from '@/components/loans/loanStatusBadge';
import PaginationControls from '@/components/ui/paginationControls';
import { EmptyState, ErrorState } from '@/components/ui/stateFeedback';

interface MemberDashboardPageProps {
  onNavigate: (route: AppRoute) => void;
}

export default function MemberDashboardPage({ onNavigate }: MemberDashboardPageProps) {
  const { user, isLoading: authLoading } = useAuth();
  const { books, loans, isLoading, error, reload, requestRenewal } = useLibrary();
  const { language, t } = useLanguage();
  const isEn = language === 'en';
  const isDemoMode = isDemoAccountEmail(user?.email);
  const [activeTab, setActiveTab] = useState<'ongoing' | 'history'>('ongoing');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [busyLoanId, setBusyLoanId] = useState<string | null>(null);
  const [finePerDay, setFinePerDay] = useState<number>(2000);
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  const bookMap = useMemo(() => new Map(books.map((b) => [b.id, b])), [books]);

  const userLoans = useMemo(() => {
    if (!user) return [];
    return loans.filter((l) => l.userId === user.id);
  }, [loans, user]);

  useEffect(() => {
    void getFinePerDay()
      .then(setFinePerDay)
      .catch(() => {
        // Keep default rate when unreachable
      });
  }, []);

  useEffect(() => {
    if (!user) return;
    const wsUrl = getApiBase().replace(/^http/, 'ws') + '/api/ws';
    let ws: WebSocket | null = null;
    let reconnectTimer: number | null = null;
    let disposed = false;

    const connect = () => {
      if (disposed) return;
      ws = new WebSocket(wsUrl);
      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data) as { type?: string };
          if (data.type === 'LOAN_APPROVED') {
            setNotice({
              type: 'success',
              text: isEn
                ? 'Your borrow request has been approved by the librarian.'
                : 'Pengajuan peminjaman Anda telah disetujui oleh pustakawan.',
            });
            clearApiCache();
            void reload();
          } else if (data.type === 'LOAN_REJECTED') {
            setNotice({
              type: 'error',
              text: isEn
                ? 'Your borrow request was rejected.'
                : 'Pengajuan peminjaman Anda ditolak.',
            });
            clearApiCache();
            void reload();
          } else if (data.type === 'LOAN_RETURNED') {
            setNotice({
              type: 'success',
              text: isEn
                ? 'Your book return has been recorded.'
                : 'Pengembalian buku Anda telah dicatat.',
            });
            clearApiCache();
            void reload();
          } else if (data.type === 'LOAN_RENEWAL_APPROVED') {
            setNotice({
              type: 'success',
              text: isEn
                ? 'Your +7 day loan renewal has been approved.'
                : 'Perpanjangan pinjaman +7 hari Anda telah disetujui.',
            });
            clearApiCache();
            void reload();
          } else if (data.type === 'WAITLIST_AVAILABLE') {
            const payload = data as { user_id?: string; book_title?: string };
            if (!payload.user_id || payload.user_id === user.id) {
              setNotice({
                type: 'success',
                text: isEn
                  ? `Book "${payload.book_title ?? 'from your waitlist'}" is now available to borrow!`
                  : `Buku "${payload.book_title ?? 'di daftar tunggu Anda'}" sekarang sudah tersedia untuk dipinjam!`,
              });
              clearApiCache();
              void reload();
            }
          } else if (data.type === 'FINE_UPDATED' && typeof (data as { fine_per_day?: number }).fine_per_day === 'number') {
            setFinePerDay((data as { fine_per_day: number }).fine_per_day);
          } else if (data.type === 'LOAN_RENEWAL_REJECTED') {
            setNotice({
              type: 'error',
              text: isEn
                ? 'Your loan renewal request was rejected.'
                : 'Pengajuan perpanjangan pinjaman Anda ditolak.',
            });
            clearApiCache();
            void reload();
          }
        } catch {
          // Ignore malformed event payloads
        }
      };
      ws.onclose = () => {
        if (!disposed) {
          reconnectTimer = window.setTimeout(connect, 3000);
        }
      };
    };

    connect();

    return () => {
      disposed = true;
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
      ws?.close();
    };
  }, [user, reload, isEn]);

  const ongoingLoans = useMemo(
    () => userLoans.filter((l) => isQuotaOccupyingStatus(l.status)),
    [userLoans]
  );

  const historyLoans = useMemo(
    () => userLoans.filter((l) => !isQuotaOccupyingStatus(l.status)),
    [userLoans]
  );

  const overdueCount = useMemo(
    () => ongoingLoans.filter((l) => isLoanOverdue(l)).length,
    [ongoingLoans]
  );

  if (authLoading) {
    return (
      <div className="space-y-[16px]">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  if (!user) {
    return (
      <EmptyState
        title={t('signInToBorrow')}
        description={t('signInToBorrowHint')}
        actionLabel={t('navSignIn')}
        onAction={() => onNavigate({ name: 'login' })}
      />
    );
  }

  if (error) {
    return <ErrorState message={error} onRetry={() => void reload()} />;
  }

  const handleRenewal = async (loanId: string) => {
    setNotice(null);
    setBusyLoanId(loanId);
    try {
      await requestRenewal(loanId, user.id);
      setNotice({ type: 'success', text: t('borrowSuccess') });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Request failed.',
      });
    } finally {
      setBusyLoanId(null);
    }
  };

  const displayedLoans = activeTab === 'ongoing' ? ongoingLoans : historyLoans;
  const quotaPercent = Math.min(100, Math.round((ongoingLoans.length / MAX_BORROW_LIMIT) * 100));

  return (
    <div className="space-y-[26px]">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--accent-link)]">
            {t('dashboardEyebrow')}
          </p>
          <h1 className="mt-1 text-[28px] sm:text-[34px] font-semibold text-[var(--ink)] leading-tight tracking-[-0.025em]">
            {t('dashboardTitle')}
          </h1>
          <p className="mt-1 text-[14px] text-[var(--ink-muted)]">
            {user.name} (<span className="font-mono text-[var(--ink)]">{user.memberCode}</span>)
          </p>
        </div>
        <Button variant="outline" onClick={() => onNavigate({ name: 'catalog' })}>
          {t('findMoreBooks')}
        </Button>
      </div>

      {/* Quota Card */}
      {isLoading ? (
        <Card surface="subtle" className="p-[22px] space-y-[14px]">
          <div className="flex justify-between items-center gap-3">
            <div className="space-y-2">
              <Skeleton className="h-3 w-36" />
              <Skeleton className="h-7 w-28" />
            </div>
            <Skeleton className="h-6 w-32 rounded-full" />
          </div>
          <Skeleton className="h-2 w-full rounded-full" />
          <Skeleton className="h-3 w-3/4" />
        </Card>
      ) : (
      <Card surface="subtle" className="p-[22px] space-y-[14px]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[12px] font-medium uppercase tracking-wider text-[var(--ink-muted)]">
              {t('quotaTitle')}
            </p>
            <p className="mt-1 font-display text-[26px] font-semibold text-[var(--ink)]">
              <span className="font-mono">{ongoingLoans.length}</span> /{' '}
              <span className="font-mono">{MAX_BORROW_LIMIT}</span> {t('booksUnit')}
            </p>
          </div>
          {overdueCount > 0 ? (
            <Badge variant="errorSolid">
              <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
              {overdueCount} {t('overdueLabel')}
            </Badge>
          ) : (
            <Badge variant="success">{t('noOverdue')}</Badge>
          )}
        </div>
        <div
          className="h-2 w-full rounded-full bg-[var(--hairline-subtle)] overflow-hidden"
          role="progressbar"
          aria-valuenow={ongoingLoans.length}
          aria-valuemin={0}
          aria-valuemax={MAX_BORROW_LIMIT}
          aria-label={t('quotaTitle')}
        >
          <div
            className={
              overdueCount > 0
                ? 'h-full bg-[#DC2626] rounded-full transition-all duration-300'
                : 'h-full bg-[var(--accent-primary)] rounded-full transition-all duration-300'
            }
            style={{ width: `${quotaPercent}%` }}
          />
        </div>
        <p className="text-[13px] text-[var(--ink-muted)]">{t('quotaNote')}</p>
      </Card>
      )}

      {notice && (
        <div
          role="status"
          className={
            notice.type === 'success'
              ? 'p-[14px] rounded-[12px] bg-[var(--status-success-bg)] border border-[var(--status-success-border)] text-[13px] font-medium text-[var(--status-success-text)] flex items-start gap-2'
              : 'p-[14px] rounded-[12px] bg-[var(--status-danger-bg)] border border-[var(--status-danger-border)] text-[13px] font-medium text-[var(--status-danger-text)] flex items-start gap-2'
          }
        >
          {notice.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      <Tabs
        ariaLabel={t('dashboardTitle')}
        value={activeTab}
        onChange={(nextTab) => {
          setActiveTab(nextTab);
          setPageIndex(0);
        }}
        items={[
          { value: 'ongoing', label: t('tabOngoing'), count: ongoingLoans.length },
          { value: 'history', label: t('tabHistory'), count: historyLoans.length },
        ]}
      />

      {isLoading ? (
        <div className="space-y-[12px]">
          {Array.from({ length: 3 }).map((_, idx) => (
            <Skeleton key={idx} className="h-[112px] w-full" />
          ))}
        </div>
      ) : displayedLoans.length === 0 ? (
        <EmptyState
          title={activeTab === 'ongoing' ? t('emptyOngoingTitle') : t('emptyHistoryTitle')}
          description={activeTab === 'ongoing' ? t('emptyOngoingDesc') : t('emptyHistoryDesc')}
          actionLabel={t('browseCatalog')}
          onAction={() => onNavigate({ name: 'catalog' })}
        />
      ) : (
        <div className="space-y-[12px]">
          {displayedLoans
            .slice(pageIndex * pageSize, (pageIndex + 1) * pageSize)
            .map((loan) => {
            const book = bookMap.get(loan.bookId);
            const overdue = isLoanOverdue(loan);
            const renewable = canRequestRenewal(loan);

            return (
              <Card
                key={loan.id}
                surface="white"
                className={
                  overdue
                    ? 'p-[20px] border-[#DC2626] bg-[var(--status-danger-bg)]'
                    : 'p-[20px]'
                }
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[16px]">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <LoanStatusBadge loan={loan} />
                      {overdue && loan.dueDate && (
                        <Badge variant="error">
                          {isEn ? 'Fine' : 'Denda'}: Rp
                          {(Math.max(1, Math.abs(getDaysDelta(loan.dueDate))) * finePerDay).toLocaleString('id-ID')}
                        </Badge>
                      )}
                      {loan.extensionCount > 0 && (
                        <Badge variant="neutral">{t('extendedBadge')}</Badge>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => book && onNavigate({ name: 'book-detail', bookId: book.id })}
                      className="text-left font-display text-[17px] font-semibold text-[var(--ink)] hover:text-[var(--accent-link)] cursor-pointer block truncate max-w-full transition-colors"
                    >
                      {book?.title ?? '-'}
                    </button>
                    <p className="text-[13px] text-[var(--ink-muted)]">
                      {book?.author ?? '-'} | <span className="font-mono text-[var(--ink)]">{book?.stockCode ?? '-'}</span>
                    </p>

                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-[12px] text-[var(--ink-muted)] pt-1">
                      <span>
                        {t('requestedAt')}:{' '}
                        <span className="font-mono text-[var(--ink)]">
                          {formatDateID(loan.requestedAt)}
                        </span>
                      </span>
                      {loan.borrowedAt && (
                        <span>
                          {t('borrowedAt')}:{' '}
                          <span className="font-mono text-[var(--ink)]">
                            {formatDateID(loan.borrowedAt)}
                          </span>
                        </span>
                      )}
                      {loan.dueDate && (
                        <span className={overdue ? 'text-[var(--status-danger-text)] font-semibold' : undefined}>
                          {t('dueDate')}:{' '}
                          <span className="font-mono">{formatDateID(loan.dueDate)}</span>
                        </span>
                      )}
                      {loan.returnedAt && (
                        <span>
                          {t('returnedAt')}:{' '}
                          <span className="font-mono text-[var(--ink)]">
                            {formatDateID(loan.returnedAt)}
                          </span>
                        </span>
                      )}
                    </div>

                    {loan.rejectionReason && (
                      <p className="mt-2 px-3 py-2 rounded-[10px] bg-[var(--canvas-parchment)] border border-[var(--hairline-subtle)] text-[12px] text-[var(--ink-secondary)]">
                        <span className="font-semibold text-[var(--ink)]">{t('adminNoteLabel')}:</span>{' '}
                        {loan.rejectionReason}
                      </p>
                    )}
                  </div>

                  {activeTab === 'ongoing' && (
                    <div className="shrink-0 flex flex-col items-stretch sm:items-end gap-1.5">
                      <Button
                        variant={renewable ? 'primary' : 'outline'}
                        disabled={!renewable || busyLoanId === loan.id || isDemoMode}
                        onClick={() => void handleRenewal(loan.id)}
                        className="w-full sm:w-auto"
                      >
                        <CalendarPlus className="w-4 h-4" aria-hidden="true" />
                        {busyLoanId === loan.id ? t('requestingExtension') : t('requestExtension')}
                      </Button>
                      {loan.status === 'PENDING_APPROVAL' && (
                        <Button
                          variant="outline"
                          disabled={busyLoanId === loan.id || isDemoMode}
                          onClick={async () => {
                            setNotice(null);
                            setBusyLoanId(loan.id);
                            try {
                              await libraryService.cancelLoan(loan.id);
                              clearApiCache();
                              await reload();
                              setNotice({
                                type: 'success',
                                text: isEn
                                  ? 'Borrow request cancelled.'
                                  : 'Pengajuan peminjaman berhasil dibatalkan.',
                              });
                            } catch (err) {
                              setNotice({
                                type: 'error',
                                text: err instanceof Error ? err.message : isEn ? 'Failed to cancel request.' : 'Gagal membatalkan pengajuan.',
                              });
                            } finally {
                              setBusyLoanId(null);
                            }
                          }}
                          className="w-full sm:w-auto text-[var(--status-danger-text)] border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] hover:opacity-90"
                        >
                          {isEn ? 'Cancel Request' : 'Batalkan Pengajuan'}
                        </Button>
                      )}
                      {!renewable && (
                        <span className="text-[11px] text-[var(--ink-muted)] sm:text-right max-w-[240px]">
                          {overdue
                            ? t('extDisabledOverdue')
                            : loan.status === 'PENDING_APPROVAL'
                              ? t('extDisabledPending')
                              : loan.status === 'EXTENSION_REQUESTED'
                                ? t('extDisabledRequested')
                                : t('extDisabledLimit')}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
          {displayedLoans.length > pageSize && (
            <PaginationControls
              pageIndex={pageIndex}
              pageCount={Math.max(1, Math.ceil(displayedLoans.length / pageSize))}
              totalItems={displayedLoans.length}
              pageSize={pageSize}
              pageSizeOptions={[10, 20, 50]}
              canPrevious={pageIndex > 0}
              canNext={(pageIndex + 1) * pageSize < displayedLoans.length}
              onPrevious={() => setPageIndex((p) => Math.max(0, p - 1))}
              onNext={() =>
                setPageIndex((p) => ((p + 1) * pageSize < displayedLoans.length ? p + 1 : p))
              }
              onPageIndexChange={setPageIndex}
              onPageSizeChange={(nextSize) => {
                setPageSize(nextSize);
                setPageIndex(0);
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}
