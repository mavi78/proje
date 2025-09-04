/**
 * Authentication Layout
 * Auth sayfaları için özel layout
 */

"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";

import { useAuthStore } from "@/stores/auth-store";
import { getDashboardRoute } from "@/types/auth";

interface AuthLayoutProps {
  children: React.ReactNode;
}

/**
 * Authentication layout component
 * Giriş yapmış kullanıcıları dashboard'a yönlendirir
 * @param children - Auth sayfaları içeriği
 */
export default function AuthLayout({ children }: AuthLayoutProps) {
  const router = useRouter();
  const { isAuthenticated, user, isLoading } = useAuthStore();

  useEffect(() => {
    // Loading tamamlandıktan sonra kontrol et
    if (!isLoading && isAuthenticated && user) {
      // Kullanıcı zaten giriş yapmışsa ana sayfaya yönlendir
      router.replace("/");
    }
  }, [isAuthenticated, user, isLoading, router]);

  // Loading durumunda loading göster
  if (isLoading) {
    return (
      <div className="from-primary-50 to-secondary-50 flex min-h-screen items-center justify-center bg-gradient-to-br">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center"
        >
          <div className="border-primary-600 mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-b-2"></div>
          <p className="text-gray-600">Yükleniyor...</p>
        </motion.div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      {children}
    </motion.div>
  );
}
