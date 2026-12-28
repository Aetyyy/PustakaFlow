import type { ReactNode } from 'react';
import { AlertCircle, BookOpen, RefreshCw } from 'lucide-react';
import { useLanguage } from '@/context/languageContext';
import Button from './button';
import Card from './card';

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: ReactNode;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  icon,
}: EmptyStateProps) {
  return (
    <Card surface="subtle" className="p-[36px] text-center flex flex-col items-center justify-center">
      <div className="w-12 h-12 rounded-full bg-[var(--accent-soft)] text-[var(--accent-link)] border border-[var(--accent-border)] flex items-center justify-center mb-[14px]">
        {icon ?? <BookOpen className="w-5 h-5" aria-hidden="true" />}
      </div>
      <h3 className="text-[17px] font-semibold text-[var(--ink)]">{title}</h3>
      <p className="mt-1.5 text-[14px] text-[var(--ink-muted)] max-w-md">{description}</p>
      {actionLabel && onAction && (
        <div className="mt-[20px]">
          <Button variant="outline" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      )}
    </Card>
  );
}

interface ErrorStateProps {
  message: string;
  onRetry: () => void;
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  const { language } = useLanguage();
  const isEn = language === 'en';
  return (
    <Card
      role="alert"
      className="p-[36px] text-center flex flex-col items-center justify-center border-[var(--status-danger-border)] bg-[var(--status-danger-bg)]"
    >
      <div className="w-12 h-12 rounded-full bg-[var(--surface-elevated)] text-[var(--status-danger-text)] flex items-center justify-center mb-[14px] border border-[var(--status-danger-border)]">
        <AlertCircle className="w-5 h-5" aria-hidden="true" />
      </div>
      <h3 className="text-[17px] font-semibold text-[var(--status-danger-text)]">
        {isEn ? 'Something went wrong' : 'Terjadi Kendala'}
      </h3>
      <p className="mt-1.5 text-[14px] text-[var(--status-danger-text)] max-w-md">{message}</p>
      <div className="mt-[20px]">
        <Button variant="destructive" onClick={onRetry}>
          <RefreshCw className="w-4 h-4" aria-hidden="true" />
          {isEn ? 'Try Again' : 'Coba Lagi'}
        </Button>
      </div>
    </Card>
  );
}
