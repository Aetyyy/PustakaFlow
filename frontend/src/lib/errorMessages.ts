export type AppLang = 'id' | 'en';

const ERROR_MAP: Record<string, { id: string; en: string }> = {
  ERR_EMAIL_EXISTS: {
    id: 'Email ini sudah terdaftar. Gunakan email lain.',
    en: 'This email is already registered. Please use another email.',
  },
  ERR_ISBN_EXISTS: {
    id: 'ISBN buku ini sudah ada di katalog.',
    en: 'A book with this ISBN already exists in the catalog.',
  },
  ERR_STOCK_CODE_EXISTS: {
    id: 'Kode stok buku ini sudah digunakan. Gunakan kode unik lain.',
    en: 'This stock code is already in use. Please choose a unique code.',
  },
  ERR_MEMBER_CODE_EXISTS: {
    id: 'Kode anggota ini sudah digunakan.',
    en: 'This member code is already in use.',
  },
  ERR_DUPLICATE_DATA: {
    id: 'Data unik yang Anda masukkan sudah digunakan. Periksa kembali isian Anda.',
    en: 'A unique value you entered is already in use. Please check your input.',
  },
  ERR_DATA_IN_USE: {
    id: 'Data ini masih terkait dengan data lain sehingga tidak dapat diproses.',
    en: 'This record is still linked to other data and cannot be processed.',
  },
  ERR_INVALID_INPUT: {
    id: 'Format data yang dikirim tidak valid. Periksa kembali isian Anda.',
    en: 'The submitted data format is invalid. Please check your input.',
  },
  ERR_DEMO_READONLY: {
    id: 'Akun demo hanya memiliki akses lihat (read-only).',
    en: 'Demo accounts have view-only access (read-only).',
  },
  ERR_SERVER: {
    id: 'Terjadi gangguan pada server. Silakan coba beberapa saat lagi.',
    en: 'A server error occurred. Please try again in a moment.',
  },
  'Invalid email or password': {
    id: 'Email atau kata sandi tidak sesuai.',
    en: 'Invalid email or password.',
  },
  'Account is inactive': {
    id: 'Akun Anda sedang dinonaktifkan. Hubungi pustakawan.',
    en: 'Your account is currently inactive. Please contact a librarian.',
  },
  'Missing authorization token': {
    id: 'Sesi Anda belum tersedia. Silakan masuk kembali.',
    en: 'Session token is missing. Please sign in again.',
  },
  'Invalid or expired token': {
    id: 'Sesi Anda telah berakhir. Silakan masuk kembali.',
    en: 'Your session has expired. Please sign in again.',
  },
  'Admin role required': {
    id: 'Akses ini khusus untuk pustakawan (admin).',
    en: 'This action requires librarian (admin) privileges.',
  },
  'Book not found': {
    id: 'Buku tidak ditemukan.',
    en: 'Book not found.',
  },
  'User not found': {
    id: 'Pengguna tidak ditemukan.',
    en: 'User not found.',
  },
  'Book is out of stock': {
    id: 'Stok buku saat ini sedang habis.',
    en: 'This book is currently out of stock.',
  },
};

export function getActiveLanguage(): AppLang {
  if (typeof window === 'undefined') return 'id';
  try {
    const stored = window.localStorage.getItem('pustakaflow_lang');
    if (stored === 'en') return 'en';
  } catch {
    // Ignore storage read errors
  }
  return 'id';
}

export function formatFriendlyError(raw: string, status?: number, lang?: AppLang): string {
  const activeLang = lang ?? getActiveLanguage();
  const trimmed = raw.trim();

  if (ERROR_MAP[trimmed]) {
    return ERROR_MAP[trimmed][activeLang];
  }

  const lower = trimmed.toLowerCase();
  if (lower.includes('duplicate key') || lower.includes('unique constraint')) {
    return ERROR_MAP.ERR_DUPLICATE_DATA[activeLang];
  }
  if (lower.includes('foreign key')) {
    return ERROR_MAP.ERR_DATA_IN_USE[activeLang];
  }
  if (lower.includes('invalid input syntax') || lower.includes('check constraint')) {
    return ERROR_MAP.ERR_INVALID_INPUT[activeLang];
  }
  if (lower.includes('failed to fetch') || lower.includes('networkerror')) {
    return activeLang === 'en'
      ? 'Cannot reach the server. Please check your connection and try again.'
      : 'Tidak dapat terhubung ke server. Periksa koneksi Anda lalu coba lagi.';
  }
  if (status === 401) return ERROR_MAP['Invalid or expired token'][activeLang];
  if (status === 403) {
    return activeLang === 'en'
      ? 'You do not have permission to perform this action.'
      : 'Anda tidak memiliki izin untuk melakukan tindakan ini.';
  }
  if (status === 404) {
    return activeLang === 'en' ? 'Requested data was not found.' : 'Data yang diminta tidak ditemukan.';
  }
  if (status && status >= 500) {
    return ERROR_MAP.ERR_SERVER[activeLang];
  }
  // Never expose raw SQL / constraint / table error internals
  if (
    lower.includes('sqlx') ||
    lower.includes('postgres') ||
    lower.includes('relation "') ||
    lower.includes('column "') ||
    lower.includes('constraint "')
  ) {
    return ERROR_MAP.ERR_SERVER[activeLang];
  }

  return trimmed || ERROR_MAP.ERR_SERVER[activeLang];
}
