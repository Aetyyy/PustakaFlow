'use client';

import RoutedShell from '@/components/layout/routedShell';
import ContactPage from '@/features/info/contactPage';

export default function KontakPage() {
  return (
    <RoutedShell routeOverride={{ name: 'contact' }}>
      <ContactPage />
    </RoutedShell>
  );
}
