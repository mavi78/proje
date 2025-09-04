/**
 * Cache management hooks
 * TanStack Query cache yönetimi ve optimizasyon
 */
import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { queryKeys } from "@/lib/query-client";
import type { Appointment, Service, User } from "@/types";

/**
 * Cache management hook
 * Query cache'ini yönetmek için utility fonksiyonlar
 */
export const useCacheManagement = () => {
  const queryClient = useQueryClient();

  /**
   * Belirli query'leri invalidate et
   */
  const invalidateQueries = useCallback(
    (queryKey: readonly string[] | readonly unknown[]) => {
      return queryClient.invalidateQueries({ queryKey });
    },
    [queryClient]
  );

  /**
   * Belirli query'leri refetch et
   */
  const refetchQueries = useCallback(
    (queryKey: readonly string[] | readonly unknown[]) => {
      return queryClient.refetchQueries({ queryKey });
    },
    [queryClient]
  );

  /**
   * Cache'den veri al
   */
  const getQueryData = useCallback(
    <T>(queryKey: readonly string[] | readonly unknown[]): T | undefined => {
      return queryClient.getQueryData<T>(queryKey);
    },
    [queryClient]
  );

  /**
   * Cache'e veri set et
   */
  const setQueryData = useCallback(
    <T>(
      queryKey: readonly string[] | readonly unknown[],
      data: T | ((oldData: T | undefined) => T | undefined)
    ) => {
      return queryClient.setQueryData<T>(queryKey, data);
    },
    [queryClient]
  );

  /**
   * Query'yi cache'den kaldır
   */
  const removeQueries = useCallback(
    (queryKey: readonly string[] | readonly unknown[]) => {
      return queryClient.removeQueries({ queryKey });
    },
    [queryClient]
  );

  /**
   * Tüm cache'i temizle
   */
  const clearCache = useCallback(() => {
    return queryClient.clear();
  }, [queryClient]);

  /**
   * Cache durumunu al
   */
  const getCacheStatus = useCallback(() => {
    const cache = queryClient.getQueryCache();
    const queries = cache.getAll();

    return {
      totalQueries: queries.length,
      activeQueries: queries.filter(q => q.getObserversCount() > 0).length,
      staleQueries: queries.filter(q => q.isStale()).length,
      fetchingQueries: queries.filter(q => q.state.fetchStatus === "fetching")
        .length,
    };
  }, [queryClient]);

  /**
   * Eski cache'leri temizle
   */
  const cleanupStaleCache = useCallback(() => {
    const cache = queryClient.getQueryCache();
    const queries = cache.getAll();

    // 1 saatten eski ve observer'ı olmayan query'leri temizle
    const oneHourAgo = Date.now() - 60 * 60 * 1000;

    queries.forEach(query => {
      if (
        query.getObserversCount() === 0 &&
        query.state.dataUpdatedAt < oneHourAgo
      ) {
        cache.remove(query);
      }
    });
  }, [queryClient]);

  return {
    invalidateQueries,
    refetchQueries,
    getQueryData,
    setQueryData,
    removeQueries,
    clearCache,
    getCacheStatus,
    cleanupStaleCache,
  };
};

/**
 * Appointment cache management
 */
export const useAppointmentCache = () => {
  const { invalidateQueries, setQueryData } = useCacheManagement();

  /**
   * Appointment cache'lerini invalidate et
   */
  const invalidateAppointmentCache = useCallback(() => {
    invalidateQueries(queryKeys.appointments.all());
    invalidateQueries(queryKeys.appointments.today());
    invalidateQueries(queryKeys.appointments.pending());
  }, [invalidateQueries]);

  /**
   * Yeni appointment'ı cache'e ekle
   */
  const addAppointmentToCache = useCallback(
    (newAppointment: Appointment) => {
      // All appointments cache'ine ekle
      setQueryData(
        queryKeys.appointments.all(),
        (oldData: Appointment[] | undefined) => {
          if (!oldData) return [newAppointment];
          return [newAppointment, ...oldData];
        }
      );

      // Bugünkü randevular cache'ine ekle (eğer bugünse)
      const today = new Date().toISOString().split("T")[0];
      const appointmentDate = new Date(newAppointment.appointmentDate)
        .toISOString()
        .split("T")[0];

      if (appointmentDate === today) {
        setQueryData(
          queryKeys.appointments.today(),
          (oldData: Appointment[] | undefined) => {
            if (!oldData) return [newAppointment];
            return [newAppointment, ...oldData];
          }
        );
      }

      // Pending appointments cache'ine ekle (eğer pending ise)
      if (newAppointment.status === "PENDING") {
        setQueryData(
          queryKeys.appointments.pending(),
          (oldData: Appointment[] | undefined) => {
            if (!oldData) return [newAppointment];
            return [newAppointment, ...oldData];
          }
        );
      }
    },
    [setQueryData]
  );

  /**
   * Appointment'ı cache'den güncelle
   */
  const updateAppointmentInCache = useCallback(
    (appointmentId: number, updates: Partial<Appointment>) => {
      const updateFunction = (
        oldData: Appointment[] | undefined
      ): Appointment[] => {
        if (!oldData) return [];
        return oldData.map(appointment =>
          appointment.id === appointmentId
            ? { ...appointment, ...updates }
            : appointment
        );
      };

      // Tüm appointment cache'lerini güncelle
      setQueryData(queryKeys.appointments.all(), updateFunction);
      setQueryData(queryKeys.appointments.today(), updateFunction);
      setQueryData(queryKeys.appointments.pending(), updateFunction);

      // Specific appointment cache'ini güncelle
      setQueryData(
        queryKeys.appointments.byId(appointmentId),
        (oldData: Appointment | undefined) => {
          if (!oldData) return undefined;
          return { ...oldData, ...updates };
        }
      );
    },
    [setQueryData]
  );

  /**
   * Appointment'ı cache'den kaldır
   */
  const removeAppointmentFromCache = useCallback(
    (appointmentId: number) => {
      const removeFunction = (
        oldData: Appointment[] | undefined
      ): Appointment[] => {
        if (!oldData) return [];
        return oldData.filter(appointment => appointment.id !== appointmentId);
      };

      // Tüm appointment cache'lerinden kaldır
      setQueryData(queryKeys.appointments.all(), removeFunction);
      setQueryData(queryKeys.appointments.today(), removeFunction);
      setQueryData(queryKeys.appointments.pending(), removeFunction);
    },
    [setQueryData]
  );

  return {
    invalidateAppointmentCache,
    addAppointmentToCache,
    updateAppointmentInCache,
    removeAppointmentFromCache,
  };
};

/**
 * Service cache management
 */
export const useServiceCache = () => {
  const { invalidateQueries, setQueryData } = useCacheManagement();

  /**
   * Service cache'lerini invalidate et
   */
  const invalidateServiceCache = useCallback(() => {
    invalidateQueries(queryKeys.services.all());
    invalidateQueries(queryKeys.services.active());
    invalidateQueries(queryKeys.services.categories.all());
    invalidateQueries(queryKeys.services.categories.active());
  }, [invalidateQueries]);

  /**
   * Service'i cache'de güncelle
   */
  const updateServiceInCache = useCallback(
    (serviceId: number, updates: Partial<Service>) => {
      const updateFunction = (oldData: Service[] | undefined): Service[] => {
        if (!oldData) return [];
        return oldData.map(service =>
          service.id === serviceId ? { ...service, ...updates } : service
        );
      };

      setQueryData(queryKeys.services.all(), updateFunction);
      setQueryData(queryKeys.services.active(), updateFunction);

      // Specific service cache'ini güncelle
      setQueryData(
        queryKeys.services.byId(serviceId),
        (oldData: Service | undefined) => {
          if (!oldData) return undefined;
          return { ...oldData, ...updates };
        }
      );
    },
    [setQueryData]
  );

  return {
    invalidateServiceCache,
    updateServiceInCache,
  };
};

/**
 * User cache management
 */
export const useUserCache = () => {
  const { invalidateQueries, setQueryData } = useCacheManagement();

  /**
   * User cache'lerini invalidate et
   */
  const invalidateUserCache = useCallback(() => {
    invalidateQueries(queryKeys.users.all());
    invalidateQueries(queryKeys.users.profile());
    invalidateQueries(queryKeys.auth.profile());
  }, [invalidateQueries]);

  /**
   * User profile'ı cache'de güncelle
   */
  const updateUserProfileInCache = useCallback(
    (updates: Partial<User>) => {
      setQueryData(queryKeys.users.profile(), (oldData: User | undefined) => {
        if (!oldData) return undefined;
        return { ...oldData, ...updates };
      });

      setQueryData(queryKeys.auth.profile(), (oldData: User | undefined) => {
        if (!oldData) return undefined;
        return { ...oldData, ...updates };
      });
    },
    [setQueryData]
  );

  return {
    invalidateUserCache,
    updateUserProfileInCache,
  };
};

export default useCacheManagement;
