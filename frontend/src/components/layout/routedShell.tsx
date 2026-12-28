'use client';

import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { usePathname } from 'next/navigation';
import AppShell, { type AppRoute } from '@/components/layout/appShell';
import { parsePathToRoute, useAppNavigate } from '@/lib/routes';

export default function RoutedShell({
  routeOverride,
  children,
}: {
  routeOverride?: AppRoute;
  children: ReactNode;
}) {
  const pathname = usePathname() || '/';
  const navigate = useAppNavigate();
  const route = routeOverride ?? parsePathToRoute(pathname);

  return (
    <AppShell route={route} onNavigate={navigate}>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </motion.div>
    </AppShell>
  );
}
