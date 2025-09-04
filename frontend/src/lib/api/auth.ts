/**
 * Authentication API client
 * Backend authentication endpoints ile iletişim sağlar
 */

import { apiClient } from "./client";
import type {
  LoginCredentials,
  RegisterData,
  AuthResponse,
  User,
} from "@/types/auth";

/**
 * Authentication API endpoints
 * Backend API'si ile uyumlu endpoint'ler
 */
export const authApi = {
  /**
   * Kullanıcı giriş işlemi
   * @param credentials - Email ve şifre bilgileri
   * @returns Promise<AuthResponse> - Kullanıcı bilgileri ve token'lar
   */
  login: async (credentials: LoginCredentials): Promise<AuthResponse> => {
    const response = await apiClient.post("/auth/login", credentials);
    // Backend'den gelen response formatını AuthResponse'a dönüştür
    return {
      accessToken: response.data.accessToken,
      refreshToken: response.data.refreshToken,
      user: response.data.user,
    };
  },

  /**
   * Kullanıcı kayıt işlemi
   * @param userData - Kullanıcı kayıt bilgileri
   * @returns Promise<AuthResponse> - Kullanıcı bilgileri ve token'lar
   */
  register: async (userData: RegisterData): Promise<AuthResponse> => {
    // Önce kayıt yap
    await apiClient.post("/auth/register", userData);

    // Kayıt sonrası otomatik login yap
    const loginResponse = await apiClient.post("/auth/login", {
      email: userData.email,
      password: userData.password,
    });

    return {
      accessToken: loginResponse.data.accessToken,
      refreshToken: loginResponse.data.refreshToken,
      user: loginResponse.data.user,
    };
  },

  /**
   * Token yenileme işlemi
   * @param refreshToken - Refresh token
   * @returns Promise<AuthResponse> - Yeni token'lar ve kullanıcı bilgileri
   */
  refreshToken: async (refreshToken: string): Promise<AuthResponse> => {
    const response = await apiClient.post("/auth/refresh", {
      refreshToken,
    });
    return {
      accessToken: response.data.accessToken,
      refreshToken: response.data.refreshToken,
      user: response.data.user,
    };
  },

  /**
   * Şifre sıfırlama isteği
   * @param email - Kullanıcı email adresi
   * @returns Promise<{ message: string }> - Başarı mesajı
   */
  forgotPassword: async (email: string): Promise<{ message: string }> => {
    // Bu endpoint henüz mevcut değil, placeholder
    throw new Error("Forgot password endpoint not implemented yet");
  },

  /**
   * Şifre sıfırlama işlemi
   * @param token - Reset token
   * @param password - Yeni şifre
   * @returns Promise<{ message: string }> - Başarı mesajı
   */
  resetPassword: async (
    token: string,
    password: string
  ): Promise<{ message: string }> => {
    // Bu endpoint henüz mevcut değil, placeholder
    throw new Error("Reset password endpoint not implemented yet");
  },

  /**
   * Kullanıcı profil bilgilerini getir
   * @returns Promise<User> - Kullanıcı profil bilgileri
   */
  getProfile: async () => {
    const response = await apiClient.get("/users/profile");
    return response.data;
  },

  /**
   * Kullanıcı profil bilgilerini güncelle
   * @param userData - Güncellenecek kullanıcı bilgileri
   * @returns Promise<User> - Güncellenmiş kullanıcı bilgileri
   */
  updateProfile: async (userData: Partial<User>) => {
    const response = await apiClient.put("/users/profile", userData);
    return response.data;
  },

  /**
   * Kullanıcı çıkış işlemi
   * @returns Promise<{ message: string }> - Başarı mesajı
   */
  logout: async (): Promise<{ message: string }> => {
    const response = await apiClient.post("/auth/logout");
    return response.data;
  },
};
