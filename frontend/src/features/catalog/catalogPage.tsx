import { useEffect, useMemo, useState } from 'react';
import {
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useLibrary } from '@/context/libraryContext';
import { useLanguage } from '@/context/languageContext';
import type { AvailabilityFilter, BookCategory } from '@/types/library';
import Card from '@/components/ui/card';
import Button from '@/components/ui/button';
import { Select } from '@/components/ui/input';
import BookCard from '@/components/books/bookCard';
import { getDatabaseCoverUrl } from '@/components/ui/bookCover';
import Skeleton from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/ui/stateFeedback';
import Dialog from '@/components/ui/dialog';
import PaginationControls from '@/components/ui/paginationControls';

interface CatalogPageProps {
  onSelectBook: (bookId: string) => void;
}

function readParamsFromUrl(): {
  q: string;
  category: BookCategory | 'ALL';
  status: AvailabilityFilter;
} {
  if (typeof window === 'undefined') {
    return { q: '', category: 'ALL', status: 'ALL' };
  }
  const params = new URLSearchParams(window.location.search);
  const q = params.get('q') ?? '';
  const category = (params.get('category') as BookCategory) || 'ALL';
  const rawStatus = params.get('status');
  const status: AvailabilityFilter =
    rawStatus === 'AVAILABLE' || rawStatus === 'OUT_OF_STOCK' ? rawStatus : 'ALL';
  return { q, category, status };
}

function writeParamsToUrl(q: string, category: string, status: AvailabilityFilter) {
  if (typeof window === 'undefined') return;
  const params = new URLSearchParams();
  if (q.trim()) params.set('q', q.trim());
  if (category !== 'ALL') params.set('category', category);
  if (status !== 'ALL') params.set('status', status);
  const qs = params.toString();
  const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
  if (`${window.location.pathname}${window.location.search}` !== nextUrl || window.location.hash) {
    window.history.replaceState(null, '', nextUrl);
  }
}

export default function CatalogPage({ onSelectBook }: CatalogPageProps) {
  const { books, isLoading, error, reload } = useLibrary();
  const { t } = useLanguage();
  const initial = useMemo(() => readParamsFromUrl(), []);
  const [query, setQuery] = useState(initial.q);
  const [category, setCategory] = useState<BookCategory | 'ALL'>(initial.category);
  const [availability, setAvailability] = useState<AvailabilityFilter>(initial.status);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 12 });

  useEffect(() => {
    writeParamsToUrl(query, category, availability);
    setPagination((prev) => (prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 }));
  }, [query, category, availability]);

  const categories = useMemo(
    () =>
      [...new Set(books.flatMap((book) => [book.category, ...(book.categories ?? [])]))].sort(
        (a, b) => a.localeCompare(b, 'id')
      ),
    [books]
  );

  const availableBookCount = useMemo(
    () => books.filter((b) => b.availableStock > 0).length,
    [books]
  );

  const filteredBooks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return books.filter((book) => {
      const matchesQuery =
        !q ||
        book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q) ||
        book.isbn.toLowerCase().includes(q) ||
        book.catalogIsbn?.toLowerCase().includes(q) ||
        book.isbn10?.toLowerCase().includes(q) ||
        book.subtitle?.toLowerCase().includes(q);
      const matchesCategory =
        category === 'ALL' || book.category === category || book.categories?.includes(category);
      const matchesAvailability =
        availability === 'ALL' ||
        (availability === 'AVAILABLE' && book.availableStock > 0) ||
        (availability === 'OUT_OF_STOCK' && book.availableStock === 0);
      return matchesQuery && matchesCategory && matchesAvailability;
    });
  }, [books, query, category, availability]);

  const table = useReactTable({
    data: filteredBooks,
    columns: [{ id: 'id', accessorKey: 'id' }],
    state: { pagination },
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const paginatedBooks = table.getRowModel().rows.map((r) => r.original);
  const hasActiveFilter = query.trim() !== '' || category !== 'ALL' || availability !== 'ALL';

  // Only preload cover images for the NEXT single page so we never fetch all 3,000+ covers at once.
  useEffect(() => {
    const start = (pagination.pageIndex + 1) * pagination.pageSize;
    if (start >= filteredBooks.length) return;
    const nextPageBooks = filteredBooks.slice(start, start + pagination.pageSize);
    const urls = nextPageBooks
      .map((book) => getDatabaseCoverUrl(book))
      .filter((url): url is string => Boolean(url));

    if (urls.length === 0) return;

    const preloadImages = () => {
      for (const url of urls) {
        const img = new Image();
        img.decoding = 'async';
        img.referrerPolicy = 'no-referrer';
        img.src = url;
      }
    };

    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (win.requestIdleCallback) {
      const id = win.requestIdleCallback(preloadImages, { timeout: 1500 });
      return () => win.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(preloadImages, 400);
    return () => window.clearTimeout(timer);
  }, [filteredBooks, pagination.pageIndex, pagination.pageSize]);

  const resetFilters = () => {
    setQuery('');
    setCategory('ALL');
    setAvailability('ALL');
  };

  return (
    <div className="space-y-[28px]">
      {/* Catalog Header Banner (Theme-Adaptive) */}
      <section className="rounded-[20px] sm:rounded-[24px] bg-[var(--canvas-parchment)] border border-[var(--hairline-subtle)] text-[var(--ink)] px-[20px] sm:px-[40px] py-[28px] sm:py-[44px]">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-[20px] sm:gap-[24px]">
          <div className="space-y-2.5 sm:space-y-3 max-w-2xl">
            <p className="text-[11px] sm:text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--accent-link)]">
              {t('catalogEyebrow')}
            </p>
            <h1 className="text-[26px] sm:text-[42px] font-semibold tracking-[-0.025em] leading-[1.12] text-[var(--ink)]">
              {t('catalogHeroTitle')}
            </h1>
            <p className="text-[14px] sm:text-[17px] text-[var(--ink-secondary)] leading-[1.47]">
              {t('catalogHeroDesc')}
            </p>
          </div>
          {!isLoading && !error && (
            <div className="grid grid-cols-3 gap-4 sm:flex sm:items-center sm:gap-7 shrink-0 border-t lg:border-t-0 lg:border-l border-[var(--hairline-subtle)] pt-4 lg:pt-0 lg:pl-7">
              <div>
                <p className="font-mono text-[22px] sm:text-[26px] font-semibold text-[var(--ink)] leading-none">
                  {books.length}
                </p>
                <p className="mt-1.5 text-[11px] sm:text-[12px] text-[var(--ink-muted)]">{t('catalogTotalTitles')}</p>
              </div>
              <div>
                <p className="font-mono text-[22px] sm:text-[26px] font-semibold text-[var(--accent-link)] leading-none">
                  {availableBookCount}
                </p>
                <p className="mt-1.5 text-[11px] sm:text-[12px] text-[var(--ink-muted)]">{t('catalogAvailable')}</p>
              </div>
              <div>
                <p className="font-mono text-[22px] sm:text-[26px] font-semibold text-[var(--ink)] leading-none">
                  {categories.length}
                </p>
                <p className="mt-1.5 text-[11px] sm:text-[12px] text-[var(--ink-muted)]">{t('catalogCategories')}</p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Search & Filter Surface (Apple Pill Search + TouchFlow Controls) */}
      <Card surface="subtle" className="relative z-20 p-[18px] sm:p-[22px]">
        <div className="flex flex-col md:flex-row gap-[14px] items-stretch md:items-end">
          <div className="flex-1">
            <label htmlFor="catalog-search" className="block text-[13px] font-medium text-[var(--ink)] mb-1.5">
              {t('searchLabel')}
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-[var(--ink-muted)] absolute left-[16px] top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="catalog-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('searchPlaceholder')}
                className="w-full min-h-[48px] pl-[44px] pr-[18px] rounded-full bg-[var(--surface-elevated)] border border-[var(--hairline)] text-[14px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-focus)] focus:outline-none focus:ring-3 focus:ring-[var(--accent-focus)]/15 transition-all"
              />
            </div>
          </div>

          <div className="hidden md:grid md:grid-cols-2 gap-[12px] w-full md:w-[380px]">
            <Select
              label={t('filterCategory')}
              value={category}
              onChange={(e) => setCategory(e.target.value as BookCategory | 'ALL')}
            >
              <option value="ALL">{t('filterAllCategories')}</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>

            <Select
              label={t('filterAvailability')}
              value={availability}
              onChange={(e) => setAvailability(e.target.value as AvailabilityFilter)}
            >
              <option value="ALL">{t('filterAllStatus')}</option>
              <option value="AVAILABLE">{t('catalogAvailable')}</option>
              <option value="OUT_OF_STOCK">{t('filterOutOfStock')}</option>
            </Select>
          </div>

          <div className="flex md:hidden gap-2">
            <Button
              variant="outline"
              onClick={() => setMobileFilterOpen(true)}
              className="flex-1"
            >
              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
              {t('filterButton')}
              {(category !== 'ALL' || availability !== 'ALL') && (
                <span className="ml-1 w-2 h-2 rounded-full bg-[var(--accent-primary)]" />
              )}
            </Button>
            {hasActiveFilter && (
              <Button variant="ghost" onClick={resetFilters} aria-label={t('filterReset')}>
                <X className="w-4 h-4" aria-hidden="true" />
                {t('filterReset')}
              </Button>
            )}
          </div>
        </div>

        <div className="mt-[14px] flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--ink-muted)]">
          <span>
            {t('showingCount')}{' '}
            <strong className="text-[var(--ink)] font-mono">{filteredBooks.length}</strong>{' '}
            {t('ofCount')} <span className="font-mono">{books.length}</span> {t('titlesUnit')}
          </span>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="hidden md:inline-flex items-center gap-1 min-h-[36px] px-3 rounded-full text-[13px] font-medium text-[var(--accent-link)] hover:bg-[var(--accent-soft)] cursor-pointer transition-colors"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              {t('filterReset')}
            </button>
          )}
        </div>
      </Card>

      {/* Data States */}
      {error ? (
        <ErrorState message={error} onRetry={() => void reload()} />
      ) : isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-[12px] sm:gap-[20px]">
          {Array.from({ length: 8 }).map((_, idx) => (
            <Card key={idx} surface="white" className="p-[12px] sm:p-[16px] space-y-[10px]">
              <Skeleton className="aspect-[2/3] w-full" />
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-3 w-3/5" />
              <Skeleton className="h-5 w-20" />
            </Card>
          ))}
        </div>
      ) : filteredBooks.length === 0 ? (
        <EmptyState
          title={t('emptyCatalogTitle')}
          description={t('emptyCatalogDesc')}
          actionLabel={t('filterReset')}
          onAction={resetFilters}
        />
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-[12px] sm:gap-[20px]">
            {paginatedBooks.map((book) => (
              <BookCard key={book.id} book={book} onSelect={onSelectBook} />
            ))}
          </div>
          <PaginationControls
            pageIndex={table.getState().pagination.pageIndex}
            pageCount={table.getPageCount()}
            totalItems={filteredBooks.length}
            pageSize={pagination.pageSize}
            pageSizeOptions={[12, 24, 36, 48]}
            canPrevious={table.getCanPreviousPage()}
            canNext={table.getCanNextPage()}
            onPrevious={() => {
              table.previousPage();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNext={() => {
              table.nextPage();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onPageIndexChange={(nextIndex) => {
              setPagination((prev) => ({ ...prev, pageIndex: nextIndex }));
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onPageSizeChange={(nextSize) =>
              setPagination({ pageIndex: 0, pageSize: nextSize })
            }
          />
        </>
      )}

      {/* Mobile Filter Sheet */}
      <Dialog
        open={mobileFilterOpen}
        onClose={() => setMobileFilterOpen(false)}
        title={t('filterSheetTitle')}
        description={t('filterSheetDesc')}
      >
        <div className="space-y-[16px]">
          <Select
            label={t('filterCategory')}
            value={category}
            onChange={(e) => setCategory(e.target.value as BookCategory | 'ALL')}
          >
            <option value="ALL">{t('filterAllCategories')}</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </Select>
          <Select
            label={t('filterAvailability')}
            value={availability}
            onChange={(e) => setAvailability(e.target.value as AvailabilityFilter)}
          >
            <option value="ALL">{t('filterAllStatus')}</option>
            <option value="AVAILABLE">{t('catalogAvailable')}</option>
            <option value="OUT_OF_STOCK">{t('filterOutOfStock')}</option>
          </Select>
          <div className="flex gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => {
                resetFilters();
                setMobileFilterOpen(false);
              }}
              className="flex-1"
            >
              {t('filterReset')}
            </Button>
            <Button onClick={() => setMobileFilterOpen(false)} className="flex-1">
              {t('filterApply')}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
