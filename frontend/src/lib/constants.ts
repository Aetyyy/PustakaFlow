export const MAX_BORROW_LIMIT = 3;
export const LOAN_DAYS = 7;
export const EXTEND_DAYS = 7;

export const DEMO_ACCOUNT_EMAILS = ['admin@pustakaflow.id', 'anggota@pustakaflow.id'] as const;

export function isDemoAccountEmail(email?: string | null): boolean {
  if (!email) return false;
  return (DEMO_ACCOUNT_EMAILS as readonly string[]).includes(email.trim().toLowerCase());
}

export const BOOK_CATEGORIES = [
  'Teknologi',
  'Sastra',
  'Sains',
  'Sejarah',
  'Desain',
  'Ekonomi',
  'Agama',
  'Psikologi',
  'Pendidikan',
  'Fiksi',
  'Lainnya',
] as const;
