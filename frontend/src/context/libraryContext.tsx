import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { isDemoAccountEmail } from '@/lib/constants';
import type { ActivityLog, Book, BookFormInput, Loan, SyncSettings, User } from '@/types/library';
import { libraryService } from '@/services/libraryService';
import { activityLogService } from '@/services/activityLogService';
import {
  getSyncSettings,
  shouldAutoSync,
  syncPublicBooks,
} from '@/services/bookSyncService';
import { supabase } from '@/lib/supabase';

interface LibraryContextValue {
  books: Book[];
  loans: Loan[];
  activityLogs: ActivityLog[];
  syncSettings: SyncSettings;
  isSyncing: boolean;
  isLoading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  refreshLogs: () => void;
  syncNow: (actor?: User | null) => Promise<{ addedCount: number; source: string }>;
  requestBorrow: (bookId: string, user: User) => Promise<void>;
  requestRenewal: (loanId: string, userId: string) => Promise<void>;
  approveBorrow: (loanId: string) => Promise<void>;
  rejectBorrow: (loanId: string, reason?: string) => Promise<void>;
  approveRenewal: (loanId: string) => Promise<void>;
  rejectRenewal: (loanId: string, reason?: string) => Promise<void>;
  markReturned: (loanId: string) => Promise<void>;
  createBook: (input: BookFormInput) => Promise<void>;
  updateBook: (bookId: string, input: BookFormInput) => Promise<void>;
  deleteBook: (bookId: string) => Promise<void>;
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

export function LibraryProvider({ children }: { children: ReactNode }) {
  const [books, setBooks] = useState<Book[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [syncSettings, setSyncSettings] = useState<SyncSettings>({
    lastSyncedAt: null,
    lastAddedCount: 0,
    lastSource: 'Belum pernah disinkronkan',
  });
  const [isSyncing, setIsSyncing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const hasLoadedRef = useRef(false);
  const [error, setError] = useState<string | null>(null);

  const refreshLogs = useCallback(() => {
    void activityLogService.getLogs().then(setActivityLogs);
  }, []);

  const syncNow = useCallback(
    async (actor?: User | null, currentBooks?: Book[]) => {
      if (isDemoAccountEmail(actor?.email)) {
        throw new Error('Akun demo hanya memiliki akses lihat (read-only).');
      }
      setIsSyncing(true);
      try {
        const baseBooks = currentBooks ?? books;
        const result = await syncPublicBooks(baseBooks);
        if (result.addedBooks.length > 0) {
          if (supabase) {
            await supabase.from('books').insert(
              result.addedBooks.map((b) => ({
                id: b.id,
                title: b.title,
                author: b.author,
                isbn: b.isbn,
                stock_code: b.stockCode,
                publisher: b.publisher,
                published_year: b.publishedYear,
                category: b.category,
                synopsis: b.synopsis,
                cover_accent: b.coverAccent,
                cover_pattern: b.coverPattern,
                total_stock: b.totalStock,
                available_stock: b.availableStock,
                created_at: b.createdAt,
                updated_at: b.updatedAt,
              }))
            );
          }
          const merged = [...result.addedBooks, ...baseBooks];
          setBooks(merged);
        }
        setSyncSettings(result.settings);
        const nextLogs = await activityLogService.appendLog({
          actorName: actor ? actor.name : 'Sistem Auto-Sync',
          actorEmail: actor ? actor.email : 'system@pustakaflow.id',
          actorRole: actor ? actor.role : 'SYSTEM',
          category: 'SYSTEM',
          action: actor ? 'Sinkronisasi Manual API Buku' : 'Sinkronisasi Otomatis 24 Jam',
          target: result.source,
          details: `${result.addedBooks.length} buku baru ditambahkan ke katalog`,
        });
        setActivityLogs(nextLogs);
        return { addedCount: result.addedBooks.length, source: result.source };
      } finally {
        setIsSyncing(false);
      }
    },
    [books]
  );

  const reload = useCallback(async () => {
    if (!hasLoadedRef.current) {
      setIsLoading(true);
    }
    setError(null);
    try {
      const [data, logs, settings] = await Promise.all([
        libraryService.fetchAll(),
        activityLogService.getLogs(),
        getSyncSettings(),
      ]);
      setBooks(data.books);
      setLoans(data.loans);
      setActivityLogs(logs);
      setSyncSettings(settings);
      if (await shouldAutoSync()) {
        syncNow(null, data.books).catch(() => {
          // Ignore background sync failure if offline
        });
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memuat data perpustakaan. Silakan coba lagi.'
      );
    } finally {
      hasLoadedRef.current = true;
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const requestBorrow = async (bookId: string, user: User) => {
    const created = await libraryService.requestBorrow(bookId, user);
    setLoans((prev) => [created, ...prev]);
    const book = books.find((b) => b.id === bookId);
    setActivityLogs(
      await activityLogService.appendLog({
        actorName: user.name,
        actorEmail: user.email,
        actorRole: user.role,
        category: 'LOAN',
        action: 'Pengajuan Peminjaman',
        target: book?.title ?? bookId,
        details: `Diajukan oleh ${user.name} (${user.memberCode})`,
      })
    );
  };

  const requestRenewal = async (loanId: string, userId: string) => {
    const updated = await libraryService.requestRenewal(loanId, userId);
    setLoans((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
    const book = books.find((b) => b.id === updated.bookId);
    setActivityLogs(
      await activityLogService.appendLog({
        actorName: updated.userName,
        actorEmail: updated.memberCode,
        actorRole: 'MEMBER',
        category: 'LOAN',
        action: 'Pengajuan Perpanjangan (+7 Hari)',
        target: book?.title ?? updated.bookId,
        details: 'Menunggu persetujuan pustakawan',
      })
    );
  };

  const approveBorrow = async (loanId: string) => {
    const result = await libraryService.approveBorrow(loanId);
    setBooks(result.books);
    setLoans(result.loans);
    const loan = result.loans.find((l) => l.id === loanId);
    const book = result.books.find((b) => b.id === loan?.bookId);
    setActivityLogs(
      await activityLogService.appendLog({
        actorName: 'Pustakawan',
        actorEmail: 'admin@pustakaflow.id',
        actorRole: 'ADMIN',
        category: 'LOAN',
        action: 'Setujui Peminjaman',
        target: book?.title ?? loanId,
        details: `Disetujui untuk ${loan?.userName ?? 'Anggota'}`,
      })
    );
  };

  const rejectBorrow = async (loanId: string, reason?: string) => {
    const nextLoans = await libraryService.rejectBorrow(loanId, reason);
    setLoans(nextLoans);
    const loan = nextLoans.find((l) => l.id === loanId);
    const book = books.find((b) => b.id === loan?.bookId);
    setActivityLogs(
      await activityLogService.appendLog({
        actorName: 'Pustakawan',
        actorEmail: 'admin@pustakaflow.id',
        actorRole: 'ADMIN',
        category: 'LOAN',
        action: 'Tolak Peminjaman',
        target: book?.title ?? loanId,
        details: reason ?? 'Ditolak oleh pustakawan',
      })
    );
  };

  const approveRenewal = async (loanId: string) => {
    const nextLoans = await libraryService.approveRenewal(loanId);
    setLoans(nextLoans);
    const loan = nextLoans.find((l) => l.id === loanId);
    const book = books.find((b) => b.id === loan?.bookId);
    setActivityLogs(
      await activityLogService.appendLog({
        actorName: 'Pustakawan',
        actorEmail: 'admin@pustakaflow.id',
        actorRole: 'ADMIN',
        category: 'LOAN',
        action: 'Setujui Perpanjangan (+7 Hari)',
        target: book?.title ?? loanId,
        details: `Diperpanjang untuk ${loan?.userName ?? 'Anggota'}`,
      })
    );
  };

  const rejectRenewal = async (loanId: string, reason?: string) => {
    const nextLoans = await libraryService.rejectRenewal(loanId, reason);
    setLoans(nextLoans);
    const loan = nextLoans.find((l) => l.id === loanId);
    const book = books.find((b) => b.id === loan?.bookId);
    setActivityLogs(
      await activityLogService.appendLog({
        actorName: 'Pustakawan',
        actorEmail: 'admin@pustakaflow.id',
        actorRole: 'ADMIN',
        category: 'LOAN',
        action: 'Tolak Perpanjangan',
        target: book?.title ?? loanId,
        details: reason ?? 'Perpanjangan ditolak',
      })
    );
  };

  const markReturned = async (loanId: string) => {
    const result = await libraryService.markReturned(loanId);
    setBooks(result.books);
    setLoans(result.loans);
    const loan = result.loans.find((l) => l.id === loanId);
    const book = result.books.find((b) => b.id === loan?.bookId);
    setActivityLogs(
      await activityLogService.appendLog({
        actorName: 'Pustakawan',
        actorEmail: 'admin@pustakaflow.id',
        actorRole: 'ADMIN',
        category: 'LOAN',
        action: 'Tandai Buku Dikembalikan',
        target: book?.title ?? loanId,
        details: `Dikembalikan oleh ${loan?.userName ?? 'Anggota'} (+1 stok)`,
      })
    );
  };

  const createBook = async (input: BookFormInput) => {
    const nextBooks = await libraryService.createBook(input);
    setBooks(nextBooks);
    setActivityLogs(
      await activityLogService.appendLog({
        actorName: 'Pustakawan',
        actorEmail: 'admin@pustakaflow.id',
        actorRole: 'ADMIN',
        category: 'BOOK',
        action: 'Tambah Buku Baru',
        target: input.title,
        details: `ISBN ${input.isbn}, stok awal ${input.totalStock}`,
      })
    );
  };

  const updateBook = async (bookId: string, input: BookFormInput) => {
    const nextBooks = await libraryService.updateBook(bookId, input);
    setBooks(nextBooks);
    setActivityLogs(
      await activityLogService.appendLog({
        actorName: 'Pustakawan',
        actorEmail: 'admin@pustakaflow.id',
        actorRole: 'ADMIN',
        category: 'BOOK',
        action: 'Perbarui Data Buku',
        target: input.title,
        details: `Stok total ${input.totalStock}, kategori ${input.category}`,
      })
    );
  };

  const deleteBook = async (bookId: string) => {
    const targetBook = books.find((b) => b.id === bookId);
    const nextBooks = await libraryService.deleteBook(bookId);
    setBooks(nextBooks);
    setActivityLogs(
      await activityLogService.appendLog({
        actorName: 'Pustakawan',
        actorEmail: 'admin@pustakaflow.id',
        actorRole: 'ADMIN',
        category: 'BOOK',
        action: 'Hapus Buku',
        target: targetBook?.title ?? bookId,
        details: 'Buku dihapus dari katalog perpustakaan',
      })
    );
  };

  return (
    <LibraryContext.Provider
      value={{
        books,
        loans,
        activityLogs,
        syncSettings,
        isSyncing,
        isLoading,
        error,
        reload,
        refreshLogs,
        syncNow,
        requestBorrow,
        requestRenewal,
        approveBorrow,
        rejectBorrow,
        approveRenewal,
        rejectRenewal,
        markReturned,
        createBook,
        updateBook,
        deleteBook,
      }}
    >
      {children}
    </LibraryContext.Provider>
  );
}

export function useLibrary() {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error('useLibrary harus digunakan di dalam LibraryProvider');
  return ctx;
}
