import type { ReactNode } from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';
import { cn } from '@/lib/utils';

interface CardProps extends Omit<HTMLMotionProps<'div'>, 'children'> {
  surface?: 'white' | 'subtle' | 'dark';
  disableReveal?: boolean;
  children: ReactNode;
}

export default function Card({
  surface = 'white',
  disableReveal = false,
  className,
  children,
  ...props
}: CardProps) {
  return (
    <motion.div
      initial={disableReveal ? false : { opacity: 0, y: 18 }}
      whileInView={disableReveal ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: false, amount: 0.06 }}
      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        'rounded-[18px] border md:backdrop-blur-md transition-colors duration-200',
        surface === 'white' && 'bg-[var(--surface-elevated)]/92 md:bg-[var(--surface-elevated)]/78 border-[var(--hairline-subtle)] shadow-[var(--shadow-subtle)]',
        surface === 'subtle' && 'bg-[var(--canvas-parchment)]/92 md:bg-[var(--canvas-parchment)]/72 border-[var(--hairline-subtle)]',
        surface === 'dark' && 'bg-[#1D1D1F]/92 md:bg-[#1D1D1F]/80 border-[#3A3A3C] text-[#F5F5F7]',
        className
      )}
      {...props}
    >
      {children}
    </motion.div>
  );
}
