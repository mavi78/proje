/**
 * Service data fetching hooks
 * TanStack Query ile service ve category işlemleri
 */
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { queryKeys, handleQueryError } from "@/lib/query-client";

/**
 * Service tipi tanımı
 */
export interface Service {
  id: number;
  name: string;
  description: string;
  duration: number; // dakika cinsinden
  price: number;
  categoryId: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;

  // İlişkili veriler
  category?: ServiceCategory;
}

/**
 * Service category tipi tanımı
 */
export interface ServiceCategory {
  id: number;
  name: string;
  description?: string;
  isActive: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;

  // İlişkili veriler
  services?: Service[];
}

/**
 * Tüm servisleri getir
 */
export const useServices = () => {
  return useQuery({
    queryKey: queryKeys.services.all(),
    queryFn: async () => {
      const response = await api.services.getAll();
      return response.data.data as Service[];
    },
    staleTime: 10 * 60 * 1000, // 10 dakika - servisler sık değişmez
    throwOnError: false,
  });
};

/**
 * Aktif servisleri getir
 */
export const useActiveServices = () => {
  return useQuery({
    queryKey: queryKeys.services.active(),
    queryFn: async () => {
      const response = await api.services.getActive();
      return response.data.data as Service[];
    },
    staleTime: 10 * 60 * 1000, // 10 dakika
    throwOnError: false,
  });
};

/**
 * Servis detayını getir
 */
export const useService = (id: number) => {
  return useQuery({
    queryKey: queryKeys.services.byId(id),
    queryFn: async () => {
      const response = await api.services.getById(id);
      return response.data.data as Service;
    },
    enabled: !!id, // id varsa query'yi çalıştır
    staleTime: 15 * 60 * 1000, // 15 dakika
    throwOnError: false,
  });
};

/**
 * Tüm servis kategorilerini getir
 */
export const useServiceCategories = () => {
  return useQuery({
    queryKey: queryKeys.services.categories.all(),
    queryFn: async () => {
      const response = await api.serviceCategories.getAll();
      return response.data.data as ServiceCategory[];
    },
    staleTime: 15 * 60 * 1000, // 15 dakika - kategoriler çok sık değişmez
    throwOnError: false,
  });
};

/**
 * Aktif servis kategorilerini getir
 */
export const useActiveServiceCategories = () => {
  return useQuery({
    queryKey: queryKeys.services.categories.active(),
    queryFn: async () => {
      const response = await api.serviceCategories.getActive();
      return response.data.data as ServiceCategory[];
    },
    staleTime: 15 * 60 * 1000, // 15 dakika
    throwOnError: false,
  });
};

/**
 * Kategoriye göre gruplandırılmış aktif servisleri getir
 */
export const useServicesByCategory = () => {
  const { data: categories, ...categoriesQuery } = useActiveServiceCategories();
  const { data: services, ...servicesQuery } = useActiveServices();

  // Servisleri kategorilere göre gruplandır
  const servicesByCategory =
    categories?.map(category => ({
      ...category,
      services:
        services?.filter(service => service.categoryId === category.id) || [],
    })) || [];

  return {
    data: servicesByCategory,
    isLoading: categoriesQuery.isLoading || servicesQuery.isLoading,
    isError: categoriesQuery.isError || servicesQuery.isError,
    error: categoriesQuery.error || servicesQuery.error,
    refetch: () => {
      categoriesQuery.refetch();
      servicesQuery.refetch();
    },
  };
};

/**
 * Popüler servisleri getir (en çok rezervasyon alan)
 * Bu endpoint backend'de implement edilmeli
 */
export const usePopularServices = () => {
  const { data: services, ...query } = useActiveServices();

  // Şimdilik tüm servisleri döndür, backend'de popularity logic'i eklenecek
  // TODO: Backend'de popularity endpoint'i ekle
  const popularServices = services?.slice(0, 6) || [];

  return {
    ...query,
    data: popularServices,
  };
};

/**
 * Fiyat aralığına göre servisleri filtrele
 */
export const useServicesByPriceRange = (
  minPrice?: number,
  maxPrice?: number
) => {
  const { data: services, ...query } = useActiveServices();

  const filteredServices =
    services?.filter(service => {
      if (minPrice !== undefined && service.price < minPrice) return false;
      if (maxPrice !== undefined && service.price > maxPrice) return false;
      return true;
    }) || [];

  return {
    ...query,
    data: filteredServices,
  };
};

/**
 * Süreye göre servisleri filtrele
 */
export const useServicesByDuration = (maxDuration?: number) => {
  const { data: services, ...query } = useActiveServices();

  const filteredServices =
    services?.filter(service => {
      if (maxDuration !== undefined && service.duration > maxDuration)
        return false;
      return true;
    }) || [];

  return {
    ...query,
    data: filteredServices,
  };
};

/**
 * Servis arama hook'u
 */
export const useSearchServices = (searchTerm: string) => {
  const { data: services, ...query } = useActiveServices();

  const searchResults =
    services?.filter(
      service =>
        service.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        service.description.toLowerCase().includes(searchTerm.toLowerCase())
    ) || [];

  return {
    ...query,
    data: searchResults,
  };
};

/**
 * Servis işlemleri için combined hook
 * Tüm service query'lerini tek yerden yönet
 */
export const useServiceData = () => {
  const servicesQuery = useActiveServices();
  const categoriesQuery = useActiveServiceCategories();
  const servicesByCategory = useServicesByCategory();

  return {
    // Raw data
    services: servicesQuery.data,
    categories: categoriesQuery.data,
    servicesByCategory: servicesByCategory.data,

    // Loading states
    isLoadingServices: servicesQuery.isLoading,
    isLoadingCategories: categoriesQuery.isLoading,
    isLoadingServicesByCategory: servicesByCategory.isLoading,

    // Error states
    servicesError: servicesQuery.error,
    categoriesError: categoriesQuery.error,
    servicesByCategoryError: servicesByCategory.error,

    // Combined states
    isLoading: servicesQuery.isLoading || categoriesQuery.isLoading,
    isError: servicesQuery.isError || categoriesQuery.isError,

    // Refetch functions
    refetchServices: servicesQuery.refetch,
    refetchCategories: categoriesQuery.refetch,
    refetchAll: () => {
      servicesQuery.refetch();
      categoriesQuery.refetch();
    },
  };
};
