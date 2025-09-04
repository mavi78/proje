/**
 * Infinite query hooks
 * TanStack Query ile infinite scrolling ve pagination
 */
import { useRef, useCallback, useMemo } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { queryKeys } from "@/lib/query-client";

/**
 * Pagination response tipi
 */
interface PaginationResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

/**
 * Pagination parametreleri
 */
interface PaginationParams {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  filters?: Record<string, unknown>;
}

/**
 * Appointment tipi (geçici)
 */
interface AppointmentData {
  id: number;
  serviceId: number;
  customerId: number;
  staffId: number;
  appointmentDate: string;
  status: string;
  trackingNumber: string;
  totalPrice: number;
}

/**
 * Service tipi (geçici)
 */
interface ServiceData {
  id: number;
  name: string;
  description: string;
  duration: number;
  price: number;
  categoryId: number;
  isActive: boolean;
}

/**
 * Infinite appointments hook
 * Randevuları sayfalı olarak getirir
 */
export const useInfiniteAppointments = (params: PaginationParams = {}) => {
  return useInfiniteQuery<PaginationResponse<AppointmentData>, Error>({
    queryKey: [...queryKeys.appointments.all(), "infinite", params],
    queryFn: async ({ pageParam = 1 }) => {
      // TODO: Backend'de pagination endpoint'i implement edilmeli
      // Şimdilik mock response döndürüyoruz
      const response = await api.appointments.getAll();
      const allData = (response.data.data || []) as AppointmentData[];

      const limit = params.limit || 10;
      const page = pageParam as number;
      const startIndex = (page - 1) * limit;
      const endIndex = startIndex + limit;
      const pageData = allData.slice(startIndex, endIndex);

      return {
        data: pageData,
        pagination: {
          page,
          limit,
          total: allData.length,
          totalPages: Math.ceil(allData.length / limit),
          hasNext: endIndex < allData.length,
          hasPrev: page > 1,
        },
      };
    },
    getNextPageParam: lastPage => {
      const typedLastPage = lastPage as PaginationResponse<AppointmentData>;
      return typedLastPage.pagination.hasNext
        ? typedLastPage.pagination.page + 1
        : undefined;
    },
    getPreviousPageParam: firstPage => {
      const typedFirstPage = firstPage as PaginationResponse<AppointmentData>;
      return typedFirstPage.pagination.hasPrev
        ? typedFirstPage.pagination.page - 1
        : undefined;
    },
    initialPageParam: 1,
  });
};

/**
 * Infinite services hook
 * Servisleri sayfalı olarak getirir
 */
export const useInfiniteServices = (params: PaginationParams = {}) => {
  return useInfiniteQuery<PaginationResponse<ServiceData>, Error>({
    queryKey: [...queryKeys.services.all(), "infinite", params],
    queryFn: async ({ pageParam = 1 }) => {
      // TODO: Backend'de pagination endpoint'i implement edilmeli
      const response = await api.services.getAll();
      const allData = (response.data.data || []) as ServiceData[];

      const limit = params.limit || 10;
      const page = pageParam as number;
      const startIndex = (page - 1) * limit;
      const endIndex = startIndex + limit;
      const pageData = allData.slice(startIndex, endIndex);

      return {
        data: pageData,
        pagination: {
          page,
          limit,
          total: allData.length,
          totalPages: Math.ceil(allData.length / limit),
          hasNext: endIndex < allData.length,
          hasPrev: page > 1,
        },
      };
    },
    getNextPageParam: lastPage => {
      const typedLastPage = lastPage as PaginationResponse<ServiceData>;
      return typedLastPage.pagination.hasNext
        ? typedLastPage.pagination.page + 1
        : undefined;
    },
    staleTime: 10 * 60 * 1000, // 10 dakika
    initialPageParam: 1,
  });
};

/**
 * Infinite scroll helper hook
 * Intersection Observer ile otomatik loading
 */
export const useInfiniteScroll = (
  fetchNextPage: () => void,
  hasNextPage: boolean,
  isFetchingNextPage: boolean
) => {
  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useCallback(
    (node: HTMLElement | null) => {
      if (isFetchingNextPage) return;

      if (observerRef.current) observerRef.current.disconnect();

      observerRef.current = new IntersectionObserver(entries => {
        if (entries[0].isIntersecting && hasNextPage) {
          fetchNextPage();
        }
      });

      if (node) observerRef.current.observe(node);
    },
    [fetchNextPage, hasNextPage, isFetchingNextPage]
  );

  return { loadMoreRef };
};

/**
 * Paginated data helper
 * Infinite query data'sını flat array'e çevirir
 */
export const useFlattenInfiniteData = <T>(
  data: { pages: PaginationResponse<T>[] } | undefined
) => {
  const flatData = useMemo(() => {
    return data?.pages.flatMap(page => page.data) || [];
  }, [data]);

  const totalCount = data?.pages[0]?.pagination.total || 0;

  return {
    data: flatData,
    totalCount,
  };
};

export default useInfiniteQuery;
