import type { ReactNode } from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';
import { cn } from '@/lib/utils';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive' | 'dark';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

interface ButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  pill?: boolean;
  children: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-primary-hover)] border border-transparent',
  secondary:
    'bg-[var(--canvas-parchment)] text-[var(--ink)] border border-[var(--hairline-subtle)] hover:bg-[var(--hairline-subtle)]',
  outline:
    'bg-[var(--surface-pearl)] text-[var(--ink)] border border-[var(--hairline)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-link)]',
  ghost:
    'bg-transparent text-[var(--ink-secondary)] border border-transparent hover:bg-[var(--canvas-parchment)] hover:text-[var(--ink)]',
  destructive:
    'bg-[#DC2626] text-white hover:bg-[#B91C1C] border border-transparent',
  dark:
    'bg-[#1D1D1F] text-white hover:bg-[#2C2C2E] dark:bg-[#F5F5F7] dark:text-[#1D1D1F] dark:hover:bg-[#E5E5EA] border border-transparent',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'min-h-[44px] px-[16px] text-[13px] font-medium',
  md: 'min-h-[44px] px-[20px] text-[14px] font-medium',
  lg: 'min-h-[48px] px-[26px] text-[15px] font-medium',
  icon: 'min-h-[44px] min-w-[44px] p-0',
};

export default function Button({
  variant = 'primary',
  size = 'md',
  pill = true,
  className,
  type = 'button',
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <motion.button
      type={type}
      disabled={disabled}
      whileHover={disabled ? undefined : { scale: 1.015 }}
      whileTap={disabled ? undefined : { scale: 0.94 }}
      transition={{ type: 'spring', stiffness: 500, damping: 28 }}
      className={cn(
        'inline-flex items-center justify-center gap-2 cursor-pointer select-none transition-colors duration-150',
        'disabled:opacity-45 disabled:cursor-not-allowed',
        pill || size === 'icon' ? 'rounded-full' : 'rounded-[10px]',
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...props}
    >
      {children}
    </motion.button>
  );
}
