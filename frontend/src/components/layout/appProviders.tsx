'use client';

import { useEffect, type ReactNode } from 'react';
import { AuthProvider } from '@/context/authContext';
import { LibraryProvider } from '@/context/libraryContext';
import { ThemeProvider } from '@/context/themeContext';
import { LanguageProvider } from '@/context/languageContext';
import ErrorBoundary from '@/components/ui/errorBoundary';
import SmoothScrollProvider from '@/components/layout/smoothScrollProvider';
import ParallaxBackground from '@/components/layout/parallaxBackground';
import CustomCursor from '@/components/ui/customCursor';
import WelcomeLoader from '@/components/layout/welcomeLoader';

export default function AppProviders({ children }: { children: ReactNode }) {
  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => e.preventDefault();
    document.addEventListener('contextmenu', handleContextMenu);
    return () => document.removeEventListener('contextmenu', handleContextMenu);
  }, []);

  return (
    <ErrorBoundary>
      <ThemeProvider>
        <LanguageProvider>
          <AuthProvider>
            <LibraryProvider>
              <SmoothScrollProvider>
                <ParallaxBackground />
                <CustomCursor />
                <WelcomeLoader />
                {children}
              </SmoothScrollProvider>
            </LibraryProvider>
          </AuthProvider>
        </LanguageProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
