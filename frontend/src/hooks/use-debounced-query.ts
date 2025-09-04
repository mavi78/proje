/**
 * Debounced query hooks
 * Search ve filtering için debounced TanStack Query
 */
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { queryKeys, handleQueryError } from "@/lib/query-client";

/**
 * Debounce hook
 * Value'yu belirtilen süre kadar geciktirir
 */
export const useDebounce = <T>(value: T, delay: number): T => {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
};

/**
 * Debounced search hook
 * Search term'i debounce eder ve query çalıştırır
 */
export const useDebouncedSearch = <T>(
  searchTerm: string,
  searchFn: (term: string) => Promise<T>,
  queryKey: string[],
  options: {
    delay?: number;
    minLength?: number;
    enabled?: boolean;
  } = {}
) => {
  const { delay = 300, minLength = 2, enabled = true } = options;

  const debouncedSearchTerm = useDebounce(searchTerm, delay);

  const shouldSearch =
    enabled &&
    debouncedSearchTerm.length >= minLength &&
    debouncedSearchTerm.trim() !== "";

  return useQuery({
    queryKey: [...queryKey, debouncedSearchTerm],
    queryFn: () => searchFn(debouncedSearchTerm),
    enabled: shouldSearch,
    staleTime: 5 * 60 * 1000, // 5 dakika
    throwOnError: false,
  });
};

/**
 * Debounced service search hook
 */
export const useDebouncedServiceSearch = (searchTerm: string) => {
  return useDebouncedSearch(
    searchTerm,
    async (term: string) => {
      // TODO: Backend'de search endpoint'i implement edilmeli
      // Şimdilik tüm servisleri getirip client-side filter yapıyoruz
      const response = await api.services.getActive();
      const services = response.data.data || [];

      return services.filter(
        service =>
          service.name.toLowerCase().includes(term.toLowerCase()) ||
          service.description.toLowerCase().includes(term.toLowerCase())
      );
    },
    [...queryKeys.services.all(), "search"],
    {
      delay: 300,
      minLength: 2,
    }
  );
};

/**
 * Debounced appointment search hook
 */
export const useDebouncedAppointmentSearch = (searchTerm: string) => {
  return useDebouncedSearch(
    searchTerm,
    async (term: string) => {
      // TODO: Backend'de search endpoint'i implement edilmeli
      const response = await api.appointments.getAll();
      const appointments = response.data.data || [];

      return appointments.filter(
        appointment =>
          appointment.trackingNumber
            ?.toLowerCase()
            .includes(term.toLowerCase()) ||
          appointment.customer?.firstName
            ?.toLowerCase()
            .includes(term.toLowerCase()) ||
          appointment.customer?.lastName
            ?.toLowerCase()
            .includes(term.toLowerCase()) ||
          appointment.customer?.phone?.includes(term)
      );
    },
    [...queryKeys.appointments.all(), "search"],
    {
      delay: 300,
      minLength: 2,
    }
  );
};

/**
 * Debounced filters hook
 * Multiple filter'ları debounce eder
 */
export const useDebouncedFilters = <T extends Record<string, any>>(
  filters: T,
  delay: number = 500
): T => {
  return useDebounce(filters, delay);
};

/**
 * Filtered appointments hook
 * Filter'ları debounce ederek appointment'ları getirir
 */
export const useFilteredAppointments = (filters: {
  status?: string;
  dateFrom?: string;
  dateTo?: string;
  staffId?: number;
  serviceId?: number;
}) => {
  const debouncedFilters = useDebouncedFilters(filters);

  return useQuery({
    queryKey: [...queryKeys.appointments.all(), "filtered", debouncedFilters],
    queryFn: async () => {
      // TODO: Backend'de filtered endpoint'i implement edilmeli
      const response = await api.appointments.getAll();
      let appointments = response.data.data || [];

      // Client-side filtering (geçici çözüm)
      if (debouncedFilters.status) {
        appointments = appointments.filter(
          app => app.status === debouncedFilters.status
        );
      }

      if (debouncedFilters.staffId) {
        appointments = appointments.filter(
          app => app.staffId === debouncedFilters.staffId
        );
      }

      if (debouncedFilters.serviceId) {
        appointments = appointments.filter(
          app => app.serviceId === debouncedFilters.serviceId
        );
      }

      if (debouncedFilters.dateFrom) {
        appointments = appointments.filter(
          app =>
            new Date(app.appointmentDate) >=
            new Date(debouncedFilters.dateFrom!)
        );
      }

      if (debouncedFilters.dateTo) {
        appointments = appointments.filter(
          app =>
            new Date(app.appointmentDate) <= new Date(debouncedFilters.dateTo!)
        );
      }

      return appointments;
    },
    enabled: Object.values(debouncedFilters).some(
      value =>
        value !== undefined &&
        value !== null &&
        (typeof value === "string" ? value !== "" : true)
    ),
    staleTime: 2 * 60 * 1000, // 2 dakika
    throwOnError: false,
  });
};

/**
 * Filtered services hook
 * Filter'ları debounce ederek service'leri getirir
 */
export const useFilteredServices = (filters: {
  categoryId?: number;
  minPrice?: number;
  maxPrice?: number;
  maxDuration?: number;
}) => {
  const debouncedFilters = useDebouncedFilters(filters);

  return useQuery({
    queryKey: [...queryKeys.services.all(), "filtered", debouncedFilters],
    queryFn: async () => {
      const response = await api.services.getActive();
      let services = response.data.data || [];

      // Client-side filtering
      if (debouncedFilters.categoryId) {
        services = services.filter(
          service => service.categoryId === debouncedFilters.categoryId
        );
      }

      if (debouncedFilters.minPrice !== undefined) {
        services = services.filter(
          service => service.price >= debouncedFilters.minPrice!
        );
      }

      if (debouncedFilters.maxPrice !== undefined) {
        services = services.filter(
          service => service.price <= debouncedFilters.maxPrice!
        );
      }

      if (debouncedFilters.maxDuration !== undefined) {
        services = services.filter(
          service => service.duration <= debouncedFilters.maxDuration!
        );
      }

      return services;
    },
    enabled: Object.values(debouncedFilters).some(
      value =>
        value !== undefined &&
        value !== null &&
        (typeof value === "string" ? value !== "" : true)
    ),
    staleTime: 10 * 60 * 1000, // 10 dakika
    throwOnError: false,
  });
};

export default useDebounce;
