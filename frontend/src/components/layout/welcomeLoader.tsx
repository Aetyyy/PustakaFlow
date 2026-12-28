'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Library } from 'lucide-react';

const SESSION_KEY = 'pf_welcome_shown';

export default function WelcomeLoader() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(SESSION_KEY)) return;
    } catch {
      // Ignore storage errors in private mode
    }
    setVisible(true);
    const timer = window.setTimeout(() => {
      try {
        sessionStorage.setItem(SESSION_KEY, '1');
      } catch {
        // Ignore storage errors
      }
      setVisible(false);
    }, 2100);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1, y: 0 }}
          exit={{ y: '-100%', opacity: 0.92 }}
          transition={{ duration: 0.65, ease: [0.76, 0, 0.24, 1] }}
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-hidden bg-[var(--canvas)]"
          aria-live="polite"
          aria-label="Memuat PustakaFlow"
        >
          {/* Subtle sliding accent curtain behind exit */}
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: '100%' }}
            transition={{ duration: 1.9, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-[var(--accent-primary)]/8 to-transparent"
            aria-hidden="true"
          />

          {/* Logo Filled with Rising Liquid — extra bottom overscan prevents bottom gap */}
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -28, scale: 0.96 }}
            transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex h-28 w-28 items-center justify-center overflow-hidden rounded-[28px] border border-[var(--hairline)] bg-[var(--canvas-parchment)] shadow-[var(--shadow-medium)]"
          >
            {/* Base Outline Icon (before liquid rises) */}
            <Library
              className="relative z-0 h-12 w-12 text-[var(--ink-muted)]/35"
              aria-hidden="true"
            />

            {/* Back Liquid Wave */}
            <motion.div
              initial={{ y: '78%' }}
              animate={{ y: '0%' }}
              transition={{ duration: 1.65, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-x-0 bottom-[-28%] h-[160%] w-[200%] opacity-60"
            >
              <svg
                className="h-full w-full text-[#2997FF] animate-liquid-wave-slow"
                viewBox="0 0 240 160"
                preserveAspectRatio="none"
              >
                <path
                  d="M0,26 C35,46 65,6 100,26 C135,46 170,6 205,26 C225,36 240,22 240,22 L240,160 L0,160 Z"
                  fill="currentColor"
                />
              </svg>
            </motion.div>

            {/* Front Liquid Wave */}
            <motion.div
              initial={{ y: '82%' }}
              animate={{ y: '2%' }}
              transition={{ duration: 1.55, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-x-0 bottom-[-28%] h-[160%] w-[200%]"
            >
              <svg
                className="h-full w-full text-[var(--accent-primary)] animate-liquid-wave"
                viewBox="0 0 240 160"
                preserveAspectRatio="none"
              >
                <path
                  d="M0,22 C30,4 60,42 90,22 C120,4 150,42 180,22 C210,4 240,42 240,22 L240,160 L0,160 Z"
                  fill="currentColor"
                />
              </svg>
            </motion.div>

            {/* Crisp White Icon Revealed Over Liquid */}
            <motion.div
              initial={{ opacity: 0.25 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.35, duration: 0.8 }}
              className="absolute inset-0 z-10 flex items-center justify-center"
            >
              <Library className="h-12 w-12 text-white drop-shadow-sm" aria-hidden="true" />
            </motion.div>
          </motion.div>

          {/* Wordmark with slide-up reveal */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -18 }}
            transition={{ delay: 0.14, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="mt-6 text-center"
          >
            <div className="overflow-hidden">
              <motion.h1
                initial={{ y: '100%' }}
                animate={{ y: '0%' }}
                transition={{ delay: 0.16, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                className="font-display text-2xl font-bold tracking-tight text-[var(--ink)]"
              >
                PustakaFlow
              </motion.h1>
            </div>
            <p className="mt-1.5 text-sm text-[var(--ink-muted)]">
              Selamat datang di Perpustakaan Digital
            </p>
          </motion.div>

          {/* Sliding Progress Rail */}
          <div className="mt-6 h-[3px] w-44 overflow-hidden rounded-full bg-[var(--hairline-subtle)]">
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: '0%' }}
              transition={{ duration: 1.75, ease: [0.22, 1, 0.36, 1] }}
              className="h-full w-full rounded-full bg-[var(--accent-primary)]"
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
