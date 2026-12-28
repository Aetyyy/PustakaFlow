import { useEffect, useRef, useState } from 'react';
import type { Book } from '@/types/library';
import { cn } from '@/lib/utils';
import Skeleton from './skeleton';

interface BookCoverProps {
  book: Pick<
    Book,
    | 'title'
    | 'author'
    | 'category'
    | 'stockCode'
    | 'coverUrl'
    | 'coverAccent'
    | 'coverPattern'
  >;
  elevated?: boolean;
  className?: string;
}

/**
 * Only return real, verified cover URLs stored directly in Supabase.
 * Never synthesize speculative Open Library ?default=false URLs that spam 404s.
 */
export function getDatabaseCoverUrl(book: Pick<Book, 'coverUrl'>): string | null {
  const clean = book.coverUrl?.trim();
  if (!clean) return null;
  if (clean.includes('?default=false')) return null;
  return clean;
}

export default function BookCover({ book, elevated = false, className }: BookCoverProps) {
  const activeUrl = getDatabaseCoverUrl(book);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setFailed(false);
    setLoaded(false);

    if (!activeUrl) return;

    // Handle images already loaded from browser cache before React attached onLoad.
    const img = imgRef.current;
    if (img && img.complete) {
      if (img.naturalWidth > 1 && img.naturalHeight > 1) {
        setLoaded(true);
      } else {
        setFailed(true);
      }
      return;
    }

    // Safety timeout so a stalled external cover never leaves a permanent skeleton.
    const timer = window.setTimeout(() => {
      setLoaded((isLoaded) => {
        if (!isLoaded) setFailed(true);
        return isLoaded;
      });
    }, 6000);

    return () => window.clearTimeout(timer);
  }, [activeUrl]);

  if (activeUrl && !failed) {
    return (
      <div
        className={cn(
          'relative aspect-[2/3] w-full overflow-hidden rounded-[10px] bg-[var(--canvas-parchment)] border border-[var(--hairline-subtle)]',
          elevated && 'shadow-[var(--shadow-product)]',
          className
        )}
      >
        {!loaded && (
          <Skeleton className="absolute inset-0 w-full h-full rounded-[10px]" />
        )}
        <img
          ref={imgRef}
          key={activeUrl}
          src={activeUrl}
          alt={`Cover: ${book.title} - ${book.author}`}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          onLoad={(e) => {
            const img = e.currentTarget;
            if (img.naturalWidth <= 1 || img.naturalHeight <= 1) {
              setFailed(true);
            } else {
              setLoaded(true);
            }
          }}
          className={cn(
            'w-full h-full object-cover transition-opacity duration-300',
            loaded ? 'opacity-100' : 'opacity-0'
          )}
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        'relative aspect-[2/3] w-full overflow-hidden rounded-[10px] text-white flex flex-col justify-between p-[14px] select-none border border-black/10',
        elevated && 'shadow-[var(--shadow-product)]',
        className
      )}
      style={{ backgroundColor: book.coverAccent || '#1D1D1F' }}
      role="img"
      aria-label={`Cover: ${book.title} - ${book.author}`}
    >
      <svg
        aria-hidden="true"
        className="absolute inset-0 w-full h-full opacity-15 pointer-events-none"
        viewBox="0 0 200 300"
        preserveAspectRatio="none"
      >
        {book.coverPattern === 'grid' && (
          <>
            <path d="M40 0V300M80 0V300M120 0V300M160 0V300" stroke="white" strokeWidth="1" />
            <path d="M0 60H200M0 120H200M0 180H200M0 240H200" stroke="white" strokeWidth="1" />
          </>
        )}
        {book.coverPattern === 'lines' && (
          <path d="M0 40H200M0 80H200M0 120H200M0 160H200M0 200H200M0 240H200" stroke="white" strokeWidth="2" />
        )}
        {book.coverPattern === 'arch' && (
          <>
            <circle cx="100" cy="180" r="85" stroke="white" strokeWidth="2" fill="none" />
            <circle cx="100" cy="180" r="55" stroke="white" strokeWidth="1.5" fill="none" />
          </>
        )}
        {book.coverPattern === 'blocks' && (
          <>
            <rect x="20" y="30" width="70" height="70" fill="white" />
            <rect x="110" y="140" width="70" height="110" fill="white" />
          </>
        )}
      </svg>

      <div className="relative z-10 flex items-center justify-between gap-2">
        <span className="text-[10px] font-medium uppercase tracking-wider bg-black/30 px-2 py-0.5 rounded-full truncate max-w-[65%]">
          {book.category}
        </span>
        <span className="font-mono text-[9px] opacity-90 shrink-0">{book.stockCode}</span>
      </div>

      <div className="relative z-10 space-y-1">
        <p className="font-display text-[14px] font-semibold leading-snug line-clamp-4">
          {book.title}
        </p>
        <p className="text-[11px] text-white/90 line-clamp-1">{book.author}</p>
      </div>
    </div>
  );
}
