/**
 * Appointment data fetching hooks
 * TanStack Query ile appointment CRUD işlemleri
 */
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import {
  queryKeys,
  handleQueryError,
  invalidateQueries,
} from "@/lib/query-client";
import { AppointmentBookingData } from "@/stores/appointment-store";

/**
 * Tüm randevuları getir
 */
export const useAppointments = () => {
  return useQuery({
    queryKey: queryKeys.appointments.all(),
    queryFn: async () => {
      const response = await api.appointments.getAll();
      return response.data.data;
    },
    throwOnError: false,
  });
};

/**
 * Bugünkü randevuları getir
 */
export const useTodayAppointments = () => {
  return useQuery({
    queryKey: queryKeys.appointments.today(),
    queryFn: async () => {
      const response = await api.appointments.getToday();
      return response.data.data;
    },
    staleTime: 2 * 60 * 1000, // 2 dakika - daha sık güncelle
    throwOnError: false,
  });
};

/**
 * Bekleyen randevuları getir
 */
export const usePendingAppointments = () => {
  return useQuery({
    queryKey: queryKeys.appointments.pending(),
    queryFn: async () => {
      const response = await api.appointments.getPending();
      return response.data.data;
    },
    staleTime: 1 * 60 * 1000, // 1 dakika - çok sık güncelle
    throwOnError: false,
  });
};

/**
 * Randevu detayını getir
 */
export const useAppointment = (id: number) => {
  return useQuery({
    queryKey: queryKeys.appointments.byId(id),
    queryFn: async () => {
      const response = await api.appointments.getById(id);
      return response.data.data;
    },
    enabled: !!id, // id varsa query'yi çalıştır
    throwOnError: false,
  });
};

/**
 * Randevu takip et
 */
export const useTrackAppointment = (trackingNumber: string) => {
  return useQuery({
    queryKey: queryKeys.appointments.track(trackingNumber),
    queryFn: async () => {
      const response = await api.appointments.track(trackingNumber);
      return response.data.data;
    },
    enabled: !!trackingNumber && trackingNumber.length > 0,
    staleTime: 30 * 1000, // 30 saniye - tracking için sık güncelle
    throwOnError: false,
  });
};

/**
 * Müsait saatleri getir
 */
export const useAvailableSlots = (
  serviceId: number,
  date: string,
  staffId?: number
) => {
  return useQuery({
    queryKey: queryKeys.appointments.availableSlots(serviceId, date, staffId),
    queryFn: async () => {
      const response = await api.appointments.getAvailableSlots({
        serviceId,
        date,
        staffId,
      });
      return response.data.data;
    },
    enabled: !!(serviceId && date), // serviceId ve date varsa query'yi çalıştır
    staleTime: 5 * 60 * 1000, // 5 dakika
    throwOnError: false,
  });
};

/**
 * Randevu oluşturma mutation'ı
 */
export const useCreateAppointment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (appointmentData: AppointmentBookingData) => {
      const response = await api.appointments.create(appointmentData);
      return response.data.data;
    },
    onSuccess: data => {
      // İlgili cache'leri invalidate et
      invalidateQueries.afterAppointmentMutation();

      // Yeni oluşturulan randevuyu cache'e ekle
      queryClient.setQueryData(queryKeys.appointments.byId(data.id), data);
    },
    onError: handleQueryError,
  });
};

/**
 * Randevu onaylama mutation'ı
 */
export const useApproveAppointment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number) => {
      const response = await api.appointments.approve(id);
      return response.data.data;
    },
    onSuccess: (data, id) => {
      // İlgili cache'leri invalidate et
      invalidateQueries.afterAppointmentMutation();

      // Güncellenen randevuyu cache'e ekle
      queryClient.setQueryData(queryKeys.appointments.byId(id), data);
    },
    onError: handleQueryError,
  });
};

/**
 * Randevu iptal etme mutation'ı
 */
export const useCancelAppointment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number) => {
      const response = await api.appointments.cancel(id);
      return response.data.data;
    },
    onSuccess: (data, id) => {
      // İlgili cache'leri invalidate et
      invalidateQueries.afterAppointmentMutation();

      // Güncellenen randevuyu cache'e ekle
      queryClient.setQueryData(queryKeys.appointments.byId(id), data);
    },
    onError: handleQueryError,
  });
};

/**
 * Randevu işlemleri için combined hook
 * Tüm appointment CRUD işlemlerini tek yerden yönet
 */
export const useAppointmentActions = () => {
  const createMutation = useCreateAppointment();
  const approveMutation = useApproveAppointment();
  const cancelMutation = useCancelAppointment();

  return {
    // Mutations
    createAppointment: createMutation.mutate,
    approveAppointment: approveMutation.mutate,
    cancelAppointment: cancelMutation.mutate,

    // Loading states
    isCreating: createMutation.isPending,
    isApproving: approveMutation.isPending,
    isCancelling: cancelMutation.isPending,

    // Error states
    createError: createMutation.error,
    approveError: approveMutation.error,
    cancelError: cancelMutation.error,

    // Success states
    createSuccess: createMutation.isSuccess,
    approveSuccess: approveMutation.isSuccess,
    cancelSuccess: cancelMutation.isSuccess,

    // Reset functions
    resetCreate: createMutation.reset,
    resetApprove: approveMutation.reset,
    resetCancel: cancelMutation.reset,
  };
};
