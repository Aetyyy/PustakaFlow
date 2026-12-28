import type { Loan } from '@/types/library';

export type EffectiveLoanStatus =
  | 'PENDING_APPROVAL'
  | 'ACTIVE'
  | 'EXTENSION_REQUESTED'
  | 'OVERDUE'
  | 'RETURNED'
  | 'REJECTED';

// Overdue is calculated dynamically whenever data is rendered (PRD §5.4).
export function isLoanOverdue(loan: Loan, referenceDate: Date = new Date()): boolean {
  if (loan.status !== 'ACTIVE' && loan.status !== 'EXTENSION_REQUESTED') {
    return false;
  }
  if (!loan.dueDate) return false;
  const due = new Date(loan.dueDate);
  const ref = new Date(referenceDate);
  due.setHours(23, 59, 59, 999);
  return ref.getTime() > due.getTime();
}

export function getEffectiveLoanStatus(
  loan: Loan,
  referenceDate: Date = new Date()
): EffectiveLoanStatus {
  if (isLoanOverdue(loan, referenceDate)) {
    return 'OVERDUE';
  }
  return loan.status;
}

export function getDaysDelta(isoDate?: string, referenceDate: Date = new Date()): number {
  if (!isoDate) return 0;
  const target = new Date(isoDate);
  const ref = new Date(referenceDate);
  target.setHours(0, 0, 0, 0);
  ref.setHours(0, 0, 0, 0);
  const diffMs = target.getTime() - ref.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function isQuotaOccupyingStatus(status: Loan['status']): boolean {
  return status === 'PENDING_APPROVAL' || status === 'ACTIVE' || status === 'EXTENSION_REQUESTED';
}

export function canRequestRenewal(loan: Loan, referenceDate: Date = new Date()): boolean {
  return (
    loan.status === 'ACTIVE' &&
    loan.extensionCount < 1 &&
    !isLoanOverdue(loan, referenceDate)
  );
}
