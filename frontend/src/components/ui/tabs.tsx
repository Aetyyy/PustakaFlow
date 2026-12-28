import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export interface TabItem<T extends string> {
  value: T;
  label: string;
  count?: number;
}

interface TabsProps<T extends string> {
  items: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
}

export default function Tabs<T extends string>({
  items,
  value,
  onChange,
  ariaLabel,
}: TabsProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="inline-flex w-full sm:w-auto items-center gap-1 p-1 rounded-full bg-[var(--canvas-parchment)] border border-[var(--hairline-subtle)]"
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={cn(
              'relative flex-1 sm:flex-initial min-h-[44px] px-[20px] rounded-full text-[14px] font-medium cursor-pointer transition-colors duration-150 inline-flex items-center justify-center gap-2',
              active ? 'text-[var(--ink)]' : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
            )}
          >
            {active && (
              <motion.span
                layoutId="active-tab-pill"
                transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                className="absolute inset-0 rounded-full bg-[var(--surface-elevated)] shadow-[var(--shadow-subtle)] border border-[var(--hairline-subtle)]"
              />
            )}
            <span className="relative z-10">{item.label}</span>
            {typeof item.count === 'number' && (
              <span
                className={cn(
                  'relative z-10 px-2 py-0.5 rounded-full text-[12px] font-mono',
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-link)]'
                    : 'bg-[var(--hairline-subtle)] text-[var(--ink-secondary)]'
                )}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
