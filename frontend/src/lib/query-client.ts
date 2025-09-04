/**
 * TanStack Query client konfigürasyonu
 * Optimized caching, error handling ve retry logic ile
 */
import { QueryClient, QueryCache, MutationCache } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { ApiError } from "./api";

/**
 * Query client instance'ı oluştur
 * Beauty salon uygulaması için optimize edilmiş ayarlar
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Stale time - veri ne kadar süre fresh kabul edilir
      staleTime: 5 * 60 * 1000, // 5 dakika

      // Cache time - veri ne kadar süre cache'de kalır
      gcTime: 10 * 60 * 1000, // 10 dakika (eski adı: cacheTime)

      // Retry logic - başarısız request'leri tekrar dene
      retry: (failureCount, error) => {
        // 401, 403, 404 gibi client error'larda retry yapma
        if (error instanceof AxiosError) {
          const status = error.response?.status;
          if (status && status >= 400 && status < 500) {
            return false;
          }
        }

        // Maksimum 3 kez dene
        return failureCount < 3;
      },

      // Retry delay - exponential backoff
      retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),

      // Background refetch ayarları
      refetchOnWindowFocus: true, // Pencere focus olduğunda refetch
      refetchOnReconnect: true, // İnternet bağlantısı geri geldiğinde refetch
      refetchOnMount: true, // Component mount olduğunda refetch

      // Network mode - offline durumunda nasıl davranacak
      networkMode: "online",

      // Placeholder data
      placeholderData: (previousData: unknown) => previousData,
    },

    mutations: {
      // Mutation retry logic
      retry: (failureCount, error) => {
        // Mutation'larda genellikle retry yapmayız
        // Sadece network error'larda 1 kez dene
        if (error instanceof AxiosError) {
          const status = error.response?.status;
          if (!status || status >= 500) {
            return failureCount < 1;
          }
        }
        return false;
      },

      // Network mode
      networkMode: "online",
    },
  },

  // Global error handler
  mutationCache: new MutationCache({
    onError: error => {
      console.error("Global mutation error:", error);
      // TODO: Toast notification göster
    },
  }),

  // Global query cache
  queryCache: new QueryCache({
    onError: (error, query) => {
      console.error("Global query error:", error, query.queryKey);
      // TODO: Toast notification göster
    },
  }),
});

/**
 * Query key factory - tutarlı query key'ler için
 * Beauty salon domain'ine özel key yapısı
 */
export const queryKeys = {
  // Authentication keys
  auth: {
    profile: () => ["auth", "profile"] as const,
  },

  // User keys
  users: {
    all: () => ["users"] as const,
    profile: () => ["users", "profile"] as const,
    byId: (id: number) => ["users", id] as const,
  },

  // Appointment keys
  appointments: {
    all: () => ["appointments"] as const,
    today: () => ["appointments", "today"] as const,
    pending: () => ["appointments", "pending"] as const,
    byId: (id: number) => ["appointments", id] as const,
    track: (trackingNumber: string) =>
      ["appointments", "track", trackingNumber] as const,
    availableSlots: (serviceId: number, date: string, staffId?: number) =>
      ["appointments", "slots", { serviceId, date, staffId }] as const,
  },

  // Service keys
  services: {
    all: () => ["services"] as const,
    active: () => ["services", "active"] as const,
    byId: (id: number) => ["services", id] as const,
    categories: {
      all: () => ["service-categories"] as const,
      active: () => ["service-categories", "active"] as const,
    },
  },

  // Staff keys
  staff: {
    all: () => ["staff"] as const,
    dashboard: () => ["staff", "dashboard"] as const,
    workingHours: (id: number) => ["staff", id, "working-hours"] as const,
  },
} as const;

/**
 * Error handler - global error handling
 */
export const handleQueryError = (error: unknown) => {
  if (error instanceof AxiosError) {
    const apiError = error.response?.data as ApiError;

    // Toast notification göster (toast store'u implement edildikten sonra)
    console.error("Query Error:", {
      status: error.response?.status,
      message: apiError?.message || error.message,
      url: error.config?.url,
    });

    return apiError?.message || "Bir hata oluştu";
  }

  console.error("Unknown Query Error:", error);
  return "Beklenmeyen bir hata oluştu";
};

/**
 * Cache invalidation helper'ları
 * Mutation'lardan sonra ilgili cache'leri temizlemek için
 */
export const invalidateQueries = {
  // Appointment işlemlerinden sonra
  afterAppointmentMutation: () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.appointments.all() });
    queryClient.invalidateQueries({ queryKey: queryKeys.appointments.today() });
    queryClient.invalidateQueries({
      queryKey: queryKeys.appointments.pending(),
    });
    queryClient.invalidateQueries({ queryKey: queryKeys.staff.dashboard() });
  },

  // User işlemlerinden sonra
  afterUserMutation: () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.users.all() });
    queryClient.invalidateQueries({ queryKey: queryKeys.users.profile() });
  },

  // Service işlemlerinden sonra
  afterServiceMutation: () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.services.all() });
    queryClient.invalidateQueries({ queryKey: queryKeys.services.active() });
  },

  // Authentication işlemlerinden sonra
  afterAuthMutation: () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.auth.profile() });
    queryClient.invalidateQueries({ queryKey: queryKeys.users.profile() });
  },
};

export default queryClient;
