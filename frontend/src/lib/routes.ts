'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import type { AppRoute } from '@/components/layout/appShell';

export function routeToPath(route: AppRoute): string {
  switch (route.name) {
    case 'home':
      return '/';
    case 'catalog':
      return '/katalog';
    case 'book-detail':
      return `/books/${encodeURIComponent(route.bookId)}`;
    case 'dashboard':
      return '/dashboard';
    case 'profile':
      return '/profil';
    case 'admin':
      return '/admin';
    case 'admin-loans':
      return '/admin/loans';
    case 'admin-books':
      return '/admin/books';
    case 'admin-books-new':
      return '/admin/books/new';
    case 'admin-users':
      return '/admin/users';
    case 'admin-logs':
      return '/admin/logs';
    case 'login':
      return '/login';
    case 'register':
      return '/register';
    case 'about':
      return '/tentang';
    case 'contact':
      return '/kontak';
    default:
      return '/';
  }
}

export function parsePathToRoute(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return { name: 'home' };
  if (clean === '/katalog') return { name: 'catalog' };
  if (clean.startsWith('/books/')) {
    const bookId = decodeURIComponent(clean.slice('/books/'.length));
    if (bookId) return { name: 'book-detail', bookId };
  }
  if (clean === '/dashboard') return { name: 'dashboard' };
  if (clean === '/profil') return { name: 'profile' };
  if (clean === '/admin') return { name: 'admin' };
  if (clean === '/admin/loans') return { name: 'admin-loans' };
  if (clean === '/admin/books/new') return { name: 'admin-books-new' };
  if (clean === '/admin/books') return { name: 'admin-books' };
  if (clean === '/admin/users') return { name: 'admin-users' };
  if (clean === '/admin/logs') return { name: 'admin-logs' };
  if (clean === '/login') return { name: 'login' };
  if (clean === '/register') return { name: 'register' };
  if (clean === '/tentang') return { name: 'about' };
  if (clean === '/kontak') return { name: 'contact' };
  return { name: 'not-found' };
}

export function useAppNavigate() {
  const router = useRouter();
  return useCallback(
    (next: AppRoute) => {
      router.push(routeToPath(next));
    },
    [router]
  );
}
