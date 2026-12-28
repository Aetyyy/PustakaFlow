'use client';

import RoutedShell from '@/components/layout/routedShell';
import CatalogPage from '@/features/catalog/catalogPage';
import { useAppNavigate } from '@/lib/routes';

export default function KatalogPage() {
  const navigate = useAppNavigate();
  return (
    <RoutedShell routeOverride={{ name: 'catalog' }}>
      <CatalogPage onSelectBook={(bookId) => navigate({ name: 'book-detail', bookId })} />
    </RoutedShell>
  );
}
