'use client';

import RoutedShell from '@/components/layout/routedShell';
import MemberDashboardPage from '@/features/member/memberDashboardPage';
import { useAppNavigate } from '@/lib/routes';

export default function DashboardPage() {
  const navigate = useAppNavigate();
  return (
    <RoutedShell routeOverride={{ name: 'dashboard' }}>
      <MemberDashboardPage onNavigate={navigate} />
    </RoutedShell>
  );
}
