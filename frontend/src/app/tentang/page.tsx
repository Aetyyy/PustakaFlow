'use client';

import RoutedShell from '@/components/layout/routedShell';
import AboutPage from '@/features/info/aboutPage';
import { useAppNavigate } from '@/lib/routes';

export default function TentangPage() {
  const navigate = useAppNavigate();
  return (
    <RoutedShell routeOverride={{ name: 'about' }}>
      <AboutPage onNavigate={navigate} />
    </RoutedShell>
  );
}
