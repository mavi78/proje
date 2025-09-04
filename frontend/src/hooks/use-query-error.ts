/**
 * Query error handling hook
 * TanStack Query ile error handling ve retry logic
 */
import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { AxiosError } from "axios";
import { ApiError } from "@/lib/api";
import { useErrorHandler } from "./use-error-handler";

/**
 * Query error handling hook
 * TanStack Query error'larını handle eder
 */
export const useQueryError = () => {
  const queryClient = useQueryClient();
  const { handleError, parseError } = useErrorHandler();

  /**
   * Query error'ını handle eder
   */
  const handleQueryError = useCallback(
    (error: unknown, queryKey?: string[]) => {
      const errorInfo = parseError(error);

      // Query key ile context oluştur
      const context = queryKey ? `Query: ${queryKey.join(".")}` : "Query";

      // Error'ı handle et
      handleError(error, context);

      // Belirli error'larda cache'i temizle
      if (errorInfo.statusCode === 401) {
        // Unauthorized - tüm cache'i temizle
        queryClient.clear();
      }

      return errorInfo;
    },
    [handleError, parseError, queryClient]
  );

  /**
   * Mutation error'ını handle eder
   */
  const handleMutationError = useCallback(
    (error: unknown, mutationKey?: string) => {
      const errorInfo = parseError(error);

      // Mutation key ile context oluştur
      const context = mutationKey ? `Mutation: ${mutationKey}` : "Mutation";

      // Error'ı handle et
      handleError(error, context);

      return errorInfo;
    },
    [handleError, parseError]
  );

  /**
   * Network error'ını kontrol eder
   */
  const isNetworkError = useCallback((error: unknown): boolean => {
    if (error instanceof AxiosError) {
      return !error.response && error.code === "NETWORK_ERROR";
    }
    return false;
  }, []);

  /**
   * Retry yapılabilir error'ı kontrol eder
   */
  const isRetryableError = useCallback(
    (error: unknown): boolean => {
      if (error instanceof AxiosError) {
        const status = error.response?.status;

        // Network error'lar retry edilebilir
        if (isNetworkError(error)) return true;

        // 5xx server error'lar retry edilebilir
        if (status && status >= 500) return true;

        // 408 Request Timeout retry edilebilir
        if (status === 408) return true;

        // 429 Too Many Requests retry edilebilir (rate limiting)
        if (status === 429) return true;

        // 4xx client error'lar genellikle retry edilmez
        return false;
      }

      return false;
    },
    [isNetworkError]
  );

  /**
   * Error'a göre retry delay hesaplar
   */
  const getRetryDelay = useCallback(
    (attemptIndex: number, error?: unknown): number => {
      // Rate limiting için özel delay
      if (error instanceof AxiosError && error.response?.status === 429) {
        const retryAfter = error.response.headers["retry-after"];
        if (retryAfter) {
          return parseInt(retryAfter) * 1000; // Saniyeyi milisaniyeye çevir
        }
      }

      // Exponential backoff with jitter
      const baseDelay = 1000; // 1 saniye
      const maxDelay = 30000; // 30 saniye
      const exponentialDelay = baseDelay * Math.pow(2, attemptIndex);
      const jitter = Math.random() * 1000; // 0-1 saniye jitter

      return Math.min(exponentialDelay + jitter, maxDelay);
    },
    []
  );

  /**
   * Query retry logic
   */
  const shouldRetryQuery = useCallback(
    (failureCount: number, error: unknown): boolean => {
      // Maksimum 3 deneme
      if (failureCount >= 3) return false;

      // Retry edilebilir error'ı kontrol et
      return isRetryableError(error);
    },
    [isRetryableError]
  );

  /**
   * Mutation retry logic
   */
  const shouldRetryMutation = useCallback(
    (failureCount: number, error: unknown): boolean => {
      // Mutation'larda daha az retry
      if (failureCount >= 1) return false;

      // Sadece network error'larda retry yap
      return isNetworkError(error);
    },
    [isNetworkError]
  );

  return {
    handleQueryError,
    handleMutationError,
    isNetworkError,
    isRetryableError,
    getRetryDelay,
    shouldRetryQuery,
    shouldRetryMutation,
  };
};

export default useQueryError;
