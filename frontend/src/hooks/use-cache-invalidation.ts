/**
 * Cache invalidation hook
 * TanStack Query cache'lerini yönetmek için helper hook
 */
import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { queryKeys } from "@/lib/query-client";

/**
 * Cache invalidation hook
 */
export const useCacheInvalidation = () => {
  const queryClient = useQueryClient();

  /**
   * Belirli query key'leri invalidate et
   */
  const invalidateQueries = useCallback(
    (queryKey: readonly string[]) => {
      return queryClient.invalidateQueries({ queryKey });
    },
    [queryClient]
  );

  /**
   * Belirli query key'leri refetch et
   */
  const refetchQueries = useCallback(
    (queryKey: readonly string[]) => {
      return queryClient.refetchQueries({ queryKey });
    },
    [queryClient]
  );

  /**
   * Cache'den veri al
   */
  const getQueryData = useCallback(
    <T>(queryKey: readonly string[]): T | undefined => {
      return queryClient.getQueryData<T>(queryKey);
    },
    [queryClient]
  );

  /**
   * Cache'e veri set et
   */
  const setQueryData = useCallback(
    <T>(queryKey: readonly string[], data: T) => {
      queryClient.setQueryData<T>(queryKey, data);
    },
    [queryClient]
  );

  /**
   * Cache'den veri sil
   */
  const removeQueries = useCallback(
    (queryKey: readonly string[]) => {
      queryClient.removeQueries({ queryKey });
    },
    [queryClient]
  );

  /**
   * Tüm cache'i temizle
   */
  const clearCache = useCallback(() => {
    queryClient.clear();
  }, [queryClient]);

  /**
   * Appointment cache'lerini invalidate et
   */
  const invalidateAppointments = useCallback(() => {
    invalidateQueries(queryKeys.appointments.all());
    invalidateQueries(queryKeys.appointments.today());
    invalidateQueries(queryKeys.appointments.pending());
  }, [invalidateQueries]);

  /**
   * Service cache'lerini invalidate et
   */
  const invalidateServices = useCallback(() => {
    invalidateQueries(queryKeys.services.all());
    invalidateQueries(queryKeys.services.active());
    invalidateQueries(queryKeys.services.categories.all());
  }, [invalidateQueries]);

  /**
   * User cache'lerini invalidate et
   */
  const invalidateUsers = useCallback(() => {
    invalidateQueries(queryKeys.users.all());
    invalidateQueries(queryKeys.users.profile());
    invalidateQueries(queryKeys.auth.profile());
  }, [invalidateQueries]);

  /**
   * Staff cache'lerini invalidate et
   */
  const invalidateStaff = useCallback(() => {
    invalidateQueries(queryKeys.staff.all());
    invalidateQueries(queryKeys.staff.dashboard());
  }, [invalidateQueries]);

  return {
    // Generic functions
    invalidateQueries,
    refetchQueries,
    getQueryData,
    setQueryData,
    removeQueries,
    clearCache,

    // Domain-specific functions
    invalidateAppointments,
    invalidateServices,
    invalidateUsers,
    invalidateStaff,
  };
};

export default useCacheInvalidation;
