'use client';

import { motion } from 'framer-motion';
import AdminPanelPage from '@/features/admin/adminPanelPage';
import { useAppNavigate } from '@/lib/routes';

export default function AdminBooksNewRoute() {
  const navigate = useAppNavigate();
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
    >
      <AdminPanelPage section="books-new" onNavigate={navigate} />
    </motion.div>
  );
}
