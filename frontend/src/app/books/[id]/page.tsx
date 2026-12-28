'use client';

import { useParams } from 'next/navigation';
import RoutedShell from '@/components/layout/routedShell';
import BookDetailPage from '@/features/catalog/bookDetailPage';
import { useAppNavigate } from '@/lib/routes';

export default function BookDetailRoute() {
  const params = useParams<{ id: string }>();
  const navigate = useAppNavigate();
  const rawId = Array.isArray(params?.id) ? params.id[0] : params?.id ?? '';
  const bookId = decodeURIComponent(rawId);

  return (
    <RoutedShell routeOverride={{ name: 'book-detail', bookId }}>
      <BookDetailPage bookId={bookId} onNavigate={navigate} />
    </RoutedShell>
  );
}
