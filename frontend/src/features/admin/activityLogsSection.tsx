import { useMemo, useState } from 'react';
import {
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { Search } from 'lucide-react';
import { useAuth } from '@/context/authContext';
import { isDemoAccountEmail } from '@/lib/constants';
import { useLibrary } from '@/context/libraryContext';
import { useLanguage } from '@/context/languageContext';
import { formatDateID } from '@/lib/utils';
import type { ActivityCategory } from '@/types/library';
import Card from '@/components/ui/card';
import Badge from '@/components/ui/badge';
import PaginationControls from '@/components/ui/paginationControls';
import Skeleton from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/stateFeedback';
import { cn } from '@/lib/utils';

type FilterCategory = 'ALL' | ActivityCategory;

function categoryBadgeVariant(category: ActivityCategory) {
  switch (category) {
    case 'AUTH':
      return 'primary';
    case 'LOAN':
      return 'warning';
    case 'BOOK':
      return 'success';
    default:
      return 'neutral';
  }
}

export default function ActivityLogsSection() {
  const { user } = useAuth();
  const isDemoMode = isDemoAccountEmail(user?.email);
  const { activityLogs, isLoading } = useLibrary();
  const { language } = useLanguage();
  const isEn = language === 'en';
  const [category, setCategory] = useState<FilterCategory>('ALL');
  const [query, setQuery] = useState('');
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 12 });

  const filterOptions: Array<{ value: FilterCategory; label: string }> = [
    { value: 'ALL', label: isEn ? 'All' : 'Semua' },
    { value: 'AUTH', label: isEn ? 'Auth' : 'Autentikasi' },
    { value: 'LOAN', label: isEn ? 'Loans' : 'Peminjaman' },
    { value: 'BOOK', label: isEn ? 'Books' : 'Buku' },
    { value: 'SYSTEM', label: isEn ? 'System/API' : 'Sistem/API' },
  ];

  const categoryLabel = (cat: ActivityCategory) => {
    switch (cat) {
      case 'AUTH':
        return isEn ? 'Auth' : 'Autentikasi';
      case 'LOAN':
        return isEn ? 'Loan' : 'Peminjaman';
      case 'BOOK':
        return isEn ? 'Book' : 'Buku';
      default:
        return isEn ? 'System/API' : 'Sistem/API';
    }
  };

  const filteredLogs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activityLogs.filter((log) => {
      const matchesCategory = category === 'ALL' || log.category === category;
      const matchesQuery =
        !q ||
        log.actorName.toLowerCase().includes(q) ||
        (!isDemoMode && log.actorEmail.toLowerCase().includes(q)) ||
        log.action.toLowerCase().includes(q) ||
        log.target.toLowerCase().includes(q) ||
        log.details.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [activityLogs, category, query, isDemoMode]);

  const table = useReactTable({
    data: filteredLogs,
    columns: [{ id: 'id', accessorKey: 'id' }],
    state: { pagination },
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });
  const paginatedLogs = table.getRowModel().rows.map((r) => r.original);

  return (
    <div className="space-y-[18px]">
      {isDemoMode && (
        <div className="rounded-[14px] border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-4 py-3 text-[13px] font-medium text-[var(--status-warning-text)]">
          {isEn
            ? 'Prototype preview: real activity logs are hidden in demo mode. Entries shown below are sample data only.'
            : 'Pratinjau prototype: log aktivitas asli disembunyikan pada mode demo. Data di bawah hanya contoh tampilan.'}
        </div>
      )}
      <div>
        <h2 className="font-display text-[20px] font-semibold text-[var(--ink)]">
          {isEn ? `Activity Logs (${filteredLogs.length})` : `Log Aktivitas (${filteredLogs.length})`}
        </h2>
        <p className="text-[14px] text-[var(--ink-muted)]">
          {isEn
            ? 'Chronological record of authentication, loans, catalog edits, and API sync events.'
            : 'Catatan kronologis seluruh aktivitas autentikasi, peminjaman, manajemen buku, dan sinkronisasi API.'}
        </p>
      </div>

      <div className="flex flex-col md:flex-row gap-[12px] items-stretch md:items-center justify-between">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={isEn ? 'Log category filter' : 'Filter kategori log'}>
          {filterOptions.map((opt) => {
            const active = opt.value === category;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setCategory(opt.value)}
                className={cn(
                  'min-h-[40px] px-[14px] rounded-full text-[13px] font-medium cursor-pointer transition-colors duration-150',
                  active
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'bg-[var(--surface-elevated)] text-[var(--ink-secondary)] border border-[var(--hairline)] hover:text-[var(--ink)]'
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-[300px]">
          <Search
            className="w-4 h-4 text-[var(--ink-muted)] absolute left-[16px] top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={isEn ? 'Search actor, action, target...' : 'Cari aktor, aksi, target...'}
            aria-label={isEn ? 'Search activity logs' : 'Cari log aktivitas'}
            className="w-full min-h-[44px] pl-[42px] pr-[16px] rounded-full bg-[var(--surface-elevated)] border border-[var(--hairline)] text-[14px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-focus)] focus:outline-none focus:ring-3 focus:ring-[var(--accent-focus)]/15"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-[10px]">
          {Array.from({ length: 5 }).map((_, idx) => (
            <Card key={idx} surface="white" className="p-[18px] space-y-2.5">
              <div className="flex justify-between gap-2">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-4 w-20" />
              </div>
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </Card>
          ))}
        </div>
      ) : filteredLogs.length === 0 ? (
        <EmptyState
          title={isEn ? 'No activity logs found' : 'Belum ada log aktivitas'}
          description={
            isEn
              ? 'No activity records match the current filter or search query.'
              : 'Tidak ada catatan aktivitas yang cocok dengan filter atau pencarian saat ini.'
          }
        />
      ) : (
        <>
          <div className="space-y-[10px]">
            {paginatedLogs.map((log) => (
              <Card key={log.id} surface="white" className="p-[18px]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={categoryBadgeVariant(log.category)}>
                      {categoryLabel(log.category)}
                    </Badge>
                    <span className="font-display text-[15px] font-semibold text-[var(--ink)]">
                      {log.action}
                    </span>
                  </div>
                  <span className="font-mono text-[12px] text-[var(--ink-muted)]">
                    {formatDateID(log.timestamp)}
                  </span>
                </div>
                <p className="mt-1.5 text-[14px] text-[var(--ink)] font-medium">
                  {isEn ? 'Target' : 'Target'}: {log.target}
                </p>
                <p className="mt-0.5 text-[13px] text-[var(--ink-secondary)]">{log.details}</p>
                <p className="mt-2 text-[12px] text-[var(--ink-muted)]">
                  {isEn ? 'Actor' : 'Aktor'}:{' '}
                  <strong className="text-[var(--ink)]">{log.actorName}</strong> ({log.actorRole})
                </p>
              </Card>
            ))}
          </div>
          <PaginationControls
            pageIndex={table.getState().pagination.pageIndex}
            pageCount={table.getPageCount()}
            totalItems={filteredLogs.length}
            pageSize={pagination.pageSize}
            pageSizeOptions={[12, 24, 36, 50]}
            canPrevious={table.getCanPreviousPage()}
            canNext={table.getCanNextPage()}
            onPrevious={() => table.previousPage()}
            onNext={() => table.nextPage()}
            onPageIndexChange={(nextIndex) =>
              setPagination((prev) => ({ ...prev, pageIndex: nextIndex }))
            }
            onPageSizeChange={(nextSize) =>
              setPagination({ pageIndex: 0, pageSize: nextSize })
            }
          />
        </>
      )}
    </div>
  );
}
