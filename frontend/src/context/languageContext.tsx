import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type Language = 'id' | 'en';

const LANG_STORAGE_KEY = 'pustakaflow_lang';

const TRANSLATIONS = {
  id: {
    // Nav & Profile
    navCatalog: 'Katalog Buku',
    navAbout: 'Tentang',
    navContact: 'Kontak',
    navDashboard: 'Dashboard Pinjaman',
    navAdmin: 'Panel Pustakawan',
    navSignIn: 'Masuk',
    navSignUp: 'Daftar',
    navSignOut: 'Keluar',
    navAccount: 'Akun',
    navLoansShort: 'Pinjaman',
    navCatalogShort: 'Katalog',
    navAdminShort: 'Admin',
    menuTheme: 'Tampilan',
    themeLight: 'Terang',
    themeDark: 'Gelap',
    menuLanguage: 'Bahasa',
    menuProfileSubtitle: 'Anggota Perpustakaan',
    menuAdminSubtitle: 'Pustakawan',

    // Catalog
    catalogEyebrow: 'Perpustakaan Digital',
    catalogHeroTitle: 'Koleksi buku pilihan, tertata untuk dibaca.',
    catalogHeroDesc:
      'Cari berdasarkan judul, penulis, atau ISBN. Pantau ketersediaan stok secara langsung sebelum mengajukan peminjaman.',
    catalogTotalTitles: 'Total Judul',
    catalogAvailable: 'Tersedia',
    catalogCategories: 'Kategori',
    searchLabel: 'Pencarian Judul atau Penulis',
    searchPlaceholder: 'Cari judul buku, nama penulis, atau ISBN...',
    filterCategory: 'Kategori',
    filterAllCategories: 'Semua Kategori',
    filterAvailability: 'Ketersediaan',
    filterAllStatus: 'Semua',
    filterOutOfStock: 'Stok Habis',
    filterButton: 'Filter',
    filterReset: 'Reset Filter',
    filterApply: 'Terapkan',
    filterSheetTitle: 'Filter Katalog',
    filterSheetDesc: 'Sesuaikan kategori dan status ketersediaan buku.',
    showingCount: 'Menampilkan',
    ofCount: 'dari',
    titlesUnit: 'judul buku',
    availableStockPrefix: 'Tersedia:',
    outOfStock: 'Stok Habis',
    emptyCatalogTitle: 'Buku tidak ditemukan',
    emptyCatalogDesc: 'Tidak ada koleksi yang cocok dengan kata kunci atau filter yang dipilih.',

    // Book Detail
    backToCatalog: 'Kembali ke Katalog',
    isbnLabel: 'ISBN',
    stockCodeLabel: 'Kode Stok',
    publisherLabel: 'Penerbit',
    yearLabel: 'Tahun Terbit',
    totalStockLabel: 'Total Stok',
    availableStockLabel: 'Stok Tersedia',
    pagesLabel: 'Halaman',
    languageLabel: 'Bahasa',
    synopsisLabel: 'Sinopsis',
    synopsisEmpty: 'Sinopsis belum tersedia untuk buku ini.',
    availabilityStatus: 'Status Ketersediaan',
    yourQuota: 'Kuota Peminjaman Anda',
    booksUnit: 'buku',
    copiesUnit: 'eks',
    borrowAction: 'Ajukan Peminjaman',
    borrowSubmitting: 'Mengirim Pengajuan...',
    signInToBorrow: 'Masuk untuk Ajukan Peminjaman',
    signInToBorrowHint: 'Anda perlu masuk dengan akun anggota untuk meminjam buku.',
    borrowSuccess: 'Pengajuan peminjaman berhasil dikirim dan menunggu persetujuan pustakawan.',
    viewDashboardLink: 'Pantau status di Dashboard Pinjaman',
    alreadyRequestedReason: 'Anda sudah memiliki pengajuan atau pinjaman aktif untuk buku ini.',
    outOfStockReason: 'Stok buku saat ini habis dan belum dapat dipinjam.',
    quotaFullReason: 'Kuota peminjaman Anda sudah penuh (3 dari 3 buku).',
    notRecorded: 'Tidak tercatat',
    byAuthor: 'Oleh',

    // Dashboard
    dashboardEyebrow: 'Dashboard Anggota',
    dashboardTitle: 'Peminjaman & Pengembalian',
    findMoreBooks: 'Cari Buku Lain',
    quotaTitle: 'Kuota Peminjaman Saat Ini',
    noOverdue: 'Tidak ada keterlambatan',
    overdueLabel: 'Terlambat',
    daysUnit: 'hari',
    quotaNote:
      'Maksimal 3 transaksi berstatus menunggu persetujuan, dipinjam, atau menunggu perpanjangan secara bersamaan.',
    tabOngoing: 'Sedang Berjalan',
    tabHistory: 'Riwayat',
    emptyOngoingTitle: 'Belum ada pinjaman berjalan',
    emptyOngoingDesc: 'Jelajahi katalog untuk menemukan buku yang ingin Anda pinjam.',
    emptyHistoryTitle: 'Belum ada riwayat peminjaman',
    emptyHistoryDesc: 'Buku yang sudah dikembalikan atau ditolak akan tercatat di sini.',
    browseCatalog: 'Jelajahi Katalog',
    requestedAt: 'Diajukan',
    borrowedAt: 'Dipinjam',
    dueDate: 'Jatuh tempo',
    returnedAt: 'Dikembalikan',
    adminNoteLabel: 'Catatan Pustakawan',
    requestExtension: 'Ajukan Perpanjangan (+7 Hari)',
    requestingExtension: 'Mengajukan...',
    extendedBadge: 'Diperpanjang 1x',
    extDisabledOverdue: 'Tidak dapat diperpanjang karena melewati jatuh tempo.',
    extDisabledPending: 'Menunggu persetujuan peminjaman.',
    extDisabledRequested: 'Pengajuan perpanjangan sedang ditinjau Admin.',
    extDisabledLimit: 'Batas perpanjangan (1x) telah digunakan.',

    // Status Badges
    statusPending: 'Menunggu Persetujuan',
    statusExtensionRequested: 'Menunggu Perpanjangan',
    statusActive: 'Dipinjam',
    statusReturned: 'Dikembalikan',
    statusRejected: 'Ditolak',

    // Auth
    loginTitle: 'Masuk ke PustakaFlow',
    loginDesc: 'Gunakan email dan kata sandi Anda untuk mengakses peminjaman atau panel pustakawan.',
    emailLabel: 'Alamat Email',
    passwordLabel: 'Kata Sandi',
    passwordPlaceholder: 'Masukkan kata sandi',
    nameLabel: 'Nama Lengkap',
    namePlaceholder: 'Masukkan nama lengkap',
    registerTitle: 'Daftar Anggota Baru',
    registerDesc: 'Buat akun anggota untuk mengajukan peminjaman dan memantau status buku.',
    registerSubmit: 'Buat Akun Anggota',
    registering: 'Mendaftarkan...',
    signingIn: 'Memproses...',
    noAccount: 'Belum memiliki akun?',
    registerLink: 'Daftar sebagai Anggota',
    hasAccount: 'Sudah memiliki akun?',
    loginLink: 'Masuk di sini',
    testAccountsTitle: 'Akun Uji Coba',
    showPassword: 'Tampilkan kata sandi',
    hidePassword: 'Sembunyikan kata sandi',

    // Footer
    footerDesc:
      'Sistem informasi perpustakaan digital untuk pencarian katalog, pengajuan peminjaman, perpanjangan masa baca, dan pengelolaan sirkulasi koleksi.',
    footerNav: 'Navigasi',
    footerAboutRules: 'Tentang & Tata Tertib',
    footerContactLocation: 'Kontak & Lokasi',
    footerHoursTitle: 'Lokasi & Jam Operasional',
    footerHoursText: 'Senin - Jumat: 08.00 - 17.00 WIB | Sabtu: 09.00 - 14.00 WIB',
    footerRight: 'Sistem Sirkulasi & Katalog Koleksi',
  },
  en: {
    // Nav & Profile
    navCatalog: 'Catalog',
    navAbout: 'About',
    navContact: 'Contact',
    navDashboard: 'Loan Dashboard',
    navAdmin: 'Librarian Panel',
    navSignIn: 'Sign In',
    navSignUp: 'Sign Up',
    navSignOut: 'Sign Out',
    navAccount: 'Account',
    navLoansShort: 'Loans',
    navCatalogShort: 'Catalog',
    navAdminShort: 'Admin',
    menuTheme: 'Appearance',
    themeLight: 'Light',
    themeDark: 'Dark',
    menuLanguage: 'Language',
    menuProfileSubtitle: 'Library Member',
    menuAdminSubtitle: 'Librarian',

    // Catalog
    catalogEyebrow: 'Digital Library',
    catalogHeroTitle: 'Curated books, ready when you are.',
    catalogHeroDesc:
      'Search by title, author, or ISBN. Check live stock availability before requesting a loan.',
    catalogTotalTitles: 'Total Titles',
    catalogAvailable: 'Available',
    catalogCategories: 'Categories',
    searchLabel: 'Search Title or Author',
    searchPlaceholder: 'Search book title, author name, or ISBN...',
    filterCategory: 'Category',
    filterAllCategories: 'All Categories',
    filterAvailability: 'Availability',
    filterAllStatus: 'All',
    filterOutOfStock: 'Out of Stock',
    filterButton: 'Filter',
    filterReset: 'Reset Filters',
    filterApply: 'Apply',
    filterSheetTitle: 'Filter Catalog',
    filterSheetDesc: 'Refine books by category and stock availability.',
    showingCount: 'Showing',
    ofCount: 'of',
    titlesUnit: 'titles',
    availableStockPrefix: 'Available:',
    outOfStock: 'Out of Stock',
    emptyCatalogTitle: 'No books found',
    emptyCatalogDesc: 'No titles match your current search query or selected filters.',

    // Book Detail
    backToCatalog: 'Back to Catalog',
    isbnLabel: 'ISBN',
    stockCodeLabel: 'Stock Code',
    publisherLabel: 'Publisher',
    yearLabel: 'Published Year',
    totalStockLabel: 'Total Stock',
    availableStockLabel: 'Available',
    pagesLabel: 'Pages',
    languageLabel: 'Language',
    synopsisLabel: 'Synopsis',
    synopsisEmpty: 'No synopsis is available for this title yet.',
    availabilityStatus: 'Availability Status',
    yourQuota: 'Your Borrow Quota',
    booksUnit: 'books',
    copiesUnit: 'copies',
    borrowAction: 'Request Loan',
    borrowSubmitting: 'Sending Request...',
    signInToBorrow: 'Sign In to Request Loan',
    signInToBorrowHint: 'Please sign in with a member account to borrow books.',
    borrowSuccess: 'Your loan request has been submitted and awaits librarian approval.',
    viewDashboardLink: 'Track status in Loan Dashboard',
    alreadyRequestedReason: 'You already have an active or pending loan for this book.',
    outOfStockReason: 'This book is currently out of stock.',
    quotaFullReason: 'Your borrow quota is full (3 of 3 books).',
    notRecorded: 'Not recorded',
    byAuthor: 'By',

    // Dashboard
    dashboardEyebrow: 'Member Dashboard',
    dashboardTitle: 'Loans & Returns',
    findMoreBooks: 'Browse More Books',
    quotaTitle: 'Current Borrow Quota',
    noOverdue: 'No overdue loans',
    overdueLabel: 'Overdue',
    daysUnit: 'days',
    quotaNote:
      'Maximum of 3 concurrent loans across pending approval, active, and extension requested statuses.',
    tabOngoing: 'Ongoing',
    tabHistory: 'History',
    emptyOngoingTitle: 'No ongoing loans',
    emptyOngoingDesc: 'Browse the catalog to find books you would like to borrow.',
    emptyHistoryTitle: 'No loan history yet',
    emptyHistoryDesc: 'Returned or rejected loans will appear here.',
    browseCatalog: 'Browse Catalog',
    requestedAt: 'Requested',
    borrowedAt: 'Borrowed',
    dueDate: 'Due date',
    returnedAt: 'Returned',
    adminNoteLabel: 'Librarian Note',
    requestExtension: 'Request Extension (+7 Days)',
    requestingExtension: 'Requesting...',
    extendedBadge: 'Extended 1x',
    extDisabledOverdue: 'Cannot extend because the due date has passed.',
    extDisabledPending: 'Waiting for loan approval.',
    extDisabledRequested: 'Extension request is under review.',
    extDisabledLimit: 'Extension limit (1x) has been used.',

    // Status Badges
    statusPending: 'Pending Approval',
    statusExtensionRequested: 'Extension Requested',
    statusActive: 'Borrowed',
    statusReturned: 'Returned',
    statusRejected: 'Rejected',

    // Auth
    loginTitle: 'Sign in to PustakaFlow',
    loginDesc: 'Use your email and password to access loans or the librarian panel.',
    emailLabel: 'Email Address',
    passwordLabel: 'Password',
    passwordPlaceholder: 'Enter your password',
    nameLabel: 'Full Name',
    namePlaceholder: 'Enter your full name',
    registerTitle: 'Create Member Account',
    registerDesc: 'Sign up as a member to request book loans and track due dates.',
    registerSubmit: 'Create Account',
    registering: 'Creating account...',
    signingIn: 'Signing in...',
    noAccount: "Don't have an account?",
    registerLink: 'Sign up as Member',
    hasAccount: 'Already have an account?',
    loginLink: 'Sign in here',
    testAccountsTitle: 'Demo Accounts',
    showPassword: 'Show password',
    hidePassword: 'Hide password',

    // Footer
    footerDesc:
      'Digital library platform for catalog discovery, loan requests, due-date extensions, and circulation management.',
    footerNav: 'Navigation',
    footerAboutRules: 'About & Rules',
    footerContactLocation: 'Contact & Location',
    footerHoursTitle: 'Location & Hours',
    footerHoursText: 'Mon - Fri: 08:00 - 17:00 WIB | Sat: 09:00 - 14:00 WIB',
    footerRight: 'Circulation & Catalog System',
  },
} as const;

export type TranslationKey = keyof typeof TRANSLATIONS.id;

interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: TranslationKey) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function getInitialLanguage(): Language {
  if (typeof window === 'undefined') return 'id';
  const stored = window.localStorage.getItem(LANG_STORAGE_KEY);
  if (stored === 'id' || stored === 'en') return stored;
  return 'id';
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(getInitialLanguage);

  useEffect(() => {
    document.documentElement.lang = language;
    window.localStorage.setItem(LANG_STORAGE_KEY, language);
  }, [language]);

  const triggerLangTransition = () => {
    const root = document.documentElement;
    root.classList.remove('lang-transitioning');
    void root.offsetWidth;
    root.classList.add('lang-transitioning');
    window.setTimeout(() => {
      root.classList.remove('lang-transitioning');
    }, 300);
  };

  const setLanguage = (next: Language) => {
    if (next === language) return;
    triggerLangTransition();
    setLanguageState(next);
  };
  const toggleLanguage = () => {
    triggerLangTransition();
    setLanguageState((prev) => (prev === 'id' ? 'en' : 'id'));
  };
  const t = (key: TranslationKey) => TRANSLATIONS[language][key];

  return (
    <LanguageContext.Provider value={{ language, setLanguage, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
