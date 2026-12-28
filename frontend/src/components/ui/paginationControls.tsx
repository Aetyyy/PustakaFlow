import { useState, type FormEvent } from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { useLanguage } from '@/context/languageContext';
import { cn } from '@/lib/utils';
import Button from './button';

interface PaginationControlsProps {
  pageIndex: number;
  pageCount: number;
  totalItems: number;
  pageSize?: number;
  pageSizeOptions?: number[];
  canPrevious: boolean;
  canNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onPageIndexChange?: (nextPageIndex: number) => void;
  onPageSizeChange?: (nextPageSize: number) => void;
}

function buildPageNumbers(current: number, total: number): Array<number | 'ellipsis'> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i);
  }
  const pages: Array<number | 'ellipsis'> = [0];
  const start = Math.max(1, current - 1);
  const end = Math.min(total - 2, current + 1);
  if (start > 1) pages.push('ellipsis');
  for (let i = start; i <= end; i++) pages.push(i);
  if (end < total - 2) pages.push('ellipsis');
  pages.push(total - 1);
  return pages;
}

export default function PaginationControls({
  pageIndex,
  pageCount,
  totalItems,
  pageSize,
  pageSizeOptions = [12, 24, 36, 48],
  canPrevious,
  canNext,
  onPrevious,
  onNext,
  onPageIndexChange,
  onPageSizeChange,
}: PaginationControlsProps) {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const [jumpValue, setJumpValue] = useState('');

  if (totalItems === 0) return null;
  if (pageCount <= 1 && !onPageSizeChange) return null;

  const safeTotalPages = Math.max(1, pageCount);
  const pageNumbers = buildPageNumbers(pageIndex, safeTotalPages);

  const handleJump = (e: FormEvent) => {
    e.preventDefault();
    if (!onPageIndexChange) return;
    const parsed = Number.parseInt(jumpValue, 10);
    if (Number.isNaN(parsed)) return;
    const clamped = Math.min(safeTotalPages, Math.max(1, parsed)) - 1;
    onPageIndexChange(clamped);
    setJumpValue('');
  };

  return (
    <nav
      aria-label={isEn ? 'Pagination' : 'Navigasi halaman'}
      className="flex flex-col gap-4 pt-[20px] border-t border-[var(--hairline-subtle)]"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Left: Status + Page Size Selector */}
        <div className="flex flex-wrap items-center gap-3 text-[13px] text-[var(--ink-muted)]">
          <span>
            {isEn ? 'Page' : 'Halaman'}{' '}
            <strong className="font-mono text-[var(--ink)]">{pageIndex + 1}</strong>{' '}
            {isEn ? 'of' : 'dari'}{' '}
            <strong className="font-mono text-[var(--ink)]">{safeTotalPages}</strong>{' '}
            (<span className="font-mono">{totalItems}</span> {isEn ? 'items' : 'data'})
          </span>

          {onPageSizeChange && typeof pageSize === 'number' && (
            <label className="inline-flex items-center gap-2 text-[13px] text-[var(--ink-muted)]">
              <span>{isEn ? 'Show' : 'Tampilkan'}</span>
              <select
                value={pageSize}
                onChange={(e) => onPageSizeChange(Number(e.target.value))}
                aria-label={isEn ? 'Items per page' : 'Jumlah data per halaman'}
                className="min-h-[38px] px-2.5 rounded-full bg-[var(--surface-elevated)] border border-[var(--hairline)] text-[13px] font-mono text-[var(--ink)] cursor-pointer focus:border-[var(--accent-focus)] focus:outline-none"
              >
                {pageSizeOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        {/* Right: Jump to Page Input */}
        {onPageIndexChange && safeTotalPages > 1 && (
          <form onSubmit={handleJump} className="inline-flex items-center gap-2">
            <label htmlFor="pagination-jump" className="text-[13px] text-[var(--ink-muted)] whitespace-nowrap">
              {isEn ? 'Go to' : 'Ke hal.'}
            </label>
            <input
              id="pagination-jump"
              type="number"
              min={1}
              max={safeTotalPages}
              inputMode="numeric"
              value={jumpValue}
              onChange={(e) => setJumpValue(e.target.value)}
              placeholder={`${pageIndex + 1}`}
              className="w-[72px] min-h-[38px] px-3 rounded-full bg-[var(--surface-elevated)] border border-[var(--hairline)] text-[13px] font-mono text-center text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-focus)] focus:outline-none"
            />
            <Button type="submit" variant="secondary" size="sm" className="min-h-[38px] px-3.5">
              {isEn ? 'Go' : 'Lompat'}
            </Button>
          </form>
        )}
      </div>

      {/* Page Buttons Row */}
      {safeTotalPages > 1 && (
        <div className="flex flex-wrap items-center justify-center sm:justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {onPageIndexChange && (
              <Button
                variant="outline"
                size="icon"
                disabled={!canPrevious}
                onClick={() => onPageIndexChange(0)}
                aria-label={isEn ? 'First page' : 'Halaman pertama'}
                className="min-w-[40px] min-h-[40px]"
              >
                <ChevronsLeft className="w-4 h-4" aria-hidden="true" />
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              disabled={!canPrevious}
              onClick={onPrevious}
              aria-label={isEn ? 'Previous page' : 'Halaman sebelumnya'}
              className="min-h-[40px] px-3"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">{isEn ? 'Prev' : 'Sebelumnya'}</span>
            </Button>
          </div>

          {onPageIndexChange && (
            <div className="hidden sm:flex items-center gap-1">
              {pageNumbers.map((item, idx) =>
                item === 'ellipsis' ? (
                  <span key={`el-${idx}`} className="px-2 text-[var(--ink-muted)] select-none">
                    ...
                  </span>
                ) : (
                  <button
                    key={item}
                    type="button"
                    onClick={() => onPageIndexChange(item)}
                    aria-current={item === pageIndex ? 'page' : undefined}
                    className={cn(
                      'min-w-[40px] min-h-[40px] px-2 rounded-full text-[13px] font-mono cursor-pointer transition-colors',
                      item === pageIndex
                        ? 'bg-[var(--accent-primary)] text-white font-semibold'
                        : 'text-[var(--ink-secondary)] hover:bg-[var(--canvas-parchment)] hover:text-[var(--ink)]'
                    )}
                  >
                    {item + 1}
                  </button>
                )
              )}
            </div>
          )}

          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              disabled={!canNext}
              onClick={onNext}
              aria-label={isEn ? 'Next page' : 'Halaman berikutnya'}
              className="min-h-[40px] px-3"
            >
              <span className="hidden sm:inline">{isEn ? 'Next' : 'Berikutnya'}</span>
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </Button>
            {onPageIndexChange && (
              <Button
                variant="outline"
                size="icon"
                disabled={!canNext}
                onClick={() => onPageIndexChange(safeTotalPages - 1)}
                aria-label={isEn ? 'Last page' : 'Halaman terakhir'}
                className="min-w-[40px] min-h-[40px]"
              >
                <ChevronsRight className="w-4 h-4" aria-hidden="true" />
              </Button>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
