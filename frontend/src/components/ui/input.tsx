import {
  Children,
  forwardRef,
  isValidElement,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type InputHTMLAttributes,
  type ReactElement,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BaseFieldProps {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Input = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement> & BaseFieldProps
>(function Input({ label, error, helperText, id, className, ...props }, ref) {
  const fieldId = id ?? (label ? `field-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);
  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={fieldId} className="block text-[13px] font-medium text-[var(--ink)]">
          {label}
        </label>
      )}
      <input
        ref={ref}
        id={fieldId}
        aria-invalid={error ? 'true' : undefined}
        className={cn(
          'w-full min-h-[48px] px-[16px] rounded-[12px] bg-[var(--surface-elevated)] border border-[var(--hairline)] text-[14px] text-[var(--ink)] placeholder:text-[var(--ink-muted)]',
          'transition-all duration-150 focus:border-[var(--accent-focus)] focus:outline-none focus:ring-3 focus:ring-[var(--accent-focus)]/15',
          error && 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/15',
          className
        )}
        {...props}
      />
      {error ? (
        <p role="alert" className="text-[12px] font-medium text-[var(--status-danger-text)]">
          {error}
        </p>
      ) : helperText ? (
        <p className="text-[12px] text-[var(--ink-muted)]">{helperText}</p>
      ) : null}
    </div>
  );
});

interface ParsedOption {
  value: string;
  label: ReactNode;
  disabled?: boolean;
}

function extractOptions(children: ReactNode): ParsedOption[] {
  const list: ParsedOption[] = [];
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return;
    const el = child as ReactElement<{
      value?: string | number;
      disabled?: boolean;
      children?: ReactNode;
    }>;
    if (el.type === 'option') {
      const val =
        el.props.value !== undefined
          ? String(el.props.value)
          : typeof el.props.children === 'string'
            ? el.props.children
            : '';
      list.push({
        value: val,
        label: el.props.children ?? val,
        disabled: el.props.disabled,
      });
    } else if (el.props?.children) {
      list.push(...extractOptions(el.props.children));
    }
  });
  return list;
}

export const Select = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement> & BaseFieldProps
>(function Select(
  { label, error, helperText, id, className, children, value, defaultValue, onChange, disabled, name, ...rest },
  ref
) {
  const fieldId = id ?? (label ? `select-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);

  const options = useMemo(() => extractOptions(children), [children]);
  const [internalValue, setInternalValue] = useState<string>(() =>
    value !== undefined
      ? String(value)
      : defaultValue !== undefined
        ? String(defaultValue)
        : options[0]?.value ?? ''
  );

  const currentValue = value !== undefined ? String(value) : internalValue;
  const selectedOption = options.find((o) => o.value === currentValue) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  const handleSelect = (nextVal: string) => {
    if (disabled) return;
    setInternalValue(nextVal);
    setOpen(false);
    if (onChange) {
      const synthetic = {
        target: { value: nextVal, name: name ?? '' },
        currentTarget: { value: nextVal, name: name ?? '' },
      } as ChangeEvent<HTMLSelectElement>;
      onChange(synthetic);
    }
  };

  return (
    <div className="w-full space-y-1.5" ref={containerRef}>
      {label && (
        <label htmlFor={fieldId} className="block text-[13px] font-medium text-[var(--ink)]">
          {label}
        </label>
      )}

      {/* Keep hidden native select for ref / form compatibility */}
      <select
        ref={ref}
        name={name}
        value={currentValue}
        onChange={onChange ?? (() => {})}
        disabled={disabled}
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
        {...rest}
      >
        {children}
      </select>

      <div className="relative">
        <button
          id={fieldId}
          type="button"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-invalid={error ? 'true' : undefined}
          onClick={() => !disabled && setOpen((v) => !v)}
          className={cn(
            'w-full min-h-[48px] px-[16px] rounded-[12px] bg-[var(--surface-elevated)]/90 border border-[var(--hairline)] text-[14px] text-[var(--ink)] backdrop-blur-md',
            'flex items-center justify-between gap-3 text-left transition-all duration-150 cursor-pointer',
            'hover:border-[var(--accent-primary)] focus:border-[var(--accent-focus)] focus:outline-none focus:ring-3 focus:ring-[var(--accent-focus)]/15',
            open && 'border-[var(--accent-focus)] ring-3 ring-[var(--accent-focus)]/15',
            disabled && 'cursor-not-allowed opacity-50',
            error && 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/15',
            className
          )}
        >
          <span className="truncate">{selectedOption?.label ?? ''}</span>
          <ChevronDown
            className={cn(
              'h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform duration-200',
              open && 'rotate-180 text-[var(--accent-primary)]'
            )}
            aria-hidden="true"
          />
        </button>

        <AnimatePresence>
          {open && (
            <motion.ul
              role="listbox"
              data-lenis-prevent
              initial={{ opacity: 0, y: 6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.98 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="absolute left-0 right-0 z-50 mt-2 max-h-[260px] overflow-y-auto overscroll-contain rounded-[16px] border border-[var(--hairline-subtle)] bg-[var(--surface-elevated)]/95 p-1.5 shadow-[var(--shadow-dropdown)] backdrop-blur-xl"
            >
              {options.map((opt) => {
                const selected = opt.value === currentValue;
                return (
                  <li key={opt.value} role="option" aria-selected={selected}>
                    <button
                      type="button"
                      disabled={opt.disabled}
                      onClick={() => handleSelect(opt.value)}
                      className={cn(
                        'flex w-full cursor-pointer items-center justify-between gap-2 rounded-[10px] px-3 py-2.5 text-left text-[14px] transition-colors',
                        selected
                          ? 'bg-[var(--accent-soft)] font-semibold text-[var(--accent-primary)]'
                          : 'text-[var(--ink)] hover:bg-[var(--canvas-parchment)]',
                        opt.disabled && 'cursor-not-allowed opacity-40'
                      )}
                    >
                      <span className="truncate">{opt.label}</span>
                      {selected && (
                        <Check className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
                      )}
                    </button>
                  </li>
                );
              })}
            </motion.ul>
          )}
        </AnimatePresence>
      </div>

      {error ? (
        <p role="alert" className="text-[12px] font-medium text-[var(--status-danger-text)]">
          {error}
        </p>
      ) : helperText ? (
        <p className="text-[12px] text-[var(--ink-muted)]">{helperText}</p>
      ) : null}
    </div>
  );
});

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement> & BaseFieldProps
>(function Textarea({ label, error, helperText, id, className, ...props }, ref) {
  const fieldId = id ?? (label ? `textarea-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);
  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={fieldId} className="block text-[13px] font-medium text-[var(--ink)]">
          {label}
        </label>
      )}
      <textarea
        ref={ref}
        id={fieldId}
        aria-invalid={error ? 'true' : undefined}
        className={cn(
          'w-full min-h-[104px] p-[16px] rounded-[12px] bg-[var(--surface-elevated)] border border-[var(--hairline)] text-[14px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] resize-y',
          'transition-colors duration-150 focus:border-[var(--accent-focus)] focus:outline-none focus:ring-3 focus:ring-[var(--accent-focus)]/15',
          error && 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/15',
          className
        )}
        {...props}
      />
      {error ? (
        <p role="alert" className="text-[12px] font-medium text-[var(--status-danger-text)]">
          {error}
        </p>
      ) : helperText ? (
        <p className="text-[12px] text-[var(--ink-muted)]">{helperText}</p>
      ) : null}
    </div>
  );
});

export default Input;
