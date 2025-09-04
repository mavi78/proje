/**
 * Optimistic updates hook
 * TanStack Query ile optimistic updates ve rollback logic
 */
import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";

/**
 * Optimistic updates hook
 * Mutation'larda optimistic update ve rollback sağlar
 */
export const useOptimisticUpdates = () => {
  const queryClient = useQueryClient();

  /**
   * Optimistic update yapar ve rollback context'i döner
   */
  const optimisticUpdate = useCallback(
    <T>(queryKey: string[], updater: (oldData: T | undefined) => T) => {
      // Mevcut veriyi al (rollback için)
      const previousData = queryClient.getQueryData<T>(queryKey);

      // Optimistic update yap
      queryClient.setQueryData<T>(queryKey, updater);

      // Rollback fonksiyonu döner
      return {
        rollback: () => {
          queryClient.setQueryData(queryKey, previousData);
        },
        previousData,
      };
    },
    [queryClient]
  );

  /**
   * Liste'ye item ekler (optimistic)
   */
  const optimisticAdd = useCallback(
    <T extends { id: number | string }>(
      queryKey: string[],
      newItem: T,
      position: "start" | "end" = "end"
    ) => {
      return optimisticUpdate<T[]>(queryKey, oldData => {
        const currentData = oldData || [];
        return position === "start"
          ? [newItem, ...currentData]
          : [...currentData, newItem];
      });
    },
    [optimisticUpdate]
  );

  /**
   * Liste'den item siler (optimistic)
   */
  const optimisticRemove = useCallback(
    <T extends { id: number | string }>(
      queryKey: string[],
      itemId: number | string
    ) => {
      return optimisticUpdate<T[]>(queryKey, oldData => {
        const currentData = oldData || [];
        return currentData.filter(item => item.id !== itemId);
      });
    },
    [optimisticUpdate]
  );

  /**
   * Liste'deki item'ı günceller (optimistic)
   */
  const optimisticUpdateItem = useCallback(
    <T extends { id: number | string }>(
      queryKey: string[],
      itemId: number | string,
      updater: (item: T) => T
    ) => {
      return optimisticUpdate<T[]>(queryKey, oldData => {
        const currentData = oldData || [];
        return currentData.map(item =>
          item.id === itemId ? updater(item) : item
        );
      });
    },
    [optimisticUpdate]
  );

  /**
   * Single item'ı günceller (optimistic)
   */
  const optimisticUpdateSingle = useCallback(
    <T>(queryKey: string[], updater: (item: T) => T) => {
      return optimisticUpdate<T>(queryKey, oldData => {
        if (!oldData) return oldData as T;
        return updater(oldData);
      });
    },
    [optimisticUpdate]
  );

  /**
   * Appointment için optimistic updates
   */
  const appointmentOptimistic = {
    /**
     * Randevu oluşturma (optimistic)
     */
    create: (queryKey: string[], newAppointment: any) => {
      return optimisticAdd(queryKey, {
        ...newAppointment,
        id: `temp-${Date.now()}`, // Geçici ID
        status: "PENDING",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    },

    /**
     * Randevu durumu güncelleme (optimistic)
     */
    updateStatus: (
      queryKey: string[],
      appointmentId: number,
      newStatus: string
    ) => {
      return optimisticUpdateItem(queryKey, appointmentId, appointment => ({
        ...appointment,
        status: newStatus,
        updatedAt: new Date().toISOString(),
      }));
    },

    /**
     * Randevu silme (optimistic)
     */
    cancel: (queryKey: string[], appointmentId: number) => {
      return optimisticUpdateItem(queryKey, appointmentId, appointment => ({
        ...appointment,
        status: "CANCELLED",
        updatedAt: new Date().toISOString(),
      }));
    },
  };

  /**
   * User profile için optimistic updates
   */
  const profileOptimistic = {
    /**
     * Profil güncelleme (optimistic)
     */
    update: (queryKey: string[], updates: Partial<any>) => {
      return optimisticUpdateSingle(queryKey, (profile: unknown) => ({
        ...(profile || {}),
        ...updates,
        updatedAt: new Date().toISOString(),
      }));
    },
  };

  return {
    optimisticUpdate,
    optimisticAdd,
    optimisticRemove,
    optimisticUpdateItem,
    optimisticUpdateSingle,
    appointmentOptimistic,
    profileOptimistic,
  };
};

export default useOptimisticUpdates;
