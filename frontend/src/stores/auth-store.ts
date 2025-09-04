/**
 * Authentication state management store
 * Zustand ile kullanıcı kimlik doğrulama durumunu yönetir
 */

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { User, AuthResponse } from "@/types/auth";
import { authApi } from "@/lib/api/auth";

/**
 * Authentication store state interface
 * Kimlik doğrulama durumu ve kullanıcı bilgilerini içerir
 */
interface AuthState {
  // State
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  // Actions
  login: (email: string, password: string) => Promise<void>;
  register: (userData: {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    password: string;
  }) => Promise<void>;
  logout: () => void;
  refreshTokens: () => Promise<void>;
  clearError: () => void;
  setLoading: (loading: boolean) => void;
  updateUser: (userData: Partial<User>) => void;
}

/**
 * Authentication store implementation
 * JWT tabanlı kimlik doğrulama ve token yönetimi sağlar
 */
export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      // Initial state
      user: null,
      token: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      /**
       * Kullanıcı giriş işlemi
       * Email ve şifre ile kimlik doğrulama yapar
       */
      login: async (email: string, password: string) => {
        try {
          set({ isLoading: true, error: null });

          const response: AuthResponse = await authApi.login({
            email,
            password,
          });

          set({
            user: response.user,
            token: response.accessToken,
            refreshToken: response.refreshToken,
            isAuthenticated: true,
            isLoading: false,
            error: null,
          });
        } catch (error: unknown) {
          console.error("Login error in store:", error);

          let errorMessage = "Giriş başarısız";

          if (error && typeof error === "object") {
            const axiosError = error as any;
            if (axiosError.response?.data?.message) {
              errorMessage = axiosError.response.data.message;
            } else if (axiosError.message) {
              errorMessage = axiosError.message;
            }
          }

          set({
            user: null,
            token: null,
            refreshToken: null,
            isAuthenticated: false,
            isLoading: false,
            error: errorMessage,
          });
          throw error;
        }
      },

      /**
       * Kullanıcı kayıt işlemi
       * Yeni kullanıcı hesabı oluşturur ve otomatik giriş yapar
       */
      register: async userData => {
        try {
          set({ isLoading: true, error: null });

          const response: AuthResponse = await authApi.register(userData);

          set({
            user: response.user,
            token: response.accessToken,
            refreshToken: response.refreshToken,
            isAuthenticated: true,
            isLoading: false,
            error: null,
          });
        } catch (error: unknown) {
          console.error("Register error in store:", error);

          let errorMessage = "Kayıt başarısız";

          if (error && typeof error === "object") {
            const axiosError = error as any;
            if (axiosError.response?.data?.message) {
              errorMessage = axiosError.response.data.message;
            } else if (axiosError.message) {
              errorMessage = axiosError.message;
            }
          }

          set({
            user: null,
            token: null,
            refreshToken: null,
            isAuthenticated: false,
            isLoading: false,
            error: errorMessage,
          });
          throw error;
        }
      },

      /**
       * Kullanıcı çıkış işlemi
       * Tüm authentication verilerini temizler
       */
      logout: () => {
        set({
          user: null,
          token: null,
          refreshToken: null,
          isAuthenticated: false,
          isLoading: false,
          error: null,
        });
      },

      /**
       * Token yenileme işlemi
       * Refresh token ile yeni access token alır
       */
      refreshTokens: async () => {
        try {
          const { refreshToken } = get();
          if (!refreshToken) {
            throw new Error("Refresh token bulunamadı");
          }

          const response: AuthResponse =
            await authApi.refreshToken(refreshToken);

          set({
            token: response.accessToken,
            refreshToken: response.refreshToken,
            user: response.user,
            isAuthenticated: true,
          });
        } catch (error: unknown) {
          // Refresh token geçersizse çıkış yap
          get().logout();
          throw error;
        }
      },

      /**
       * Hata mesajını temizler
       */
      clearError: () => {
        set({ error: null });
      },

      /**
       * Loading durumunu ayarlar
       */
      setLoading: (loading: boolean) => {
        set({ isLoading: loading });
      },

      /**
       * Kullanıcı bilgilerini günceller
       */
      updateUser: (userData: Partial<User>) => {
        const { user } = get();
        if (user) {
          set({
            user: { ...user, ...userData },
          });
        }
      },
    }),
    {
      name: "auth-storage",
      // Sadece gerekli alanları persist et
      partialize: state => ({
        user: state.user,
        token: state.token,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

/**
 * Authentication store selector hooks
 * Performans için özel selector'lar
 */
export const useAuth = () =>
  useAuthStore(state => ({
    user: state.user,
    isAuthenticated: state.isAuthenticated,
    isLoading: state.isLoading,
    error: state.error,
  }));

export const useAuthActions = () =>
  useAuthStore(state => ({
    login: state.login,
    register: state.register,
    logout: state.logout,
    refreshTokens: state.refreshTokens,
    clearError: state.clearError,
    setLoading: state.setLoading,
    updateUser: state.updateUser,
  }));

/**
 * User role helper hook
 * Kullanıcı rolü kontrolü için yardımcı hook
 */
export const useUserRole = () => {
  const user = useAuthStore(state => state.user);

  return {
    isAdmin: user?.role === "ADMIN",
    isStaff: user?.role === "STAFF",
    isCustomer: user?.role === "CUSTOMER",
    role: user?.role || null,
  };
};
