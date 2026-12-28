'use client';

import RoutedShell from '@/components/layout/routedShell';
import ProfilePage from '@/features/member/profilePage';
import { useAppNavigate } from '@/lib/routes';

export default function ProfilPage() {
  const navigate = useAppNavigate();
  return (
    <RoutedShell routeOverride={{ name: 'profile' }}>
      <ProfilePage onNavigate={navigate} />
    </RoutedShell>
  );
}
