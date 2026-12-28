import { AlertTriangle, BookOpen, CheckCircle2, Clock, RotateCcw, XCircle } from 'lucide-react';
import type { Loan } from '@/types/library';
import { getDaysDelta, getEffectiveLoanStatus } from '@/lib/loanHelpers';
import { useLanguage } from '@/context/languageContext';
import Badge from '@/components/ui/badge';

interface LoanStatusBadgeProps {
  loan: Loan;
  showOverdueDays?: boolean;
}

export default function LoanStatusBadge({ loan, showOverdueDays = true }: LoanStatusBadgeProps) {
  const { t } = useLanguage();
  const effectiveStatus = getEffectiveLoanStatus(loan);
  const daysDelta = getDaysDelta(loan.dueDate);

  switch (effectiveStatus) {
    case 'OVERDUE':
      return (
        <Badge variant="errorSolid">
          <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
          {showOverdueDays && daysDelta < 0
            ? `${t('overdueLabel')} (${Math.abs(daysDelta)} ${t('daysUnit')})`
            : t('overdueLabel')}
        </Badge>
      );
    case 'PENDING_APPROVAL':
      return (
        <Badge variant="warning">
          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
          {t('statusPending')}
        </Badge>
      );
    case 'EXTENSION_REQUESTED':
      return (
        <Badge variant="primary">
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          {t('statusExtensionRequested')}
        </Badge>
      );
    case 'ACTIVE':
      return (
        <Badge variant="accent">
          <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
          {t('statusActive')}
        </Badge>
      );
    case 'RETURNED':
      return (
        <Badge variant="success">
          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
          {t('statusReturned')}
        </Badge>
      );
    case 'REJECTED':
      return (
        <Badge variant="error">
          <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
          {t('statusRejected')}
        </Badge>
      );
  }
}
