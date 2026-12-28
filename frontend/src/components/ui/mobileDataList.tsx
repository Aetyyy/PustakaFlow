import { useState, type ReactNode } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import Card from './card';

export interface MobileDataField {
  label: string;
  value: ReactNode;
}

export interface MobileDataRow {
  id: string;
  primaryLabel: string;
  primaryValue: ReactNode;
  fields: MobileDataField[];
  actions?: ReactNode;
}

interface MobileDataListProps {
  rows: MobileDataRow[];
  actionLabel?: string;
}

export default function MobileDataList({ rows, actionLabel = 'Action' }: MobileDataListProps) {
  const [expandedId, setExpandedId] = useState<string | null>(rows[0]?.id ?? null);

  return (
    <Card surface="white" className="overflow-hidden divide-y divide-[var(--hairline-subtle)]">
      {rows.map((row) => {
        const isOpen = expandedId === row.id;
        return (
          <div key={row.id} className="transition-colors">
            <button
              type="button"
              onClick={() => setExpandedId((prev) => (prev === row.id ? null : row.id))}
              aria-expanded={isOpen}
              className={cn(
                'w-full px-4 py-3.5 flex items-center gap-3 text-left cursor-pointer transition-colors min-h-[56px]',
                isOpen
                  ? 'bg-[var(--canvas-parchment)]/60'
                  : 'hover:bg-[var(--canvas-parchment)]/40'
              )}
            >
              <span
                className={cn(
                  'w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors',
                  isOpen
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'bg-[var(--accent-soft)] text-[var(--accent-link)]'
                )}
              >
                {isOpen ? (
                  <ChevronUp className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-4 h-4" aria-hidden="true" />
                )}
              </span>

              <span className="w-[72px] shrink-0 text-[12px] font-semibold text-[var(--ink-secondary)]">
                {row.primaryLabel}
              </span>

              <span
                className={cn(
                  'flex-1 min-w-0 text-[13px] truncate',
                  isOpen
                    ? 'font-semibold text-[var(--ink)]'
                    : 'font-medium text-[var(--accent-link)]'
                )}
              >
                {row.primaryValue}
              </span>
            </button>

            {isOpen && (
              <div className="px-4 pb-4 pt-1 pl-[56px] space-y-2.5 bg-[var(--canvas-parchment)]/40">
                {row.fields.map((field) => (
                  <div key={field.label} className="flex items-start gap-3 text-[13px]">
                    <span className="w-[72px] shrink-0 font-semibold text-[var(--ink-secondary)] text-[12px] pt-0.5">
                      {field.label}
                    </span>
                    <div className="flex-1 min-w-0 text-[var(--ink)] break-words">
                      {field.value}
                    </div>
                  </div>
                ))}

                {row.actions && (
                  <div className="flex items-center gap-3 pt-1.5">
                    <span className="w-[72px] shrink-0 font-semibold text-[var(--ink-secondary)] text-[12px]">
                      {actionLabel}
                    </span>
                    <div className="flex flex-wrap items-center gap-2">{row.actions}</div>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </Card>
  );
}
