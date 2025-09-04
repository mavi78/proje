/**
 * Authentication provider component
 * Protected routes için authentication kontrolü sağlar
 * Role-based access control implementasyonu
 */
"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useAuthStore, useUserRole } from "@/stores/auth-store";
import { Loader2, Shield, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface AuthProviderProps {
  children: React.ReactNode;
  requiredRole?: "ADMIN" | "STAFF" | "CUSTOMER";
  fallback?: React.ReactNode;
}

/**
 * AuthProvider component
 * Kullanıcı authentication durumunu kontrol eder
 * Role-based access control sağlar
 */
export function AuthProvider({
  children,
  requiredRole,
  fallback,
}: AuthProviderProps) {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuthStore();
  const { isAdmin, isStaff, isCustomer, role } = useUserRole();

  // Loading state
  if (isLoading) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="flex min-h-screen items-center justify-center"
      >
        <div className="text-center">
          <Loader2 className="mx-auto mb-4 h-8 w-8 animate-spin" />
          <p className="text-muted-foreground">Yükleniyor...</p>
        </div>
      </motion.div>
    );
  }

  // Not authenticated
  if (!isAuthenticated) {
    if (fallback) {
      return <>{fallback}</>;
    }

    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex min-h-screen items-center justify-center p-4"
      >
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
            >
              <Shield className="text-muted-foreground mx-auto mb-4 h-12 w-12" />
            </motion.div>
            <CardTitle>Giriş Gerekli</CardTitle>
            <CardDescription>
              Bu sayfaya erişmek için giriş yapmanız gerekiyor
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <Button onClick={() => router.push("/login")} className="w-full">
                Giriş Yap
              </Button>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
            >
              <Button
                variant="outline"
                onClick={() => router.push("/register")}
                className="w-full"
              >
                Kayıt Ol
              </Button>
            </motion.div>
          </CardContent>
        </Card>
      </motion.div>
    );
  }

  // Role-based access control
  if (requiredRole) {
    const hasRequiredRole = (() => {
      switch (requiredRole) {
        case "ADMIN":
          return isAdmin;
        case "STAFF":
          return isStaff || isAdmin; // Admin tüm rollere erişebilir
        case "CUSTOMER":
          return isCustomer || isStaff || isAdmin; // Staff ve admin customer sayfalarına erişebilir
        default:
          return false;
      }
    })();

    if (!hasRequiredRole) {
      if (fallback) {
        return <>{fallback}</>;
      }

      return (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex min-h-screen items-center justify-center p-4"
        >
          <Card className="w-full max-w-md">
            <CardHeader className="text-center">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
              >
                <AlertTriangle className="mx-auto mb-4 h-12 w-12 text-orange-500" />
              </motion.div>
              <CardTitle>Erişim Reddedildi</CardTitle>
              <CardDescription>
                Bu sayfaya erişmek için yeterli yetkiniz yok
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="text-muted-foreground text-center text-sm"
              >
                <p>
                  Mevcut rolünüz: <strong>{role}</strong>
                </p>
                <p>
                  Gerekli rol: <strong>{requiredRole}</strong>
                </p>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
              >
                <Button onClick={() => router.push("/")} className="w-full">
                  Ana Sayfaya Dön
                </Button>
              </motion.div>
            </CardContent>
          </Card>
        </motion.div>
      );
    }
  }

  // Authenticated and authorized
  return <>{children}</>;
}

/**
 * Higher-order component for protecting routes
 * Hook olarak kullanım için
 */
export function withAuth<P extends object>(
  Component: React.ComponentType<P>,
  options?: {
    requiredRole?: "ADMIN" | "STAFF" | "CUSTOMER";
    fallback?: React.ReactNode;
  }
) {
  const ProtectedComponent = (props: P) => (
    <AuthProvider {...options}>
      <Component {...props} />
    </AuthProvider>
  );

  ProtectedComponent.displayName = `withAuth(${Component.displayName || Component.name})`;

  return ProtectedComponent;
}

export default AuthProvider;
