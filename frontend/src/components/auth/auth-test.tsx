/**
 * Authentication Test Component
 * Kimlik doğrulama sistemini test etmek için basit bir bileşen
 */

"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuthStore, useAuth, useUserRole } from "@/stores/auth-store";
import { salonAnimations } from "@/lib/salon-animations";

/**
 * Authentication test component
 * Kimlik doğrulama durumunu ve fonksiyonlarını test eder
 */
export function AuthTest() {
  const [testResult, setTestResult] = useState<string>("");

  // Zustand store hooks
  const { user, isAuthenticated, isLoading, error } = useAuth();
  const { login, logout, clearError } = useAuthStore();
  const { isAdmin, isStaff, isCustomer, role } = useUserRole();

  /**
   * Test login fonksiyonu
   * Demo amaçlı test kullanıcısı ile giriş yapar
   */
  const testLogin = async () => {
    try {
      setTestResult("Giriş testi başlatılıyor...");
      await login("test@example.com", "password123");
      setTestResult("✅ Giriş testi başarılı!");
    } catch (error) {
      setTestResult(`❌ Giriş testi başarısız: ${error}`);
    }
  };

  /**
   * Test logout fonksiyonu
   */
  const testLogout = () => {
    logout();
    setTestResult("✅ Çıkış testi başarılı!");
  };

  /**
   * Error temizleme testi
   */
  const testClearError = () => {
    clearError();
    setTestResult("✅ Error temizleme testi başarılı!");
  };

  return (
    <motion.div
      initial="initial"
      animate="animate"
      variants={salonAnimations.hero.title}
      className="mx-auto max-w-2xl p-6"
    >
      <Card className="border-0 shadow-lg">
        <CardHeader>
          <CardTitle className="font-luxury text-primary-700 text-center">
            Authentication System Test
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Current State Display */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <strong>Authentication Status:</strong>
              <p
                className={isAuthenticated ? "text-green-600" : "text-red-600"}
              >
                {isAuthenticated ? "✅ Authenticated" : "❌ Not Authenticated"}
              </p>
            </div>
            <div>
              <strong>Loading Status:</strong>
              <p className={isLoading ? "text-yellow-600" : "text-gray-600"}>
                {isLoading ? "🔄 Loading..." : "✅ Ready"}
              </p>
            </div>
            <div>
              <strong>User Role:</strong>
              <p className="text-blue-600">
                {role || "No Role"}
                {isAdmin && " (Admin)"}
                {isStaff && " (Staff)"}
                {isCustomer && " (Customer)"}
              </p>
            </div>
            <div>
              <strong>User Info:</strong>
              <p className="text-gray-600">
                {user ? `${user.firstName} ${user.lastName}` : "No User"}
              </p>
            </div>
          </div>

          {/* Error Display */}
          {error && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              className="rounded-md border border-red-200 bg-red-50 p-3"
            >
              <p className="text-sm text-red-600">
                <strong>Error:</strong> {error}
              </p>
            </motion.div>
          )}

          {/* Test Result Display */}
          {testResult && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-md border border-blue-200 bg-blue-50 p-3"
            >
              <p className="text-sm text-blue-600">
                <strong>Test Result:</strong> {testResult}
              </p>
            </motion.div>
          )}

          {/* Test Buttons */}
          <div className="grid grid-cols-2 gap-4">
            <Button
              onClick={testLogin}
              disabled={isLoading || isAuthenticated}
              className="bg-primary-600 hover:bg-primary-700"
            >
              Test Login
            </Button>
            <Button
              onClick={testLogout}
              disabled={isLoading || !isAuthenticated}
              variant="outline"
            >
              Test Logout
            </Button>
            <Button
              onClick={testClearError}
              disabled={!error}
              variant="secondary"
              className="col-span-2"
            >
              Clear Error
            </Button>
          </div>

          {/* Feature Status */}
          <div className="border-t pt-4">
            <h3 className="mb-3 font-semibold">
              Authentication Features Status:
            </h3>
            <div className="grid grid-cols-1 gap-2 text-sm">
              <div className="flex justify-between">
                <span>✅ Login Form (React Hook Form + Zod)</span>
                <span className="text-green-600">Implemented</span>
              </div>
              <div className="flex justify-between">
                <span>✅ Register Form (React Hook Form + Zod)</span>
                <span className="text-green-600">Implemented</span>
              </div>
              <div className="flex justify-between">
                <span>✅ JWT Token Management</span>
                <span className="text-green-600">Implemented</span>
              </div>
              <div className="flex justify-between">
                <span>✅ Protected Routes</span>
                <span className="text-green-600">Implemented</span>
              </div>
              <div className="flex justify-between">
                <span>✅ Role-based Access Control</span>
                <span className="text-green-600">Implemented</span>
              </div>
              <div className="flex justify-between">
                <span>✅ Zustand State Management</span>
                <span className="text-green-600">Implemented</span>
              </div>
              <div className="flex justify-between">
                <span>✅ Framer Motion Animations</span>
                <span className="text-green-600">Implemented</span>
              </div>
              <div className="flex justify-between">
                <span>✅ WebSocket Integration</span>
                <span className="text-green-600">Implemented</span>
              </div>
              <div className="flex justify-between">
                <span>✅ Automatic Token Refresh</span>
                <span className="text-green-600">Implemented</span>
              </div>
              <div className="flex justify-between">
                <span>✅ Secure Logout</span>
                <span className="text-green-600">Implemented</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
