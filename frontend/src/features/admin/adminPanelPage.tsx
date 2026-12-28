import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { clearApiCache, getApiBase, getFinePerDay, updateFinePerDay } from '@/lib/apiClient';
import { exportLoansToCsv } from '@/lib/exportCsv';
import {
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable,
} from '@tanstack/react-table';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Download,
  Edit3,
  LayoutGrid,
  List,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/authContext';
import { useLibrary } from '@/context/libraryContext';
import { useLanguage } from '@/context/languageContext';
import { BOOK_CATEGORIES, isDemoAccountEmail } from '@/lib/constants';
import { formatDateID, getDaysDelta, isLoanOverdue } from '@/lib/utils';
import type { Book, BookCategory, BookFormInput, Loan } from '@/types/library';
import type { AppRoute } from '@/components/layout/appShell';
import AdminSidebar, { type AdminSection } from '@/components/layout/adminSidebar';
import ProfileMenu from '@/components/layout/profileMenu';
import Card from '@/components/ui/card';
import Badge from '@/components/ui/badge';
import Button from '@/components/ui/button';
import Dialog from '@/components/ui/dialog';
import Input, { Select, Textarea } from '@/components/ui/input';
import Skeleton from '@/components/ui/skeleton';
import PaginationControls from '@/components/ui/paginationControls';
import LoanStatusBadge from '@/components/loans/loanStatusBadge';
import BookCover from '@/components/ui/bookCover';
import MobileDataList from '@/components/ui/mobileDataList';
import { EmptyState, ErrorState } from '@/components/ui/stateFeedback';
import { AccessDeniedPage } from '@/features/info/notFoundPage';
import UserManagementSection from './userManagementSection';
import ActivityLogsSection from './activityLogsSection';
import { cn } from '@/lib/utils';

interface AdminPanelPageProps {
  section?: AdminSection;
  onNavigate: (route: AppRoute) => void;
}

type BookSort = 'az' | 'za' | 'stock';
type ViewMode = 'grid' | 'list';

const EMPTY_BOOK_FORM: BookFormInput = {
  title: '',
  author: '',
  isbn: '',
  stockCode: '',
  publisher: '',
  publishedYear: new Date().getFullYear(),
  category: 'Teknologi',
  synopsis: '',
  totalStock: 1,
};

export default function AdminPanelPage({ section = 'overview', onNavigate }: AdminPanelPageProps) {
  const { user, logout, isLoading: authLoading } = useAuth();
  const { language, t } = useLanguage();
  const isEn = language === 'en';
  const isDemoMode = isDemoAccountEmail(user?.email);
  const {
    books,
    loans,
    activityLogs,
    syncSettings,
    isSyncing,
    isLoading,
    error,
    reload,
    syncNow,
    approveBorrow,
    rejectBorrow,
    approveRenewal,
    rejectRenewal,
    markReturned,
    createBook,
    updateBook,
    deleteBook,
  } = useLibrary();

  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem('pustakaflow_sidebar_collapsed') === '1';
  });
  const toggleSidebarCollapse = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      window.localStorage.setItem('pustakaflow_sidebar_collapsed', next ? '1' : '0');
      return next;
    });
  };
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [finePerDay, setFinePerDay] = useState<number>(2000);
  const [fineInput, setFineInput] = useState<string>('2000');
  const [savingFine, setSavingFine] = useState(false);
  const [historyPageIndex, setHistoryPageIndex] = useState(0);
  const [historyPageSize, setHistoryPageSize] = useState(10);

  const [bookSearch, setBookSearch] = useState('');
  const [bookSort, setBookSort] = useState<BookSort>('az');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [formState, setFormState] = useState<BookFormInput>(EMPTY_BOOK_FORM);
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof BookFormInput, string>>>({});
  const [deletingBook, setDeletingBook] = useState<Book | null>(null);
  const [bookPagination, setBookPagination] = useState({ pageIndex: 0, pageSize: 9 });

  const [rejectDialog, setRejectDialog] = useState<{
    type: 'borrow' | 'renewal';
    loan: Loan;
  } | null>(null);
  const [rejectNote, setRejectNote] = useState('');

  const filteredBooks = useMemo(() => {
    const q = bookSearch.trim().toLowerCase();
    const list = books.filter(
      (b) =>
        !q ||
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.isbn.toLowerCase().includes(q) ||
        b.stockCode.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q)
    );
    const sorted = [...list];
    if (bookSort === 'az') {
      sorted.sort((a, b) => a.title.localeCompare(b.title, 'id'));
    } else if (bookSort === 'za') {
      sorted.sort((a, b) => b.title.localeCompare(a.title, 'id'));
    } else {
      sorted.sort((a, b) => b.availableStock - a.availableStock);
    }
    return sorted;
  }, [books, bookSearch, bookSort]);

  const bookTable = useReactTable({
    data: filteredBooks,
    columns: [{ id: 'id', accessorKey: 'id' }],
    state: { pagination: bookPagination },
    onPaginationChange: setBookPagination,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });
  const paginatedBooks = bookTable.getRowModel().rows.map((r) => r.original);

  const bookMap = useMemo(() => new Map(books.map((b) => [b.id, b])), [books]);

  const pendingBorrows = useMemo(
    () => loans.filter((l) => l.status === 'PENDING_APPROVAL'),
    [loans]
  );
  const pendingRenewals = useMemo(
    () => loans.filter((l) => l.status === 'EXTENSION_REQUESTED'),
    [loans]
  );
  const activeLoans = useMemo(
    () => loans.filter((l) => l.status === 'ACTIVE' || l.status === 'EXTENSION_REQUESTED'),
    [loans]
  );
  const overdueLoans = useMemo(
    () => activeLoans.filter((l) => isLoanOverdue(l)),
    [activeLoans]
  );
  const returnedLoans = useMemo(
    () => loans.filter((l) => l.status === 'RETURNED' || l.status === 'REJECTED').slice(0, 20),
    [loans]
  );

  useEffect(() => {
    if (!user || user.role !== 'ADMIN') return;
    void getFinePerDay()
      .then((val) => {
        setFinePerDay(val);
        setFineInput(String(val));
      })
      .catch(() => {
        // Keep default rate when unreachable
      });
  }, [user]);

  useEffect(() => {
    if (!user || user.role !== 'ADMIN') return;
    const wsUrl = getApiBase().replace(/^http/, 'ws') + '/api/ws';
    let ws: WebSocket | null = null;
    let reconnectTimer: number | null = null;
    let disposed = false;

    const connect = () => {
      if (disposed) return;
      ws = new WebSocket(wsUrl);
      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data) as { type?: string; user_name?: string };
          if (data.type === 'LOAN_CREATED') {
            setFeedback({
              type: 'success',
              text: isEn
                ? `New borrow request from ${data.user_name ?? 'a member'}.`
                : `Pengajuan peminjaman baru dari ${data.user_name ?? 'anggota'}.`,
            });
            clearApiCache();
            void reload();
          } else if (data.type === 'LOAN_EXTEND_REQUESTED') {
            setFeedback({
              type: 'success',
              text: isEn
                ? 'A new +7 day renewal request has arrived.'
                : 'Ada pengajuan perpanjangan +7 hari baru.',
            });
            clearApiCache();
            void reload();
          } else if (data.type === 'FINE_UPDATED' && typeof (data as { fine_per_day?: number }).fine_per_day === 'number') {
            const nextFine = (data as { fine_per_day: number }).fine_per_day;
            setFinePerDay(nextFine);
            setFineInput(String(nextFine));
          } else if (
            data.type === 'LOAN_APPROVED' ||
            data.type === 'LOAN_REJECTED' ||
            data.type === 'LOAN_RETURNED' ||
            data.type === 'LOAN_CANCELLED' ||
            data.type === 'LOAN_RENEWAL_APPROVED' ||
            data.type === 'LOAN_RENEWAL_REJECTED'
          ) {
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

  useEffect(() => {
    if (section === 'books-new') {
      setEditingBook(null);
      setFormState(EMPTY_BOOK_FORM);
      setFormErrors({});
      setBookModalOpen(true);
      onNavigate({ name: 'admin-books' });
    }
  }, [section, onNavigate]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[var(--canvas-parchment)] flex items-center justify-center p-6">
        <div className="max-w-sm w-full space-y-3">
          <Skeleton className="h-8 w-40 mx-auto" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
    );
  }

  if (!user || user.role !== 'ADMIN') {
    return <AccessDeniedPage onNavigate={onNavigate} />;
  }

  const runAction = async (id: string, fn: () => Promise<void>, successMsg: string) => {
    setFeedback(null);
    setBusyId(id);
    try {
      await fn();
      setFeedback({ type: 'success', text: successMsg });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : isEn ? 'Action failed.' : 'Tindakan gagal diproses.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const openCreateModal = () => {
    setEditingBook(null);
    setFormState(EMPTY_BOOK_FORM);
    setFormErrors({});
    setBookModalOpen(true);
    if (section !== 'books') {
      onNavigate({ name: 'admin-books' });
    }
  };

  const openEditModal = (book: Book) => {
    setEditingBook(book);
    setFormState({
      title: book.title,
      author: book.author,
      isbn: book.isbn,
      stockCode: book.stockCode,
      publisher: book.publisher,
      publishedYear: book.publishedYear,
      category: book.category,
      synopsis: book.synopsis,
      totalStock: book.totalStock,
    });
    setFormErrors({});
    setBookModalOpen(true);
  };

  const validateBookForm = (isEditing: boolean) => {
    const errs: Partial<Record<keyof BookFormInput, string>> = {};
    if (formState.title.trim().length < 2) errs.title = isEn ? 'Title is required.' : 'Judul buku wajib diisi.';
    if (formState.author.trim().length < 2) errs.author = isEn ? 'Author is required.' : 'Nama penulis wajib diisi.';
    if (formState.isbn.trim().length < 5) errs.isbn = isEn ? 'ISBN is required.' : 'ISBN wajib diisi.';
    if (formState.stockCode.trim().length < 3) errs.stockCode = isEn ? 'Stock code is required.' : 'Kode stok wajib diisi.';
    if (formState.publisher.trim().length < 2 && formState.publisher !== editingBook?.publisher) {
      errs.publisher = isEn ? 'Publisher is required.' : 'Penerbit wajib diisi.';
    }
    if (
      (formState.publishedYear < 1900 || formState.publishedYear > 2100) &&
      formState.publishedYear !== editingBook?.publishedYear
    ) {
      errs.publishedYear = isEn ? 'Invalid year.' : 'Tahun terbit tidak valid.';
    }
    const minimumStock = isEditing ? 0 : 1;
    if (formState.totalStock < minimumStock) {
      errs.totalStock = isEn
        ? `Minimum total stock is ${minimumStock}.`
        : `Stok total minimal ${minimumStock} eksemplar.`;
    }
    if (formState.synopsis.trim().length < 10 && formState.synopsis !== editingBook?.synopsis) {
      errs.synopsis = isEn ? 'Synopsis must be at least 10 characters.' : 'Sinopsis minimal 10 karakter.';
    }
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSaveBookModal = async (e: FormEvent) => {
    e.preventDefault();
    if (!validateBookForm(Boolean(editingBook))) return;

    await runAction(
      editingBook ? editingBook.id : 'create-book',
      async () => {
        if (editingBook) {
          await updateBook(editingBook.id, formState);
        } else {
          await createBook(formState);
        }
        setBookModalOpen(false);
      },
      editingBook
        ? isEn ? 'Book updated successfully.' : 'Data buku berhasil diperbarui.'
        : isEn ? 'New book added to catalog.' : 'Buku baru berhasil ditambahkan ke katalog.'
    );
  };

  const handleConfirmDelete = async () => {
    if (!deletingBook) return;
    await runAction(
      deletingBook.id,
      async () => {
        await deleteBook(deletingBook.id);
        setDeletingBook(null);
      },
      isEn ? `Book "${deletingBook.title}" deleted.` : `Buku "${deletingBook.title}" berhasil dihapus.`
    );
  };

  const handleConfirmReject = async (e: FormEvent) => {
    e.preventDefault();
    if (!rejectDialog || isDemoMode) return;
    const note = rejectNote.trim();
    const { type, loan } = rejectDialog;
    await runAction(
      loan.id,
      async () => {
        if (type === 'borrow') {
          await rejectBorrow(loan.id, note || undefined);
        } else {
          await rejectRenewal(loan.id, note || undefined);
        }
        setRejectDialog(null);
        setRejectNote('');
      },
      type === 'borrow'
        ? isEn ? 'Loan request rejected.' : 'Pengajuan peminjaman ditolak.'
        : isEn ? 'Extension request rejected.' : 'Pengajuan perpanjangan ditolak.'
    );
  };

  const handleManualSync = async () => {
    if (isDemoMode) return;
    setFeedback(null);
    try {
      const res = await syncNow(user);
      setFeedback({
        type: 'success',
        text: isEn
          ? `Sync complete (${res.source}): ${res.addedCount} new books added.`
          : `Sinkronisasi selesai (${res.source}): ${res.addedCount} buku baru ditambahkan.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : isEn ? 'Sync failed.' : 'Gagal melakukan sinkronisasi API buku.',
      });
    }
  };

  const pageTitleMap: Record<AdminSection, string> = {
    overview: isEn ? 'Operations Overview' : 'Ringkasan Operasional',
    approvals: isEn ? 'Approvals & Returns' : 'Persetujuan & Pengembalian',
    books: isEn ? 'Browse catalog' : 'Kelola Katalog',
    'books-new': isEn ? 'Add new book' : 'Tambah Buku Baru',
    users: isEn ? 'Manage users' : 'Kelola Pengguna',
    logs: isEn ? 'Activity logs' : 'Log Aktivitas',
  };

  const renderBookFormFields = () => (
    <div className="space-y-[14px]">
      <Input
        label={isEn ? 'Book Title' : 'Judul Buku'}
        value={formState.title}
        onChange={(e) => setFormState((s) => ({ ...s, title: e.target.value }))}
        error={formErrors.title}
        required
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-[12px]">
        <Input
          label={isEn ? 'Author' : 'Penulis'}
          value={formState.author}
          onChange={(e) => setFormState((s) => ({ ...s, author: e.target.value }))}
          error={formErrors.author}
          required
        />
        <Select
          label={t('filterCategory')}
          value={formState.category}
          onChange={(e) => setFormState((s) => ({ ...s, category: e.target.value as BookCategory }))}
        >
          {BOOK_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </Select>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-[12px]">
        <Input
          label={t('isbnLabel')}
          value={formState.isbn}
          onChange={(e) => setFormState((s) => ({ ...s, isbn: e.target.value }))}
          error={formErrors.isbn}
          required
        />
        <Input
          label={t('stockCodeLabel')}
          value={formState.stockCode}
          onChange={(e) => setFormState((s) => ({ ...s, stockCode: e.target.value }))}
          error={formErrors.stockCode}
          placeholder="TEC-0102"
          required
        />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-[12px]">
        <Input
          label={t('publisherLabel')}
          value={formState.publisher}
          onChange={(e) => setFormState((s) => ({ ...s, publisher: e.target.value }))}
          error={formErrors.publisher}
          required
        />
        <Input
          label={t('yearLabel')}
          type="number"
          value={formState.publishedYear}
          onChange={(e) => setFormState((s) => ({ ...s, publishedYear: Number(e.target.value) }))}
          error={formErrors.publishedYear}
          required
        />
        <Input
          label={t('totalStockLabel')}
          type="number"
          min={editingBook ? 0 : 1}
          value={formState.totalStock}
          onChange={(e) => setFormState((s) => ({ ...s, totalStock: Number(e.target.value) }))}
          error={formErrors.totalStock}
          required
        />
      </div>
      <Textarea
        label={t('synopsisLabel')}
        value={formState.synopsis}
        onChange={(e) => setFormState((s) => ({ ...s, synopsis: e.target.value }))}
        error={formErrors.synopsis}
        placeholder={isEn ? 'Brief summary of the book...' : 'Ringkasan isi buku...'}
        required
      />
    </div>
  );

  return (
    <div className="relative z-10 min-h-screen bg-transparent text-[var(--ink)] flex flex-col lg:flex-row">
      <AdminSidebar
        activeSection={section}
        pendingCount={pendingBorrows.length + pendingRenewals.length}
        overdueCount={overdueLoans.length}
        booksCount={books.length}
        logsCount={activityLogs.length}
        onNavigate={onNavigate}
        onAddBook={openCreateModal}
        collapsed={sidebarCollapsed}
        onToggleCollapse={toggleSidebarCollapse}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Slim Workspace Top Bar (profile button contains theme & language) */}
        <header className="hidden lg:flex h-[68px] px-[32px] items-center justify-end shrink-0 border-b border-[var(--hairline-subtle)] bg-[var(--surface-elevated)]/70 backdrop-blur-md sticky top-0 z-20">
          <ProfileMenu
            user={user}
            onNavigate={onNavigate}
            onLogout={() => {
              void logout();
              onNavigate({ name: 'catalog' });
            }}
          />
        </header>

        <main className="flex-1 px-[18px] sm:px-[32px] py-[28px] pb-[calc(92px+env(safe-area-inset-bottom))] lg:pb-[40px] max-w-[1200px] w-full mx-auto space-y-[24px]">
          {isDemoMode && (
            <div className="rounded-[14px] border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-4 py-3 text-[13px] font-medium text-[var(--status-warning-text)]">
              {isEn
                ? 'Demo mode (read-only): you can browse data, while all input and change actions are disabled. Sensitive emails are hidden.'
                : 'Mode demo (hanya lihat): Anda dapat meninjau data, namun seluruh input dan tombol pengubah data dinonaktifkan. Email sensitif disensor.'}
            </div>
          )}
          {/* Title Row with Right Controls (matching reference screenshot) */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <h1 className="text-[24px] sm:text-[28px] font-semibold text-[var(--ink)] tracking-[-0.02em]">
                {pageTitleMap[section]}
              </h1>
              <button
                type="button"
                disabled={isSyncing || isDemoMode}
                onClick={() => void handleManualSync()}
                title={isEn ? 'Sync catalog now' : 'Sinkronkan katalog sekarang'}
                aria-label={isEn ? 'Sync catalog' : 'Sinkronkan katalog'}
                className="w-9 h-9 rounded-full border border-[var(--hairline-subtle)] bg-[var(--surface-elevated)] inline-flex items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--accent-link)] hover:border-[var(--accent-primary)] cursor-pointer transition-colors disabled:opacity-50"
              >
                <RefreshCw className={cn('w-4 h-4', isSyncing && 'animate-spin')} aria-hidden="true" />
              </button>
            </div>

            {(section === 'books' || section === 'books-new') && (
              <div className="flex flex-wrap items-center gap-3">
                <Button size="sm" disabled={isDemoMode} onClick={openCreateModal}>
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  {isEn ? 'Add Book' : 'Tambah Buku'}
                </Button>

                <label className="inline-flex items-center gap-2 text-[13px] text-[var(--ink-muted)]">
                  <span>{isEn ? 'Sort by' : 'Urutkan'}</span>
                  <select
                    value={bookSort}
                    onChange={(e) => {
                      setBookSort(e.target.value as BookSort);
                      setBookPagination((prev) => ({ ...prev, pageIndex: 0 }));
                    }}
                    className="h-9 px-2.5 rounded-[10px] border border-[var(--hairline-subtle)] bg-[var(--surface-elevated)] text-[13px] font-medium text-[var(--ink)] cursor-pointer"
                  >
                    <option value="az">A-Z</option>
                    <option value="za">Z-A</option>
                    <option value="stock">{isEn ? 'Most stock' : 'Stok terbanyak'}</option>
                  </select>
                </label>

                <div className="inline-flex p-0.5 rounded-[10px] border border-[var(--hairline-subtle)] bg-[var(--surface-elevated)]">
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    aria-label={isEn ? 'Grid view' : 'Tampilan grid'}
                    aria-pressed={viewMode === 'grid'}
                    className={cn(
                      'w-9 h-8 rounded-[8px] inline-flex items-center justify-center cursor-pointer transition-colors',
                      viewMode === 'grid'
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-link)]'
                        : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                    )}
                  >
                    <LayoutGrid className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    aria-label={isEn ? 'List view' : 'Tampilan daftar'}
                    aria-pressed={viewMode === 'list'}
                    className={cn(
                      'w-9 h-8 rounded-[8px] inline-flex items-center justify-center cursor-pointer transition-colors',
                      viewMode === 'list'
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-link)]'
                        : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                    )}
                  >
                    <List className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {feedback && (
            <div
              role="status"
              className={
                feedback.type === 'success'
                  ? 'p-[14px] rounded-[12px] bg-[var(--status-success-bg)] border border-[var(--status-success-border)] text-[13px] font-medium text-[var(--status-success-text)]'
                  : 'p-[14px] rounded-[12px] bg-[var(--status-danger-bg)] border border-[var(--status-danger-border)] text-[13px] font-medium text-[var(--status-danger-text)]'
              }
            >
              {feedback.text}
            </div>
          )}

          {error ? (
            <ErrorState message={error} onRetry={() => void reload()} />
          ) : isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-[18px]">
              {Array.from({ length: 6 }).map((_, idx) => (
                <Skeleton key={idx} className="h-[180px]" />
              ))}
            </div>
          ) : section === 'overview' ? (
            <div className="space-y-[26px]">
              {/* 3-Column Overview Queue Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-[18px]">
                <Card surface="white" className="p-[22px] flex flex-col justify-between gap-4">
                  <div>
                    <p className="text-[12px] font-medium uppercase tracking-wider text-[var(--ink-muted)]">
                      {isEn ? 'Pending Loans' : 'Pinjaman Menunggu'}
                    </p>
                    <p className="mt-2 font-mono text-[32px] font-semibold text-[var(--ink)] leading-none">
                      {pendingBorrows.length}
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onNavigate({ name: 'admin-loans' })}
                    className="w-full"
                  >
                    {isEn ? 'Process queue' : 'Proses antrean'}
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Button>
                </Card>

                <Card surface="white" className="p-[22px] flex flex-col justify-between gap-4">
                  <div>
                    <p className="text-[12px] font-medium uppercase tracking-wider text-[var(--ink-muted)]">
                      {isEn ? 'Extension Requests' : 'Pengajuan Perpanjangan'}
                    </p>
                    <p className="mt-2 font-mono text-[32px] font-semibold text-[var(--ink)] leading-none">
                      {pendingRenewals.length}
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onNavigate({ name: 'admin-loans' })}
                    className="w-full"
                  >
                    {isEn ? 'Review extensions' : 'Tinjau perpanjangan'}
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Button>
                </Card>

                <Card
                  surface="white"
                  className={cn(
                    'p-[22px] flex flex-col justify-between gap-4',
                    overdueLoans.length > 0 && 'border-[#DC2626] bg-[var(--status-danger-bg)]'
                  )}
                >
                  <div>
                    <p
                      className={cn(
                        'text-[12px] font-medium uppercase tracking-wider',
                        overdueLoans.length > 0
                          ? 'text-[var(--status-danger-text)]'
                          : 'text-[var(--ink-muted)]'
                      )}
                    >
                      {isEn ? 'Overdue Books' : 'Buku Terlambat'}
                    </p>
                    <p
                      className={cn(
                        'mt-2 font-mono text-[32px] font-semibold leading-none',
                        overdueLoans.length > 0
                          ? 'text-[var(--status-danger-text)]'
                          : 'text-[var(--ink)]'
                      )}
                    >
                      {overdueLoans.length}
                    </p>
                  </div>
                  <p className="text-[12px] text-[var(--ink-muted)]">
                    {overdueLoans.length > 0
                      ? isEn ? 'Requires return confirmation' : 'Memerlukan konfirmasi pengembalian'
                      : isEn ? 'No overdue loans right now' : 'Tidak ada keterlambatan saat ini'}
                  </p>
                </Card>
              </div>

              {/* Overdue Action Cards */}
              {overdueLoans.length > 0 && (
                <section className="space-y-[14px]">
                  <h2 className="text-[18px] font-semibold text-[var(--status-danger-text)] flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                    {isEn ? 'Needs immediate follow-up' : 'Perlu tindak lanjut segera'}
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-[18px]">
                    {overdueLoans.map((loan) => {
                      const book = bookMap.get(loan.bookId);
                      const daysLate = Math.abs(getDaysDelta(loan.dueDate));
                      return (
                        <Card key={loan.id} surface="white" className="p-[20px] flex flex-col justify-between gap-4 border-[var(--status-danger-border)]">
                          <div className="space-y-1.5">
                            <Badge variant="errorSolid">
                              {t('overdueLabel')} {daysLate} {t('daysUnit')}
                            </Badge>
                            <p className="font-semibold text-[15px] text-[var(--ink)] line-clamp-2">
                              {book?.title ?? '-'}
                            </p>
                            <p className="text-[13px] text-[var(--ink-muted)]">
                              {loan.userName} · <span className="font-mono">{loan.memberCode}</span>
                            </p>
                            <p className="font-mono text-[12px] text-[var(--status-danger-text)]">
                              {t('dueDate')}: {formatDateID(loan.dueDate)}
                            </p>
                          </div>
                          <Button
                            size="sm"
                            disabled={busyId === loan.id || isDemoMode}
                            onClick={() =>
                              void runAction(
                                loan.id,
                                () => markReturned(loan.id),
                                isEn ? 'Marked as returned (+1 stock).' : 'Buku ditandai dikembalikan (+1 stok).'
                              )
                            }
                            className="w-full"
                          >
                            <RotateCcw className="w-4 h-4" aria-hidden="true" />
                            {isEn ? 'Mark Returned' : 'Tandai Dikembalikan'}
                          </Button>
                        </Card>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Sync Summary Strip */}
              <Card surface="white" className="p-[20px] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-[15px] font-semibold text-[var(--ink)]">
                    {isEn ? 'Catalog Sync Status' : 'Status Sinkronisasi Katalog'}
                  </h2>
                  <p className="text-[13px] text-[var(--ink-muted)]">
                    {syncSettings.lastSource} ·{' '}
                    <span className="font-mono text-[var(--ink)]">
                      {syncSettings.lastSyncedAt
                        ? formatDateID(syncSettings.lastSyncedAt)
                        : isEn ? 'Never synced' : 'Belum pernah'}
                    </span>
                  </p>
                </div>
                <span className="font-mono text-[13px] text-[var(--ink-secondary)]">
                  +{syncSettings.lastAddedCount} {isEn ? 'titles' : 'judul'}
                </span>
              </Card>
            </div>
          ) : section === 'books' || section === 'books-new' ? (
            <div className="space-y-[22px]">
              {/* Full-Width Clean Search Bar (matching reference screenshot) */}
              <div className="relative">
                <Search
                  className="w-4 h-4 text-[var(--ink-muted)] absolute left-[18px] top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={bookSearch}
                  onChange={(e) => {
                    setBookSearch(e.target.value);
                    setBookPagination((prev) => ({ ...prev, pageIndex: 0 }));
                  }}
                  placeholder={
                    isEn
                      ? 'Search by title, author, ISBN, or stock code...'
                      : 'Cari judul buku, penulis, ISBN, atau kode stok...'
                  }
                  className="w-full min-h-[50px] pl-[46px] pr-[18px] rounded-[14px] bg-[var(--surface-elevated)] border border-[var(--hairline-subtle)] shadow-[var(--shadow-subtle)] text-[14px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-focus)] focus:outline-none focus:ring-3 focus:ring-[var(--accent-focus)]/15 transition-all"
                />
              </div>

              {filteredBooks.length === 0 ? (
                <EmptyState
                  title={t('emptyCatalogTitle')}
                  description={t('emptyCatalogDesc')}
                  actionLabel={t('filterReset')}
                  onAction={() => setBookSearch('')}
                />
              ) : viewMode === 'grid' ? (
                <>
                  <div className="flex items-center justify-between">
                    <h2 className="text-[17px] font-semibold text-[var(--ink)]">
                      {isEn ? 'Catalog directory' : 'Daftar koleksi'}{' '}
                      <span className="font-mono text-[14px] font-normal text-[var(--ink-muted)]">
                        ({filteredBooks.length})
                      </span>
                    </h2>
                  </div>

                  {/* 3-Column Card Grid matching reference screenshot */}
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-[18px]">
                    {paginatedBooks.map((book) => (
                      <Card
                        key={book.id}
                        surface="white"
                        className="p-[20px] flex flex-col justify-between gap-[16px] shadow-[var(--shadow-subtle)] hover:border-[var(--hairline)] transition-colors"
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="w-14 shrink-0">
                              <BookCover book={book} className="rounded-[10px]" />
                            </div>
                            <Badge variant={book.availableStock > 0 ? 'success' : 'error'}>
                              {book.availableStock > 0
                                ? `${t('availableStockPrefix')} ${book.availableStock}`
                                : t('outOfStock')}
                            </Badge>
                          </div>

                          <div>
                            <h3 className="text-[15px] font-semibold text-[var(--ink)] leading-snug line-clamp-1">
                              {book.title}{' '}
                            </h3>
                            <p className="mt-0.5 text-[12px] text-[var(--ink-muted)] line-clamp-1">
                              {book.author} · <span className="font-mono">{book.stockCode}</span>
                            </p>
                            <p className="mt-1 text-[12px] text-[var(--ink-secondary)]">
                              {book.category} ·{' '}
                              <span className="font-mono">
                                {book.availableStock}/{book.totalStock}
                              </span>{' '}
                              {t('copiesUnit')}
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[var(--hairline-subtle)]">
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={isDemoMode}
                            onClick={() => openEditModal(book)}
                            className="w-full bg-[var(--accent-soft)] text-[var(--accent-link)] border-transparent hover:brightness-95"
                          >
                            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                            {isEn ? 'Edit' : 'Ubah'}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={isDemoMode}
                            onClick={() => setDeletingBook(book)}
                            className="w-full text-[var(--status-danger-text)] hover:border-[#DC2626]"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            {isEn ? 'Delete' : 'Hapus'}
                          </Button>
                        </div>
                      </Card>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  {/* Desktop Table */}
                  <Card surface="white" className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse text-[13px] min-w-[680px]">
                      <thead>
                        <tr className="border-b border-[var(--hairline-subtle)] bg-[var(--canvas-parchment)] text-[var(--ink-muted)]">
                          <th className="py-3 px-4 font-medium">{isEn ? 'Title & Author' : 'Judul & Penulis'}</th>
                          <th className="py-3 px-4 font-medium">{isEn ? 'Code / ISBN' : 'Kode / ISBN'}</th>
                          <th className="py-3 px-4 font-medium">{t('filterCategory')}</th>
                          <th className="py-3 px-4 font-medium">{isEn ? 'Stock' : 'Stok'}</th>
                          <th className="py-3 px-4 font-medium text-right">{isEn ? 'Actions' : 'Aksi'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--hairline-subtle)]">
                        {paginatedBooks.map((book) => (
                          <tr key={book.id} className="hover:bg-[var(--canvas-parchment)]/60 transition-colors">
                            <td className="py-3 px-4">
                              <p className="font-medium text-[var(--ink)]">{book.title}</p>
                              <p className="text-[12px] text-[var(--ink-muted)]">{book.author}</p>
                            </td>
                            <td className="py-3 px-4 font-mono text-[12px] text-[var(--ink-secondary)]">
                              <div>{book.stockCode}</div>
                              <div className="text-[var(--ink-muted)]">{book.isbn}</div>
                            </td>
                            <td className="py-3 px-4">
                              <Badge variant="neutral">{book.category}</Badge>
                            </td>
                            <td className="py-3 px-4 font-mono">
                              <span
                                className={
                                  book.availableStock > 0
                                    ? 'text-[var(--status-success-text)] font-medium'
                                    : 'text-[var(--status-danger-text)] font-medium'
                                }
                              >
                                {book.availableStock}
                              </span>
                              <span className="text-[var(--ink-muted)]">/{book.totalStock}</span>
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex justify-end gap-1.5">
                                <Button variant="outline" size="sm" disabled={isDemoMode} onClick={() => openEditModal(book)}>
                                  <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                                  {isEn ? 'Edit' : 'Ubah'}
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  disabled={isDemoMode}
                                  onClick={() => setDeletingBook(book)}
                                  aria-label={`${isEn ? 'Delete' : 'Hapus'} ${book.title}`}
                                  className="text-[var(--status-danger-text)] hover:bg-[var(--status-danger-bg)]"
                                >
                                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </Card>

                  {/* Mobile Expandable Accordion Table */}
                  <div className="md:hidden">
                    <MobileDataList
                      actionLabel={isEn ? 'Action' : 'Aksi'}
                      rows={paginatedBooks.map((book) => ({
                        id: book.id,
                        primaryLabel: isEn ? 'Title' : 'Judul',
                        primaryValue: book.title,
                        fields: [
                          { label: isEn ? 'Author' : 'Penulis', value: book.author },
                          { label: isEn ? 'Code' : 'Kode', value: <span className="font-mono">{book.stockCode}</span> },
                          { label: t('filterCategory'), value: <Badge variant="neutral">{book.category}</Badge> },
                          {
                            label: isEn ? 'Stock' : 'Stok',
                            value: (
                              <span className="font-mono">
                                <strong className={book.availableStock > 0 ? 'text-[var(--status-success-text)]' : 'text-[var(--status-danger-text)]'}>
                                  {book.availableStock}
                                </strong>
                                /{book.totalStock}
                              </span>
                            ),
                          },
                        ],
                        actions: (
                          <>
                            <Button
                              variant="destructive"
                              size="icon"
                              disabled={isDemoMode}
                              onClick={() => setDeletingBook(book)}
                              aria-label={`${isEn ? 'Delete' : 'Hapus'} ${book.title}`}
                              className="min-w-[40px] min-h-[40px]"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </Button>
                            <Button
                              variant="outline"
                              size="icon"
                              disabled={isDemoMode}
                              onClick={() => openEditModal(book)}
                              aria-label={`${isEn ? 'Edit' : 'Ubah'} ${book.title}`}
                              className="min-w-[40px] min-h-[40px] text-[var(--accent-link)] border-[var(--accent-border)] bg-[var(--accent-soft)]"
                            >
                              <Edit3 className="w-4 h-4" aria-hidden="true" />
                            </Button>
                          </>
                        ),
                      }))}
                    />
                  </div>
                </>
              )}

              <PaginationControls
                pageIndex={bookTable.getState().pagination.pageIndex}
                pageCount={bookTable.getPageCount()}
                totalItems={filteredBooks.length}
                pageSize={bookPagination.pageSize}
                pageSizeOptions={[9, 18, 27, 45]}
                canPrevious={bookTable.getCanPreviousPage()}
                canNext={bookTable.getCanNextPage()}
                onPrevious={() => bookTable.previousPage()}
                onNext={() => bookTable.nextPage()}
                onPageIndexChange={(nextIndex) =>
                  setBookPagination((prev) => ({ ...prev, pageIndex: nextIndex }))
                }
                onPageSizeChange={(nextSize) =>
                  setBookPagination({ pageIndex: 0, pageSize: nextSize })
                }
              />
            </div>
          ) : section === 'approvals' ? (
            <div className="space-y-[28px]">
              <Card surface="white" className="p-[18px] sm:p-[20px]">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const parsed = Number.parseInt(fineInput, 10);
                    if (!Number.isFinite(parsed) || parsed < 0) return;
                    setSavingFine(true);
                    try {
                      const saved = await updateFinePerDay(parsed);
                      setFinePerDay(saved);
                      setFineInput(String(saved));
                      setFeedback({
                        type: 'success',
                        text: isEn
                          ? `Late fee updated to Rp${saved.toLocaleString('id-ID')}/day.`
                          : `Denda keterlambatan diperbarui ke Rp${saved.toLocaleString('id-ID')}/hari.`,
                      });
                    } catch (err) {
                      setFeedback({
                        type: 'error',
                        text: err instanceof Error ? err.message : isEn ? 'Failed to save fine rate.' : 'Gagal menyimpan nominal denda.',
                      });
                    } finally {
                      setSavingFine(false);
                    }
                  }}
                  className="flex flex-col sm:flex-row sm:items-end justify-between gap-4"
                >
                  <div className="space-y-1">
                    <label
                      htmlFor="admin-fine-input"
                      className="text-[14px] font-semibold text-[var(--ink)] block"
                    >
                      {isEn ? 'Late Fee per Day (IDR)' : 'Denda Keterlambatan per Hari (Rp)'}
                    </label>
                    <p className="text-[12px] text-[var(--ink-muted)]">
                      {isEn
                        ? `Current active rate: Rp${finePerDay.toLocaleString('id-ID')} / overdue day.`
                        : `Tarif aktif saat ini: Rp${finePerDay.toLocaleString('id-ID')} / hari terlambat.`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Input
                      id="admin-fine-input"
                      type="number"
                      min={0}
                      step={500}
                      disabled={isDemoMode}
                      value={fineInput}
                      onChange={(e) => setFineInput(e.target.value)}
                      className="w-[140px] font-mono"
                    />
                    <Button type="submit" size="sm" disabled={savingFine || isDemoMode}>
                      {savingFine ? (isEn ? 'Saving...' : 'Menyimpan...') : isEn ? 'Save' : 'Simpan'}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => void exportLoansToCsv(loans, bookMap, finePerDay, isEn)}
                      title={isEn ? 'Export Excel Report' : 'Export Laporan Excel'}
                      aria-label={isEn ? 'Export Excel Report' : 'Export Laporan Excel'}
                      className="min-w-[40px] min-h-[40px] shrink-0"
                    >
                      <Download className="w-4 h-4" aria-hidden="true" />
                    </Button>
                  </div>
                </form>
              </Card>

              <section className="space-y-[12px]">
                <h2 className="text-[17px] font-semibold text-[var(--ink)]">
                  {isEn ? `Loan Approvals (${pendingBorrows.length})` : `Persetujuan Peminjaman (${pendingBorrows.length})`}
                </h2>
                {pendingBorrows.length === 0 ? (
                  <EmptyState
                    title={isEn ? 'No pending loans' : 'Tidak ada antrean peminjaman'}
                    description={isEn ? 'All new loan requests have been processed.' : 'Semua pengajuan peminjaman baru telah diproses.'}
                  />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-[18px]">
                    {pendingBorrows.map((loan) => {
                      const book = bookMap.get(loan.bookId);
                      return (
                        <Card key={loan.id} surface="white" className="p-[20px] flex flex-col justify-between gap-4">
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <LoanStatusBadge loan={loan} />
                              <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                                {formatDateID(loan.requestedAt)}
                              </span>
                            </div>
                            <p className="font-semibold text-[15px] text-[var(--ink)] line-clamp-2">
                              {book?.title ?? '-'}
                            </p>
                            <p className="text-[13px] text-[var(--ink-muted)]">
                              {loan.userName} · <span className="font-mono">{loan.memberCode}</span>
                            </p>
                            <p className="text-[12px] text-[var(--ink-secondary)]">
                              {isEn ? 'Stock left' : 'Stok tersisa'}:{' '}
                              <span className="font-mono font-semibold">{book?.availableStock ?? 0}</span>
                            </p>
                          </div>
                          <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[var(--hairline-subtle)]">
                            <Button
                              size="sm"
                              disabled={busyId === loan.id || isDemoMode}
                              onClick={() =>
                                void runAction(
                                  loan.id,
                                  () => approveBorrow(loan.id),
                                  isEn ? 'Loan approved (-1 stock).' : 'Peminjaman disetujui (-1 stok).'
                                )
                              }
                            >
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              {isEn ? 'Approve' : 'Setujui'}
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={busyId === loan.id || isDemoMode}
                              onClick={() => {
                                setRejectNote('');
                                setRejectDialog({ type: 'borrow', loan });
                              }}
                            >
                              <X className="w-3.5 h-3.5" aria-hidden="true" />
                              {isEn ? 'Reject' : 'Tolak'}
                            </Button>
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </section>

              <section className="space-y-[12px]">
                <h2 className="text-[17px] font-semibold text-[var(--ink)]">
                  {isEn ? `Extension Approvals (${pendingRenewals.length})` : `Persetujuan Perpanjangan (${pendingRenewals.length})`}
                </h2>
                {pendingRenewals.length === 0 ? (
                  <EmptyState
                    title={isEn ? 'No extension requests' : 'Tidak ada antrean perpanjangan'}
                    description={isEn ? 'No members are waiting for an extension.' : 'Belum ada pengajuan perpanjangan.'}
                  />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-[18px]">
                    {pendingRenewals.map((loan) => {
                      const book = bookMap.get(loan.bookId);
                      return (
                        <Card key={loan.id} surface="white" className="p-[20px] flex flex-col justify-between gap-4">
                          <div className="space-y-1.5">
                            <LoanStatusBadge loan={loan} />
                            <p className="font-semibold text-[15px] text-[var(--ink)] line-clamp-2">
                              {book?.title ?? '-'}
                            </p>
                            <p className="text-[13px] text-[var(--ink-muted)]">{loan.userName}</p>
                            <p className="text-[12px] font-mono text-[var(--ink-secondary)]">
                              {t('dueDate')}: {formatDateID(loan.dueDate)}
                            </p>
                          </div>
                          <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[var(--hairline-subtle)]">
                            <Button
                              size="sm"
                              disabled={busyId === loan.id || isDemoMode}
                              onClick={() =>
                                void runAction(
                                  loan.id,
                                  () => approveRenewal(loan.id),
                                  isEn ? 'Extension (+7 days) approved.' : 'Perpanjangan +7 hari disetujui.'
                                )
                              }
                            >
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              +7 {t('daysUnit')}
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={busyId === loan.id || isDemoMode}
                              onClick={() => {
                                setRejectNote('');
                                setRejectDialog({ type: 'renewal', loan });
                              }}
                            >
                              <X className="w-3.5 h-3.5" aria-hidden="true" />
                              {isEn ? 'Reject' : 'Tolak'}
                            </Button>
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </section>

              <section className="space-y-[12px]">
                <h2 className="text-[17px] font-semibold text-[var(--ink)]">
                  {isEn ? `Active Loans (${activeLoans.length})` : `Pinjaman Aktif (${activeLoans.length})`}
                </h2>
                {activeLoans.length === 0 ? (
                  <EmptyState
                    title={isEn ? 'No active loans' : 'Tidak ada pinjaman aktif'}
                    description={isEn ? 'All books are currently in the library.' : 'Saat ini seluruh buku berada di perpustakaan.'}
                  />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-[18px]">
                    {activeLoans.map((loan) => {
                      const book = bookMap.get(loan.bookId);
                      const overdue = isLoanOverdue(loan);
                      return (
                        <Card
                          key={loan.id}
                          surface="white"
                          className={cn(
                            'p-[20px] flex flex-col justify-between gap-4',
                            overdue && 'border-[#DC2626] bg-[var(--status-danger-bg)]'
                          )}
                        >
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <LoanStatusBadge loan={loan} />
                              {loan.extensionCount > 0 && <Badge variant="neutral">{t('extendedBadge')}</Badge>}
                            </div>
                            <p className="font-semibold text-[15px] text-[var(--ink)] line-clamp-2">
                              {book?.title ?? '-'}
                            </p>
                            <p className="text-[13px] text-[var(--ink-muted)]">
                              {loan.userName} · <span className="font-mono">{loan.memberCode}</span>
                            </p>
                            <p
                              className={cn(
                                'text-[12px] font-mono',
                                overdue ? 'text-[var(--status-danger-text)] font-semibold' : 'text-[var(--ink-secondary)]'
                              )}
                            >
                              {t('dueDate')}: {formatDateID(loan.dueDate)}
                            </p>
                            {overdue && (
                              <p className="text-[12px] font-semibold text-[var(--status-danger-text)]">
                                {isEn ? 'Estimated fine' : 'Estimasi denda'}:{' '}
                                <span className="font-mono">
                                  Rp{(Math.max(1, Math.abs(Math.round((Date.now() - new Date(loan.dueDate ?? '').getTime()) / (1000 * 60 * 60 * 24)))) * finePerDay).toLocaleString('id-ID')}
                                </span>
                              </p>
                            )}
                          </div>
                          <Button
                            variant="dark"
                            size="sm"
                            disabled={busyId === loan.id || isDemoMode}
                            onClick={() =>
                              void runAction(
                                loan.id,
                                () => markReturned(loan.id),
                                isEn ? 'Marked as returned (+1 stock).' : 'Buku ditandai dikembalikan (+1 stok).'
                              )
                            }
                            className="w-full"
                          >
                            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                            {isEn ? 'Mark Returned' : 'Tandai Dikembalikan'}
                          </Button>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </section>

              {returnedLoans.length > 0 && (
                <section className="space-y-[12px]">
                  <h2 className="text-[16px] font-semibold text-[var(--ink)]">
                    {isEn ? `Recent History (${returnedLoans.length})` : `Riwayat Terakhir (${returnedLoans.length})`}
                  </h2>
                  <Card surface="white" className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse text-[13px]">
                      <thead>
                        <tr className="border-b border-[var(--hairline-subtle)] bg-[var(--canvas-parchment)] text-[var(--ink-muted)]">
                          <th className="py-3 px-4 font-medium">{isEn ? 'Book' : 'Buku'}</th>
                          <th className="py-3 px-4 font-medium">{isEn ? 'Member' : 'Anggota'}</th>
                          <th className="py-3 px-4 font-medium">Status</th>
                          <th className="py-3 px-4 font-medium">{isEn ? 'Date' : 'Tanggal'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--hairline-subtle)]">
                        {returnedLoans
                          .slice(historyPageIndex * historyPageSize, (historyPageIndex + 1) * historyPageSize)
                          .map((loan) => (
                          <tr key={loan.id}>
                            <td className="py-3 px-4 font-medium text-[var(--ink)]">
                              {bookMap.get(loan.bookId)?.title ?? '-'}
                            </td>
                            <td className="py-3 px-4 text-[var(--ink-secondary)]">{loan.userName}</td>
                            <td className="py-3 px-4">
                              <LoanStatusBadge loan={loan} showOverdueDays={false} />
                            </td>
                            <td className="py-3 px-4 font-mono text-[var(--ink-muted)]">
                              {formatDateID(loan.returnedAt ?? loan.requestedAt)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </Card>

                  <div className="md:hidden space-y-[10px]">
                    {returnedLoans
                      .slice(historyPageIndex * historyPageSize, (historyPageIndex + 1) * historyPageSize)
                      .map((loan) => (
                      <Card key={loan.id} surface="white" className="p-[14px] space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-[14px] font-semibold text-[var(--ink)] leading-snug">
                            {bookMap.get(loan.bookId)?.title ?? '-'}
                          </p>
                          <LoanStatusBadge loan={loan} showOverdueDays={false} />
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[12px] text-[var(--ink-muted)]">
                          <span className="truncate">{loan.userName}</span>
                          <span className="font-mono shrink-0">
                            {formatDateID(loan.returnedAt ?? loan.requestedAt)}
                          </span>
                        </div>
                      </Card>
                    ))}
                  </div>

                  {returnedLoans.length > historyPageSize && (
                    <PaginationControls
                      pageIndex={historyPageIndex}
                      pageCount={Math.max(1, Math.ceil(returnedLoans.length / historyPageSize))}
                      totalItems={returnedLoans.length}
                      pageSize={historyPageSize}
                      pageSizeOptions={[10, 20, 50]}
                      canPrevious={historyPageIndex > 0}
                      canNext={(historyPageIndex + 1) * historyPageSize < returnedLoans.length}
                      onPrevious={() => setHistoryPageIndex((p) => Math.max(0, p - 1))}
                      onNext={() =>
                        setHistoryPageIndex((p) =>
                          (p + 1) * historyPageSize < returnedLoans.length ? p + 1 : p
                        )
                      }
                      onPageIndexChange={setHistoryPageIndex}
                      onPageSizeChange={(nextSize) => {
                        setHistoryPageSize(nextSize);
                        setHistoryPageIndex(0);
                      }}
                    />
                  )}
                </section>
              )}
            </div>
          ) : section === 'users' ? (
            <UserManagementSection />
          ) : (
            <ActivityLogsSection />
          )}
        </main>
      </div>

      <Dialog
        open={bookModalOpen}
        onClose={() => setBookModalOpen(false)}
        title={editingBook ? (isEn ? 'Edit Book' : 'Ubah Data Buku') : isEn ? 'Add Book' : 'Tambah Buku Baru'}
        description={
          isEn
            ? 'Verify bibliographic information and total stock.'
            : 'Pastikan informasi bibliografi dan stok total sudah sesuai.'
        }
      >
        <form onSubmit={handleSaveBookModal} noValidate className="space-y-[18px]">
          <fieldset disabled={isDemoMode} className="space-y-[18px]">
            {renderBookFormFields()}
          </fieldset>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setBookModalOpen(false)}>
              {isEn ? 'Cancel' : 'Batal'}
            </Button>
            <Button type="submit" disabled={busyId === (editingBook?.id ?? 'create-book') || isDemoMode}>
              {busyId
                ? isEn ? 'Saving...' : 'Menyimpan...'
                : editingBook
                  ? isEn ? 'Save Changes' : 'Simpan Perubahan'
                  : isEn ? 'Add Book' : 'Tambah Buku'}
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={Boolean(deletingBook)}
        onClose={() => setDeletingBook(null)}
        centered
        title={isEn ? 'Delete Book' : 'Hapus Buku'}
        description={
          isEn
            ? 'This permanently removes the book from the catalog.'
            : 'Tindakan ini akan menghapus buku dari katalog secara permanen.'
        }
      >
        <div className="space-y-[18px]">
          <p className="text-[14px] text-[var(--ink-secondary)]">
            {isEn ? 'Are you sure you want to delete' : 'Apakah Anda yakin ingin menghapus'}{' '}
            <strong className="text-[var(--ink)]">{deletingBook?.title}</strong>?
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeletingBook(null)}>
              {isEn ? 'Cancel' : 'Batal'}
            </Button>
            <Button
              variant="destructive"
              disabled={busyId === deletingBook?.id || isDemoMode}
              onClick={() => void handleConfirmDelete()}
            >
              {busyId === deletingBook?.id
                ? isEn ? 'Deleting...' : 'Menghapus...'
                : isEn ? 'Delete Book' : 'Hapus Buku'}
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog
        open={Boolean(rejectDialog)}
        onClose={() => setRejectDialog(null)}
        centered
        title={
          rejectDialog?.type === 'borrow'
            ? isEn ? 'Reject Loan Request' : 'Tolak Pengajuan Peminjaman'
            : isEn ? 'Reject Extension Request' : 'Tolak Pengajuan Perpanjangan'
        }
        description={isEn ? 'Add an optional note for the member.' : 'Tambahkan catatan opsional untuk anggota.'}
      >
        <form onSubmit={handleConfirmReject} className="space-y-[16px]">
          <Textarea
            label={isEn ? 'Admin Note (Optional)' : 'Catatan Admin (Opsional)'}
            value={rejectNote}
            onChange={(e) => setRejectNote(e.target.value)}
            placeholder={
              isEn
                ? 'Example: Book is scheduled for maintenance.'
                : 'Contoh: Buku sedang dijadwalkan untuk perawatan atau perbaikan.'
            }
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRejectDialog(null)}>
              {isEn ? 'Cancel' : 'Batal'}
            </Button>
            <Button
              type="submit"
              variant="destructive"
              disabled={busyId === rejectDialog?.loan.id || isDemoMode}
            >
              {busyId === rejectDialog?.loan.id
                ? isEn ? 'Processing...' : 'Memproses...'
                : isEn ? 'Confirm Rejection' : 'Konfirmasi Penolakan'}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
