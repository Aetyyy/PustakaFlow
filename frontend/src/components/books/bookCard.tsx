import { motion } from 'framer-motion';
import type { Book } from '@/types/library';
import { useLanguage } from '@/context/languageContext';
import Badge from '@/components/ui/badge';
import BookCover from '@/components/ui/bookCover';

interface BookCardProps {
  book: Book;
  onSelect: (bookId: string) => void;
}

export default function BookCard({ book, onSelect }: BookCardProps) {
  const { t } = useLanguage();
  const isAvailable = book.availableStock > 0;

  return (
    <motion.article
      className="h-full"
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.98 }}
    >
      <button
        type="button"
        onClick={() => onSelect(book.id)}
        className="group w-full h-full text-left rounded-[16px] sm:rounded-[18px] bg-[var(--surface-elevated)] border border-[var(--hairline-subtle)] p-[10px] sm:p-[16px] flex flex-col gap-[10px] sm:gap-[14px] cursor-pointer transition-colors duration-200 hover:border-[var(--accent-primary)]"
      >
        <div className="rounded-[10px] sm:rounded-[12px] bg-[var(--canvas-parchment)] p-[8px] sm:p-[14px] flex items-center justify-center">
          <BookCover
            book={book}
            elevated
            className="w-full max-w-[140px] sm:max-w-[170px] transition-transform duration-200 group-hover:scale-[1.03]"
          />
        </div>
        <div className="flex-1 flex flex-col justify-between gap-[8px] sm:gap-[12px] min-w-0">
          <div className="space-y-0.5 sm:space-y-1 min-w-0">
            <span className="inline-block text-[10px] sm:text-[11px] font-medium uppercase tracking-wider text-[var(--accent-link)] truncate max-w-full">
              {book.category}
            </span>
            <h2 className="text-[13px] sm:text-[16px] font-semibold text-[var(--ink)] leading-snug line-clamp-2 group-hover:text-[var(--accent-link)] transition-colors">
              {book.title}
            </h2>
            <p className="text-[12px] sm:text-[13px] text-[var(--ink-muted)] line-clamp-1">
              {book.author}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-1.5 pt-2 sm:pt-3 border-t border-[var(--hairline-subtle)]">
            <Badge
              variant={isAvailable ? 'success' : 'error'}
              className="text-[11px] px-2 py-0.5"
            >
              {isAvailable
                ? `${t('availableStockPrefix')} ${book.availableStock}`
                : t('outOfStock')}
            </Badge>
            <span className="font-mono text-[11px] sm:text-[12px] text-[var(--ink-muted)]">
              /{book.totalStock}
            </span>
          </div>
        </div>
      </button>
    </motion.article>
  );
}
