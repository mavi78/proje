/**
 * Protected Route Component
 * Rol tabanlı route koruması sağlar
 */

"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Loader2, AlertTriangle } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

import { useAuthStore } from "@/stores/auth-store";
import {
  UserRole,
  hasPermission,
  type ProtectedRouteProps,
} from "@/types/auth";

/**
 * Loading component
 * Kimlik doğrulama kontrolü sırasında gösterilir
 */
const LoadingScreen = () => (
  <div className="from-primary-50 to-secondary-50 flex min-h-screen items-center justify-center bg-gradient-to-br">
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="text-center"
    >
      <Loader2 className="text-primary-600 mx-auto mb-4 h-8 w-8 animate-spin" />
      <p className="text-gray-600">Kimlik doğrulanıyor...</p>
    </motion.div>
  </div>
);

/**
 * Unauthorized component
 * Yetkisiz erişim durumunda gösterilir
 */
const UnauthorizedScreen = ({ requiredRole }: { requiredRole?: UserRole }) => {
  const router = useRouter();

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-red-50 to-orange-50 p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <Card className="border-0 shadow-lg">
          <CardContent className="p-6 text-center">
            <div className="mb-4">
              <AlertTriangle className="mx-auto mb-2 h-12 w-12 text-red-500" />
              <h2 className="text-xl font-semibold text-gray-900">
                Erişim Yetkisi Yok
              </h2>
            </div>

            <p className="mb-6 text-gray-600">
              Bu sayfaya erişim için{" "}
              {requiredRole ? (
                <span className="font-medium">
                  {requiredRole === UserRole.ADMIN && "yönetici"}
                  {requiredRole === UserRole.STAFF && "çalışan"}
                  {requiredRole === UserRole.CUSTOMER && "müşteri"}
                </span>
              ) : (
                "uygun"
              )}{" "}
              yetkisine sahip olmanız gerekiyor.
            </p>

            <div className="space-y-2">
              <Button
                onClick={() => router.back()}
                variant="outline"
                className="w-full"
              >
                Geri Dön
              </Button>
              <Button
                onClick={() => router.push("/")}
                className="bg-primary-600 hover:bg-primary-700 w-full"
              >
                Ana Sayfaya Git
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
};

/**
 * Protected Route bileşeni
 * Kimlik doğrulama ve rol tabanlı erişim kontrolü sağlar
 * @param children - Korunacak içerik
 * @param requiredRole - Gerekli kullanıcı rolü
 * @param fallback - Yetki yoksa gösterilecek içerik
 * @returns Korumalı route bileşeni
 */
export function ProtectedRoute({
  children,
  requiredRole,
  fallback,
}: ProtectedRouteProps) {
  const router = useRouter();
  const { user, isAuthenticated, isLoading } = useAuthStore();

  useEffect(() => {
    // Loading tamamlandıktan sonra kontrol et
    if (!isLoading) {
      // Kimlik doğrulama yapılmamışsa login'e yönlendir
      if (!isAuthenticated || !user) {
        router.push("/login");
        return;
      }

      // Rol kontrolü - gerekli rol varsa ve kullanıcı yetkisi yoksa
      if (requiredRole && !hasPermission(user.role, requiredRole)) {
        // Fallback component varsa onu göster, yoksa unauthorized screen
        if (!fallback) {
          return;
        }
      }
    }
  }, [isAuthenticated, user, isLoading, requiredRole, router, fallback]);

  // Loading durumu
  if (isLoading) {
    return <LoadingScreen />;
  }

  // Kimlik doğrulama yapılmamış
  if (!isAuthenticated || !user) {
    return <LoadingScreen />; // Router.push çalışana kadar loading göster
  }

  // Rol yetkisi yok
  if (requiredRole && !hasPermission(user.role, requiredRole)) {
    if (fallback) {
      return <>{fallback}</>;
    }
    return <UnauthorizedScreen requiredRole={requiredRole} />;
  }

  // Her şey tamam, içeriği göster
  return <>{children}</>;
}

/**
 * HOC (Higher Order Component) versiyonu
 * Component'leri protected route ile sarmalamak için
 */
export function withAuth<P extends object>(
  Component: React.ComponentType<P>,
  requiredRole?: UserRole
) {
  return function AuthenticatedComponent(props: P) {
    return (
      <ProtectedRoute requiredRole={requiredRole}>
        <Component {...props} />
      </ProtectedRoute>
    );
  };
}

/**
 * Role-based component renderer
 * Kullanıcı rolüne göre farklı component'ler gösterir
 */
interface RoleBasedProps {
  admin?: React.ReactNode;
  staff?: React.ReactNode;
  customer?: React.ReactNode;
  fallback?: React.ReactNode;
}

export function RoleBasedComponent({
  admin,
  staff,
  customer,
  fallback,
}: RoleBasedProps) {
  const { user, isAuthenticated } = useAuthStore();

  if (!isAuthenticated || !user) {
    return fallback || null;
  }

  switch (user.role) {
    case UserRole.ADMIN:
      return admin || fallback || null;
    case UserRole.STAFF:
      return staff || fallback || null;
    case UserRole.CUSTOMER:
      return customer || fallback || null;
    default:
      return fallback || null;
  }
}
