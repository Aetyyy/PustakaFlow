'use client';

import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/authContext';
import LoginPage from '@/features/auth/loginPage';
import { useAppNavigate } from '@/lib/routes';

export default function LoginRoute() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const navigate = useAppNavigate();

  useEffect(() => {
    if (isLoading || !user) return;
    router.replace(user.role === 'ADMIN' ? '/admin' : '/dashboard');
  }, [isLoading, user, router]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className="relative z-10"
    >
      <LoginPage onNavigate={navigate} />
    </motion.div>
  );
}
