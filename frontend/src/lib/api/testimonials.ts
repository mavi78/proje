/**
 * Testimonials API - Müşteri yorumları için API çağrıları
 * Veritabanından onaylanmış yorumları getirir
 */
import { apiClient } from "./client";

export interface Testimonial {
  id: number;
  customerName: string;
  serviceName: string;
  rating: number;
  comment: string;
  isApproved: boolean;
  createdAt: string;
}

/**
 * Onaylanmış müşteri yorumlarını getirir
 */
export const getApprovedTestimonials = async (): Promise<Testimonial[]> => {
  try {
    const response = await apiClient.get("/reviews/approved");
    return response.data.data || [];
  } catch (error) {
    console.error("Müşteri yorumları getirilemedi:", error);
    return [];
  }
};

/**
 * Hizmet bazında yorumları getirir
 */
export const getTestimonialsByService = async (
  serviceId: number
): Promise<Testimonial[]> => {
  try {
    const response = await apiClient.get(`/reviews/service/${serviceId}`);
    return response.data.data || [];
  } catch (error) {
    console.error("Hizmet yorumları getirilemedi:", error);
    return [];
  }
};
