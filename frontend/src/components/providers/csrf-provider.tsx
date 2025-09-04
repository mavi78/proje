/**
 * CSRF Provider Component
 * Uygulama başlatıldığında CSRF token'ını alır ve yönetir
 */
"use client";

import { useEffect } from "react";
import { getCsrfToken } from "@/lib/api/client";

/**
 * CSRF Provider
 * Uygulama yüklenirken CSRF token'ını alır
 */
export function CSRFProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Sayfa yüklendiğinde CSRF token'ını al
    const initializeCsrfToken = async () => {
      try {
        await getCsrfToken();
        console.log("✅ CSRF token initialized successfully");
      } catch (error) {
        console.error("❌ Failed to initialize CSRF token:", error);
        // CSRF token alınamazsa uygulama çalışmaya devam eder
        // İlk API çağrısında token tekrar alınmaya çalışılacak
      }
    };

    initializeCsrfToken();
  }, []);

  return <>{children}</>;
}

export default CSRFProvider;
