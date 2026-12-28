import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import Button from './button';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  centered?: boolean;
  children: ReactNode;
}

const HALF_RATIO = 0.58;
const FULL_RATIO = 0.92;
const FULL_THRESHOLD = 0.72;
const CLOSE_THRESHOLD = 0.3;

export default function Dialog({
  open,
  onClose,
  title,
  description,
  centered = false,
  children,
}: DialogProps) {
  const [isMobile, setIsMobile] = useState(false);
  const useSheet = isMobile && !centered;
  const [sheetHeight, setSheetHeight] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{
    startY: number;
    startHeight: number;
    lastY: number;
    lastTime: number;
  } | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (!open) {
      setSheetHeight(null);
      setIsDragging(false);
      dragRef.current = null;
      return;
    }
    if (useSheet) {
      setSheetHeight(Math.round(window.innerHeight * HALF_RATIO));
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, useSheet, onClose]);

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!useSheet) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const currentHeight = sheetHeight ?? Math.round(window.innerHeight * HALF_RATIO);
    dragRef.current = {
      startY: e.clientY,
      startHeight: currentHeight,
      lastY: e.clientY,
      lastTime: performance.now(),
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragRef.current || !useSheet) return;
    const delta = dragRef.current.startY - e.clientY;
    const maxH = Math.round(window.innerHeight * FULL_RATIO);
    const nextH = Math.max(120, Math.min(maxH, dragRef.current.startHeight + delta));
    dragRef.current.lastY = e.clientY;
    dragRef.current.lastTime = performance.now();
    setSheetHeight(nextH);
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragRef.current || !useSheet) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const vh = window.innerHeight;
    const currentH = sheetHeight ?? vh * HALF_RATIO;
    const dt = Math.max(1, performance.now() - dragRef.current.lastTime);
    const totalDelta = dragRef.current.startY - e.clientY;
    const velocity = (e.clientY - dragRef.current.lastY) / dt;
    const startedFull = dragRef.current.startHeight >= vh * FULL_THRESHOLD;
    dragRef.current = null;
    setIsDragging(false);

    if (currentH <= vh * CLOSE_THRESHOLD) {
      onClose();
      return;
    }
    if (startedFull && (totalDelta < -60 || velocity > 0.45)) {
      setSheetHeight(Math.round(vh * HALF_RATIO));
      return;
    }
    if (totalDelta > 120 || velocity < -0.45 || currentH >= vh * FULL_THRESHOLD) {
      setSheetHeight(Math.round(vh * FULL_RATIO));
      return;
    }
    if (!startedFull && (totalDelta < -120 || velocity > 0.65)) {
      onClose();
      return;
    }
    setSheetHeight(Math.round(vh * HALF_RATIO));
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="dialog-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className={`fixed inset-0 z-50 flex justify-center bg-black/50 backdrop-blur-[4px] ${
            centered
              ? 'items-center p-[18px]'
              : 'items-end sm:items-center p-0 sm:p-[18px]'
          }`}
          role="dialog"
          aria-modal="true"
          aria-labelledby="dialog-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            key="dialog-sheet"
            initial={useSheet ? { y: '100%' } : { y: 24, opacity: 0, scale: 0.98 }}
            animate={
              useSheet
                ? {
                    y: 0,
                    height: sheetHeight ?? `${Math.round(HALF_RATIO * 100)}dvh`,
                  }
                : { y: 0, opacity: 1, scale: 1 }
            }
            exit={useSheet ? { y: '100%' } : { y: 20, opacity: 0, scale: 0.98 }}
            transition={
              isDragging
                ? { duration: 0 }
                : { duration: 0.36, ease: [0.22, 1, 0.36, 1] }
            }
            className={`w-full sm:max-w-lg max-h-[90vh] flex flex-col bg-[var(--surface-elevated)] text-[var(--ink)] border border-[var(--hairline-subtle)] shadow-[var(--shadow-medium)] overflow-hidden ${
              centered ? 'max-w-md rounded-[18px]' : 'rounded-t-[24px] sm:rounded-[18px]'
            }`}
          >
            {/* Pinned Drag Handle + Header */}
            <div className="shrink-0 px-[20px] sm:px-[24px] pt-[18px] sm:pt-[22px] pb-[14px] border-b border-[var(--hairline-subtle)]">
              {!centered && (
                <div
                  aria-hidden="true"
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  className="sm:hidden w-full flex justify-center py-2.5 -mt-3 mb-1 touch-none select-none cursor-grab active:cursor-grabbing"
                >
                  <div className="w-12 h-1.5 rounded-full bg-[var(--hairline)]" />
                </div>
              )}
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 id="dialog-title" className="text-[19px] font-semibold text-[var(--ink)] leading-snug">
                    {title}
                  </h2>
                  {description && (
                    <p className="mt-1 text-[13px] text-[var(--ink-muted)]">{description}</p>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={onClose}
                  aria-label="Close dialog"
                  className="shrink-0 -mr-2 -mt-2"
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>
            </div>

            {/* Scrollable Content */}
            <div
              data-lenis-prevent
              className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-[20px] sm:px-[24px] py-[18px] pb-[max(24px,env(safe-area-inset-bottom))]"
            >
              {children}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
