import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  BellRing,
  BookOpen,
  CalendarCheck,
  ChevronDown,
  Globe,
  Search,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { useLibrary } from '@/context/libraryContext';
import { useAuth } from '@/context/authContext';
import { useLanguage } from '@/context/languageContext';
import type { AppRoute } from '@/components/layout/appShell';
import Button from '@/components/ui/button';
import Card from '@/components/ui/card';
import Badge from '@/components/ui/badge';
import BookCover, { getDatabaseCoverUrl } from '@/components/ui/bookCover';
import Skeleton from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

interface LandingPageProps {
  onNavigate: (route: AppRoute) => void;
}

export default function LandingPage({ onNavigate }: LandingPageProps) {
  const { books, isLoading } = useLibrary();
  const { user } = useAuth();
  const { language } = useLanguage();
  const isEn = language === 'en';
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const availableCount = useMemo(
    () => books.filter((b) => b.availableStock > 0).length,
    [books]
  );

  const topCategories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const b of books) {
      counts.set(b.category, (counts.get(b.category) ?? 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);
  }, [books]);

  const booksWithCover = useMemo(
    () => books.filter((b) => Boolean(getDatabaseCoverUrl(b))),
    [books]
  );

  const featuredBooks = useMemo(() => booksWithCover.slice(0, 8), [booksWithCover]);
  const stackBooks = useMemo(() => booksWithCover.slice(0, 3), [booksWithCover]);

  const features = [
    {
      title: isEn ? 'Instant Search & Filters' : 'Pencarian & Filter Instan',
      desc: isEn
        ? 'Filter thousands of titles by keyword, author, ISBN, category, and live availability synced to the URL.'
        : 'Temukan ribuan buku berdasarkan judul, penulis, ISBN, kategori, dan status stok secara cepat.',
      icon: Search,
    },
    {
      title: isEn ? 'Automatic Quota Guard' : 'Validasi Kuota Otomatis',
      desc: isEn
        ? 'Each member can hold up to 3 concurrent active or pending loans with real-time progress tracking.'
        : 'Setiap anggota maksimal memiliki 3 transaksi aktif/menunggu dengan indikator kuota langsung.',
      icon: ShieldCheck,
    },
    {
      title: isEn ? 'One-Click +7 Day Renewal' : 'Perpanjangan +7 Hari Daring',
      desc: isEn
        ? 'Extend active loans once online before the due date without visiting the desk in person.'
        : 'Ajukan perpanjangan masa baca 1x secara daring langsung dari dashboard sebelum jatuh tempo.',
      icon: CalendarCheck,
    },
    {
      title: isEn ? 'Live Overdue Detection' : 'Deteksi Terlambat Otomatis',
      desc: isEn
        ? 'Overdue loans are flagged dynamically in high-contrast red for both members and librarians.'
        : 'Transaksi yang melewati jatuh tempo otomatis ditandai merah kontras tinggi agar mudah dipantau.',
      icon: BellRing,
    },
    {
      title: isEn ? 'Librarian Operations Hub' : 'Panel Operasi Pustakawan',
      desc: isEn
        ? 'Approve loans, review extensions with optional notes, record returns, and manage catalog stock.'
        : 'Setujui pinjaman, tinjau perpanjangan dengan catatan opsional, catat pengembalian, dan kelola stok.',
      icon: Zap,
    },
    {
      title: isEn ? 'Bilingual & Dark Mode' : 'Dwibahasa & Mode Gelap',
      desc: isEn
        ? 'Switch seamlessly between Indonesian/English and Light/Dark themes tailored for long reading.'
        : 'Beralih mulus antara bahasa Indonesia/Inggris dan tema Terang/Gelap yang nyaman di mata.',
      icon: Globe,
    },
  ];

  const steps = [
    {
      num: '01',
      title: isEn ? 'Discover Books' : 'Cari Koleksi',
      desc: isEn
        ? 'Browse the catalog by title, author, ISBN, or category.'
        : 'Telusuri katalog berdasarkan judul, penulis, ISBN, atau kategori.',
      icon: Search,
    },
    {
      num: '02',
      title: isEn ? 'Request a Loan' : 'Ajukan Peminjaman',
      desc: isEn
        ? 'Submit requests directly from any available book detail page.'
        : 'Kirim pengajuan langsung dari halaman detail buku yang tersedia.',
      icon: BookOpen,
    },
    {
      num: '03',
      title: isEn ? 'Quick Approval' : 'Persetujuan Cepat',
      desc: isEn
        ? 'Librarians approve requests and assign your 7-day due date.'
        : 'Pustakawan memverifikasi stok dan menetapkan jatuh tempo 7 hari.',
      icon: ShieldCheck,
    },
    {
      num: '04',
      title: isEn ? 'Extend or Return' : 'Perpanjang / Kembalikan',
      desc: isEn
        ? 'Extend +7 days before due date or return to free up your quota.'
        : 'Perpanjang +7 hari sebelum jatuh tempo atau kembalikan untuk membuka kuota.',
      icon: CalendarCheck,
    },
  ];

  const faqs = [
    {
      q: isEn
        ? 'How many books can I borrow at the same time?'
        : 'Berapa buku maksimal yang bisa saya pinjam bersamaan?',
      a: isEn
        ? 'Each member can hold up to 3 books across pending approval, active, and extension requested statuses.'
        : 'Setiap anggota dapat memiliki maksimal 3 buku secara bersamaan (termasuk status menunggu persetujuan, dipinjam, dan menunggu perpanjangan).',
    },
    {
      q: isEn
        ? 'How long is the standard borrowing period?'
        : 'Berapa lama masa peminjaman standar?',
      a: isEn
        ? 'The standard borrowing period is 7 days starting from the date the librarian approves your request.'
        : 'Masa peminjaman standar adalah 7 hari sejak pengajuan Anda disetujui oleh pustakawan.',
    },
    {
      q: isEn
        ? 'Can I extend my loan online?'
        : 'Apakah saya bisa memperpanjang masa pinjam secara daring?',
      a: isEn
        ? 'Yes. You may request a 1x extension (+7 days) from your Member Dashboard as long as the book is not overdue.'
        : 'Bisa. Anda dapat mengajukan perpanjangan 1 kali (+7 hari) dari Dashboard Anggota selama buku belum melewati tanggal jatuh tempo.',
    },
    {
      q: isEn
        ? 'What happens if a loan passes its due date?'
        : 'Apa yang terjadi jika pinjaman melewati jatuh tempo?',
      a: isEn
        ? 'The system automatically marks it as Overdue with a red badge, and online extensions are disabled until the book is returned.'
        : 'Sistem otomatis menandainya sebagai Terlambat dengan badge merah kontras tinggi, dan perpanjangan daring dinonaktifkan hingga buku dikembalikan.',
    },
  ];

  return (
    <div className="relative space-y-[56px] sm:space-y-[76px]">
      {/* 1. Hero Banner Section */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden rounded-[28px] border border-[var(--hairline-subtle)] shadow-[var(--shadow-medium)] min-h-[420px] sm:min-h-[480px] flex items-center"
      >
        <img
          src="/images/hero-library.png"
          alt={
            isEn
              ? 'Modern sunlit digital library bookshelves'
              : 'Rak buku perpustakaan digital modern dengan pencahayaan lembut'
          }
          width={1920}
          height={900}
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#071122]/90 via-[#0b1930]/72 to-[#0b1930]/35"
          aria-hidden="true"
        />

        <div className="relative z-10 w-full px-[22px] sm:px-[48px] py-[44px] sm:py-[64px] grid grid-cols-1 lg:grid-cols-12 gap-[36px] items-center">
          <div className="lg:col-span-7 space-y-[20px]">
            <h1 className="font-display text-[34px] sm:text-[52px] font-semibold text-white leading-[1.08] tracking-[-0.03em]">
              {isEn
                ? 'Explore knowledge, borrow books effortlessly.'
                : 'Jelajahi literasi, pinjam buku lebih cepat.'}
            </h1>

            <p className="text-[16px] sm:text-[18px] text-white/85 leading-[1.55] max-w-xl">
              {isEn
                ? 'PustakaFlow connects readers and librarians in one clean workspace with live stock tracking, quota validation, and online renewals.'
                : 'PustakaFlow menghubungkan anggota dan pustakawan dalam satu ruang yang rapi dengan pantauan stok langsung, validasi kuota otomatis, dan perpanjangan daring.'}
            </p>

            <div className="flex flex-col sm:flex-row gap-[12px] pt-2">
              <Button size="lg" onClick={() => onNavigate({ name: 'catalog' })}>
                {isEn ? 'Browse Catalog' : 'Jelajahi Katalog'}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Button>
              <Button
                variant="outline"
                size="lg"
                onClick={() => onNavigate({ name: 'register' })}
                className="border-white/40 bg-white/10 text-white hover:bg-white/20 hover:text-white"
              >
                {isEn ? 'Join as Member' : 'Daftar Anggota'}
              </Button>
            </div>

            {isLoading ? (
              <div className="grid grid-cols-3 gap-4 pt-5 border-t border-white/20 max-w-md">
                <div className="space-y-2">
                  <Skeleton className="h-7 w-16 bg-white/20" />
                  <Skeleton className="h-3 w-20 bg-white/15" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-7 w-16 bg-white/20" />
                  <Skeleton className="h-3 w-20 bg-white/15" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-7 w-12 bg-white/20" />
                  <Skeleton className="h-3 w-16 bg-white/15" />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-4 pt-5 border-t border-white/20 max-w-md">
                <div>
                  <p className="font-mono text-[22px] sm:text-[26px] font-semibold text-white leading-none">
                    {books.length}
                  </p>
                  <p className="mt-1 text-[12px] text-white/75">
                    {isEn ? 'Total Books' : 'Total Judul'}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[22px] sm:text-[26px] font-semibold text-[#66b3ff] leading-none">
                    {availableCount}
                  </p>
                  <p className="mt-1 text-[12px] text-white/75">
                    {isEn ? 'Available' : 'Tersedia'}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[22px] sm:text-[26px] font-semibold text-white leading-none">
                    {topCategories.length > 0 ? new Set(books.map((b) => b.category)).size : 0}
                  </p>
                  <p className="mt-1 text-[12px] text-white/75">
                    {isEn ? 'Categories' : 'Kategori'}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Floating Book Cover Showcase */}
          <div className="lg:col-span-5 relative h-[300px] sm:h-[360px] flex items-center justify-center">
            {isLoading ? (
              <div className="relative w-[260px] sm:w-[300px] h-full flex items-center justify-center">
                <Skeleton className="absolute -left-2 top-12 w-[130px] sm:w-[155px] aspect-[2/3] -rotate-6 bg-white/15" />
                <Skeleton className="absolute -right-2 top-14 w-[130px] sm:w-[155px] aspect-[2/3] rotate-6 bg-white/15" />
                <Skeleton className="relative z-10 w-[155px] sm:w-[180px] aspect-[2/3] bg-white/20" />
              </div>
            ) : stackBooks.length >= 3 ? (
              <div className="relative w-[260px] sm:w-[300px] h-full flex items-center justify-center">
                <div className="absolute -left-2 sm:left-0 top-10 w-[130px] sm:w-[155px] -rotate-6 animate-drift-slow">
                  <BookCover book={stackBooks[1]} elevated />
                </div>
                <div
                  className="absolute -right-2 sm:right-0 top-12 w-[130px] sm:w-[155px] rotate-6 animate-drift-slow"
                  style={{ animationDelay: '1.2s' }}
                >
                  <BookCover book={stackBooks[2]} elevated />
                </div>
                <div className="relative z-10 w-[155px] sm:w-[180px] transition-transform duration-300 hover:scale-[1.03]">
                  <BookCover book={stackBooks[0]} elevated />
                </div>
              </div>
            ) : (
              <div className="w-[180px] h-[260px] rounded-[16px] bg-white/10 backdrop-blur-md border border-white/25 flex items-center justify-center text-white animate-drift-slow">
                <BookOpen className="w-12 h-12" aria-hidden="true" />
              </div>
            )}
          </div>
        </div>
      </motion.section>

      {/* 2. Key Features Grid */}
      <section className="space-y-[24px]">
        <div className="max-w-2xl space-y-2">
          <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--accent-link)]">
            {isEn ? 'Platform Features' : 'Fitur Unggulan'}
          </p>
          <h2 className="font-display text-[26px] sm:text-[34px] font-semibold text-[var(--ink)] tracking-[-0.025em]">
            {isEn
              ? 'Built for readers and librarians alike.'
              : 'Dirancang untuk anggota dan pustakawan.'}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-[18px]">
          {features.map((feat) => {
            const Icon = feat.icon;
            return (
              <Card
                key={feat.title}
                surface="white"
                className="p-[24px] space-y-3 bg-[var(--surface-elevated)]/85 backdrop-blur-md hover:border-[var(--accent-primary)] transition-colors"
              >
                <span className="w-11 h-11 rounded-[12px] bg-[var(--accent-soft)] text-[var(--accent-link)] flex items-center justify-center">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </span>
                <h3 className="text-[16px] font-semibold text-[var(--ink)]">{feat.title}</h3>
                <p className="text-[14px] text-[var(--ink-muted)] leading-relaxed">{feat.desc}</p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* 3. Borrowing Process Flow */}
      <section className="space-y-[26px]">
        <div className="max-w-2xl space-y-2">
          <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--accent-link)]">
            {isEn ? 'Borrowing Flow' : 'Alur Proses Peminjaman'}
          </p>
          <h2 className="font-display text-[26px] sm:text-[34px] font-semibold text-[var(--ink)] tracking-[-0.025em]">
            {isEn
              ? 'From request to return in four clear stages.'
              : 'Dari pengajuan hingga pengembalian dalam empat tahap jelas.'}
          </h2>
        </div>

        <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-[18px]">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            const statusLabels = isEn
              ? ['Search Catalog', 'PENDING_APPROVAL', 'ACTIVE (7 Days)', 'EXTEND (+7d) / RETURNED']
              : ['Pilih Buku', 'Menunggu Persetujuan', 'Dipinjam (7 Hari)', 'Perpanjang / Dikembalikan'];
            return (
              <div key={step.num} className="relative flex flex-col">
                <Card
                  surface="white"
                  className="flex-1 p-[22px] space-y-3.5 bg-[var(--surface-elevated)]/85 backdrop-blur-md hover:border-[var(--accent-primary)] transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="w-11 h-11 rounded-full bg-[var(--accent-soft)] text-[var(--accent-link)] flex items-center justify-center">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-[12px] font-semibold text-[var(--accent-link)]">
                      {step.num}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-[16px] font-semibold text-[var(--ink)]">{step.title}</h3>
                    <p className="text-[13px] text-[var(--ink-muted)] leading-relaxed">{step.desc}</p>
                  </div>
                  <div className="pt-1">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-mono bg-[var(--canvas-parchment)] border border-[var(--hairline-subtle)] text-[var(--ink-secondary)]">
                      {statusLabels[idx]}
                    </span>
                  </div>
                </Card>

                {idx < steps.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="hidden lg:flex items-center justify-center absolute -right-[13px] top-1/2 -translate-y-1/2 z-10 w-6 h-6 rounded-full bg-[var(--surface-elevated)] border border-[var(--hairline)] text-[var(--accent-link)] shadow-[var(--shadow-subtle)]"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. Featured Books Preview */}
      <section className="space-y-[22px]">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--accent-link)]">
              {isEn ? 'Featured Collection' : 'Koleksi Pilihan'}
            </p>
            <h2 className="mt-1 font-display text-[24px] sm:text-[30px] font-semibold text-[var(--ink)] tracking-[-0.02em]">
              {isEn ? 'Start reading today.' : 'Mulai membaca hari ini.'}
            </h2>
          </div>
          <Button variant="outline" size="sm" onClick={() => onNavigate({ name: 'catalog' })}>
            {isEn ? 'View All Books' : 'Lihat Semua Buku'}
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-[14px] sm:gap-[20px]">
          {isLoading
            ? Array.from({ length: 8 }).map((_, idx) => (
                <Card key={idx} surface="white" className="p-[12px] sm:p-[16px] space-y-3">
                  <Skeleton className="aspect-[2/3] w-full" />
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-4 w-4/5" />
                  <Skeleton className="h-3 w-3/5" />
                </Card>
              ))
            : featuredBooks.map((book) => (
                <button
                  key={book.id}
                  type="button"
                  onClick={() => onNavigate({ name: 'book-detail', bookId: book.id })}
                  className="group text-left rounded-[18px] bg-[var(--surface-elevated)]/90 backdrop-blur-md border border-[var(--hairline-subtle)] p-[12px] sm:p-[16px] flex flex-col gap-[12px] cursor-pointer hover:border-[var(--accent-primary)] transition-all active:scale-[0.98]"
                >
                  <div className="rounded-[12px] bg-[var(--canvas-parchment)] p-[10px] sm:p-[14px] flex items-center justify-center">
                    <BookCover
                      book={book}
                      elevated
                      className="w-full max-w-[150px] transition-transform duration-200 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="space-y-1 min-w-0">
                    <p className="text-[10px] font-medium uppercase tracking-wider text-[var(--accent-link)] truncate">
                      {book.category}
                    </p>
                    <p className="text-[14px] font-semibold text-[var(--ink)] line-clamp-2 group-hover:text-[var(--accent-link)] transition-colors">
                      {book.title}
                    </p>
                    <p className="text-[12px] text-[var(--ink-muted)] truncate">{book.author}</p>
                  </div>
                </button>
              ))}
        </div>
      </section>

      {/* 6. FAQ Accordion */}
      <section className="max-w-3xl mx-auto space-y-[20px]">
        <div className="text-center space-y-2">
          <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--accent-link)]">
            FAQ
          </p>
          <h2 className="font-display text-[26px] sm:text-[32px] font-semibold text-[var(--ink)] tracking-[-0.02em]">
            {isEn ? 'Frequently asked questions' : 'Pertanyaan yang sering diajukan'}
          </h2>
        </div>

        <Card surface="white" className="overflow-hidden divide-y divide-[var(--hairline-subtle)]">
          {faqs.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-[var(--canvas-parchment)]/50 transition-colors"
                >
                  <span className="text-[15px] font-semibold text-[var(--ink)]">{item.q}</span>
                  <ChevronDown
                    className={cn(
                      'w-4 h-4 text-[var(--ink-muted)] shrink-0 transition-transform duration-150',
                      isOpen && 'rotate-180'
                    )}
                    aria-hidden="true"
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.p
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.25, ease: 'easeOut' }}
                      className="px-5 pb-4 text-[14px] text-[var(--ink-secondary)] leading-relaxed overflow-hidden"
                    >
                      {item.a}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </Card>
      </section>

      {/* 7. Final CTA Banner (hidden when logged in) */}
      {!user && (
        <section className="rounded-[24px] bg-[var(--canvas-parchment)] border border-[var(--hairline-subtle)] px-[24px] sm:px-[44px] py-[40px] sm:py-[52px] text-center space-y-5">
          <h2 className="font-display text-[28px] sm:text-[36px] font-semibold text-[var(--ink)] tracking-[-0.025em]">
            {isEn ? 'Ready to start reading?' : 'Siap mulai membaca hari ini?'}
          </h2>
          <p className="text-[15px] sm:text-[17px] text-[var(--ink-secondary)] max-w-xl mx-auto">
            {isEn
              ? 'Sign in or create a free member account to request loans, track due dates, and extend your reading time online.'
              : 'Masuk atau buat akun anggota untuk mengajukan peminjaman, memantau jatuh tempo, dan memperpanjang masa baca secara daring.'}
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-3 pt-1">
            <Button size="lg" onClick={() => onNavigate({ name: 'catalog' })}>
              {isEn ? 'Open Catalog' : 'Buka Katalog Buku'}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Button>
            <Button variant="outline" size="lg" onClick={() => onNavigate({ name: 'login' })}>
              {isEn ? 'Sign In' : 'Masuk ke Akun'}
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}
