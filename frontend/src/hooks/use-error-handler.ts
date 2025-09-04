/**
 * Error handling hook
 * Global error handling ve user-friendly error messages
 */
import { useCallback } from "react";
import { AxiosError } from "axios";
import { ApiError } from "@/lib/api";

/**
 * Error tipi tanımları
 */
export interface ErrorInfo {
  message: string;
  code?: string;
  statusCode?: number;
  details?: any;
}

/**
 * Error severity seviyeleri
 */
export type ErrorSeverity = "info" | "warning" | "error" | "critical";

/**
 * Error handling hook
 */
export const useErrorHandler = () => {
  /**
   * Error'ı parse eder ve user-friendly message döner
   */
  const parseError = useCallback((error: unknown): ErrorInfo => {
    // Axios error
    if (error instanceof AxiosError) {
      const apiError = error.response?.data as ApiError;
      const statusCode = error.response?.status;

      return {
        message: getErrorMessage(statusCode, apiError?.message),
        code: error.code,
        statusCode,
        details: apiError,
      };
    }

    // JavaScript Error
    if (error instanceof Error) {
      return {
        message: error.message || "Beklenmeyen bir hata oluştu",
        details: error,
      };
    }

    // String error
    if (typeof error === "string") {
      return {
        message: error,
      };
    }

    // Unknown error
    return {
      message: "Bilinmeyen bir hata oluştu",
      details: error,
    };
  }, []);

  /**
   * Error severity'sini belirler
   */
  const getErrorSeverity = useCallback(
    (errorInfo: ErrorInfo): ErrorSeverity => {
      const { statusCode } = errorInfo;

      if (!statusCode) return "error";

      if (statusCode >= 500) return "critical";
      if (statusCode >= 400 && statusCode < 500) return "warning";
      if (statusCode >= 300 && statusCode < 400) return "info";

      return "error";
    },
    []
  );

  /**
   * Error'ı handle eder ve uygun action'ları alır
   */
  const handleError = useCallback(
    (error: unknown, context?: string) => {
      const errorInfo = parseError(error);
      const severity = getErrorSeverity(errorInfo);

      // Console'a log
      console.error(
        `[${severity.toUpperCase()}] ${context || "Error"}:`,
        errorInfo
      );

      // Development ortamında detaylı log
      if (process.env.NODE_ENV === "development") {
        console.error("Error details:", error);
      }

      // TODO: Error tracking service'e gönder (Sentry, LogRocket, etc.)
      // trackError(errorInfo, context, severity);

      // TODO: Toast notification göster
      // showToast(errorInfo.message, severity);

      return errorInfo;
    },
    [parseError, getErrorSeverity]
  );

  /**
   * Async function'ları wrap eder ve error handling ekler
   */
  const withErrorHandling = useCallback(
    <T extends any[], R>(fn: (...args: T) => Promise<R>, context?: string) => {
      return async (...args: T): Promise<R | null> => {
        try {
          return await fn(...args);
        } catch (error) {
          handleError(error, context);
          return null;
        }
      };
    },
    [handleError]
  );

  /**
   * Retry logic ile function'ı wrap eder
   */
  const withRetry = useCallback(
    <T extends any[], R>(
      fn: (...args: T) => Promise<R>,
      maxRetries: number = 3,
      delay: number = 1000,
      context?: string
    ) => {
      return async (...args: T): Promise<R | null> => {
        let lastError: unknown;

        for (let attempt = 1; attempt <= maxRetries; attempt++) {
          try {
            return await fn(...args);
          } catch (error) {
            lastError = error;

            // Son deneme değilse bekle ve tekrar dene
            if (attempt < maxRetries) {
              console.warn(
                `${context || "Function"} failed, retrying (${attempt}/${maxRetries})...`
              );
              await new Promise(resolve =>
                setTimeout(resolve, delay * attempt)
              );
            }
          }
        }

        // Tüm denemeler başarısız oldu
        handleError(lastError, `${context} (after ${maxRetries} retries)`);
        return null;
      };
    },
    [handleError]
  );

  return {
    parseError,
    getErrorSeverity,
    handleError,
    withErrorHandling,
    withRetry,
  };
};

/**
 * HTTP status code'a göre user-friendly error message döner
 */
function getErrorMessage(statusCode?: number, apiMessage?: string): string {
  // API'den gelen message varsa onu kullan
  if (apiMessage) {
    return apiMessage;
  }

  // Status code'a göre default message'lar
  switch (statusCode) {
    case 400:
      return "Geçersiz istek. Lütfen bilgilerinizi kontrol edin.";
    case 401:
      return "Oturum süreniz dolmuş. Lütfen tekrar giriş yapın.";
    case 403:
      return "Bu işlem için yetkiniz bulunmuyor.";
    case 404:
      return "Aradığınız kaynak bulunamadı.";
    case 409:
      return "Bu işlem çakışma nedeniyle gerçekleştirilemedi.";
    case 422:
      return "Gönderilen veriler geçersiz. Lütfen kontrol edin.";
    case 429:
      return "Çok fazla istek gönderdiniz. Lütfen biraz bekleyin.";
    case 500:
      return "Sunucu hatası oluştu. Lütfen daha sonra tekrar deneyin.";
    case 502:
      return "Sunucu geçici olarak erişilemez durumda.";
    case 503:
      return "Servis geçici olarak kullanılamıyor.";
    case 504:
      return "İstek zaman aşımına uğradı. Lütfen tekrar deneyin.";
    default:
      return "Beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.";
  }
}

export default useErrorHandler;
