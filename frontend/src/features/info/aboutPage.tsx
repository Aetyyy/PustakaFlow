import { BookMarked, Clock, ShieldAlert, Target } from 'lucide-react';
import { useLanguage } from '@/context/languageContext';
import type { AppRoute } from '@/components/layout/appShell';
import Card from '@/components/ui/card';
import Button from '@/components/ui/button';
import Badge from '@/components/ui/badge';

interface AboutPageProps {
  onNavigate: (route: AppRoute) => void;
}

export default function AboutPage({ onNavigate }: AboutPageProps) {
  const { language } = useLanguage();
  const isEn = language === 'en';

  return (
    <div className="max-w-4xl mx-auto space-y-[32px]">
      <div className="space-y-3">
        <Badge variant="primary">{isEn ? 'About the Library' : 'Tentang Perpustakaan'}</Badge>
        <h1 className="font-display text-[30px] sm:text-[38px] font-semibold text-[var(--ink)] leading-tight tracking-[-0.025em]">
          {isEn ? 'About PustakaFlow' : 'Tentang PustakaFlow'}
        </h1>
        <p className="text-[16px] text-[var(--ink-secondary)] leading-relaxed">
          {isEn
            ? 'PustakaFlow is a digital library system designed to speed up catalog discovery, record circulation transparently, and help members return books on time.'
            : 'PustakaFlow adalah sistem perpustakaan digital yang dirancang untuk mempercepat pencarian koleksi, mencatat sirkulasi peminjaman secara transparan, dan membantu anggota menjaga ketepatan waktu pengembalian buku.'}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-[20px]">
        <Card surface="white" className="p-[24px] space-y-[12px]">
          <div className="w-11 h-11 rounded-full bg-[var(--accent-soft)] text-[var(--accent-link)] flex items-center justify-center">
            <Target className="w-5 h-5" aria-hidden="true" />
          </div>
          <h2 className="font-display text-[19px] font-semibold text-[var(--ink)]">
            {isEn ? 'Our Vision' : 'Visi Perpustakaan'}
          </h2>
          <p className="text-[14px] text-[var(--ink-muted)] leading-relaxed">
            {isEn
              ? 'Provide orderly, equitable, and accessible literacy resources for every member through reliable web-based catalog and circulation tools.'
              : 'Menyediakan akses literasi yang tertib, merata, dan mudah dijangkau oleh seluruh anggota melalui pengelolaan katalog dan sirkulasi berbasis web yang andal.'}
          </p>
        </Card>

        <Card surface="white" className="p-[24px] space-y-[12px]">
          <div className="w-11 h-11 rounded-full bg-[var(--status-success-bg)] text-[var(--status-success-text)] flex items-center justify-center">
            <Clock className="w-5 h-5" aria-hidden="true" />
          </div>
          <h2 className="font-display text-[19px] font-semibold text-[var(--ink)]">
            {isEn ? 'Operating Hours' : 'Jam Operasional'}
          </h2>
          <ul className="text-[14px] text-[var(--ink-muted)] space-y-1.5">
            <li>{isEn ? 'Mon - Thu: 08:00 - 17:00 WIB' : 'Senin - Kamis: 08.00 - 17.00 WIB'}</li>
            <li>{isEn ? 'Fri: 08:00 - 16:30 WIB' : 'Jumat: 08.00 - 16.30 WIB'}</li>
            <li>{isEn ? 'Sat: 09:00 - 14:00 WIB' : 'Sabtu: 09.00 - 14.00 WIB'}</li>
            <li>{isEn ? 'Sun & Public Holidays: Closed' : 'Minggu & Hari Libur Nasional: Tutup'}</li>
          </ul>
        </Card>
      </div>

      <section id="tata-tertib" className="space-y-[16px]">
        <div className="flex items-center gap-2.5">
          <BookMarked className="w-5 h-5 text-[var(--accent-link)]" aria-hidden="true" />
          <h2 className="font-display text-[22px] font-semibold text-[var(--ink)]">
            {isEn ? 'Borrowing Rules' : 'Tata Tertib Peminjaman'}
          </h2>
        </div>

        <Card surface="subtle" className="p-[24px] space-y-[18px]">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-[14px]">
            <div className="p-[16px] rounded-[14px] bg-[var(--surface-elevated)] border border-[var(--hairline-subtle)]">
              <p className="text-[12px] font-medium text-[var(--ink-muted)]">
                {isEn ? 'Active Quota Limit' : 'Batas Kuota Aktif'}
              </p>
              <p className="mt-1 font-display text-[20px] font-semibold text-[var(--ink)]">
                {isEn ? 'Max 3 Books' : 'Maksimal 3 Buku'}
              </p>
              <p className="mt-1 text-[13px] text-[var(--ink-muted)]">
                {isEn
                  ? 'Includes requests awaiting librarian approval.'
                  : 'Termasuk pengajuan yang masih menunggu persetujuan pustakawan.'}
              </p>
            </div>
            <div className="p-[16px] rounded-[14px] bg-[var(--surface-elevated)] border border-[var(--hairline-subtle)]">
              <p className="text-[12px] font-medium text-[var(--ink-muted)]">
                {isEn ? 'Loan & Extension' : 'Masa Pinjam & Perpanjangan'}
              </p>
              <p className="mt-1 font-display text-[20px] font-semibold text-[var(--ink)]">
                {isEn ? '+7 Extra Days' : '+7 Hari Ekstra'}
              </p>
              <p className="mt-1 text-[13px] text-[var(--ink-muted)]">
                {isEn
                  ? 'Extensions may be requested once before the due date.'
                  : 'Perpanjangan dapat diajukan 1 kali sebelum tanggal jatuh tempo berakhir.'}
              </p>
            </div>
            <div className="p-[16px] rounded-[14px] bg-[var(--surface-elevated)] border border-[var(--hairline-subtle)]">
              <p className="text-[12px] font-medium text-[var(--ink-muted)]">
                {isEn ? 'Overdue Status' : 'Status Keterlambatan'}
              </p>
              <p className="mt-1 font-display text-[20px] font-semibold text-[var(--status-danger-text)]">
                {isEn ? 'Auto Overdue' : 'Otomatis Terlambat'}
              </p>
              <p className="mt-1 text-[13px] text-[var(--ink-muted)]">
                {isEn
                  ? 'Overdue loans can no longer be extended online.'
                  : 'Pinjaman yang melewati jatuh tempo tidak dapat diperpanjang secara daring.'}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 text-[14px] text-[var(--ink-secondary)] pt-1">
            <ShieldAlert className="w-5 h-5 text-[var(--status-warning-text)] shrink-0 mt-0.5" aria-hidden="true" />
            <p>
              {isEn
                ? 'Every loan and extension request requires librarian approval to keep physical stock and circulation records accurate.'
                : 'Setiap pengajuan peminjaman maupun perpanjangan memerlukan persetujuan pustakawan agar ketersediaan eksemplar fisik dan catatan sirkulasi tetap akurat.'}
            </p>
          </div>
        </Card>
      </section>

      <div className="flex flex-wrap gap-[12px]">
        <Button size="lg" onClick={() => onNavigate({ name: 'catalog' })}>
          {isEn ? 'Browse Catalog' : 'Jelajahi Katalog Buku'}
        </Button>
        <Button variant="outline" size="lg" onClick={() => onNavigate({ name: 'contact' })}>
          {isEn ? 'Contact Librarian' : 'Hubungi Pustakawan'}
        </Button>
      </div>
    </div>
  );
}
