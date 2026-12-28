import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export {
  canRequestRenewal,
  getDaysDelta,
  getEffectiveLoanStatus,
  isLoanOverdue,
  isQuotaOccupyingStatus,
  type EffectiveLoanStatus,
} from './loanHelpers';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDateID(isoDate?: string): string {
  if (!isoDate) return '-';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function addDaysISO(baseDate: Date | string, days: number): string {
  const date = typeof baseDate === 'string' ? new Date(baseDate) : new Date(baseDate.getTime());
  date.setDate(date.getDate() + days);
  return date.toISOString();
}
