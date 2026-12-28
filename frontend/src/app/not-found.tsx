'use client';

import RoutedShell from '@/components/layout/routedShell';
import NotFoundPage from '@/features/info/notFoundPage';
import { useAppNavigate } from '@/lib/routes';

export default function NotFoundRoute() {
  const navigate = useAppNavigate();
  return (
    <RoutedShell routeOverride={{ name: 'not-found' }}>
      <NotFoundPage onNavigate={navigate} />
    </RoutedShell>
  );
}
