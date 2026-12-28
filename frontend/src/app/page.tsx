'use client';

import RoutedShell from '@/components/layout/routedShell';
import LandingPage from '@/features/home/landingPage';
import { useAppNavigate } from '@/lib/routes';

export default function HomePage() {
  const navigate = useAppNavigate();
  return (
    <RoutedShell routeOverride={{ name: 'home' }}>
      <LandingPage onNavigate={navigate} />
    </RoutedShell>
  );
}
