/**
 * Services API - Hizmetler için API çağrıları
 * Veritabanından hizmet verilerini getirir
 */
import { apiClient } from "./client";

export interface Service {
  id: number;
  name: string;
  description: string;
  price: number;
  duration: number;
  categoryId: number;
  category: {
    id: number;
    name: string;
    description: string;
    icon: string;
    color: string;
  };
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceCategory {
  id: number;
  name: string;
  description: string;
  icon: string;
  color: string;
  isActive: boolean;
  services: Service[];
}

/**
 * Aktif hizmet kategorilerini getirir
 */
export const getActiveServiceCategories = async (): Promise<
  ServiceCategory[]
> => {
  try {
    const response = await apiClient.get("/service-categories/active");
    return response.data.data || [];
  } catch (error) {
    console.error("Hizmet kategorileri getirilemedi:", error);
    return [];
  }
};

/**
 * Aktif hizmetleri getirir
 */
export const getActiveServices = async (): Promise<Service[]> => {
  try {
    const response = await apiClient.get("/services/active");
    return response.data.data || [];
  } catch (error) {
    console.error("Hizmetler getirilemedi:", error);
    return [];
  }
};

/**
 * Belirli bir kategoriye ait hizmetleri getirir
 */
export const getServicesByCategory = async (
  categoryId: number
): Promise<Service[]> => {
  try {
    const response = await apiClient.get(`/services/category/${categoryId}`);
    return response.data.data || [];
  } catch (error) {
    console.error("Kategori hizmetleri getirilemedi:", error);
    return [];
  }
};

/**
 * Hizmet detayını getirir
 */
export const getServiceById = async (id: number): Promise<Service | null> => {
  try {
    const response = await apiClient.get(`/services/${id}`);
    return response.data.data || null;
  } catch (error) {
    console.error("Hizmet detayı getirilemedi:", error);
    return null;
  }
};
