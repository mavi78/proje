/**
 * Authentication hooks
 * TanStack Query ile auth işlemleri ve Zustand store entegrasyonu
 */
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { authApi } from "@/lib/api/auth";
import {
  queryKeys,
  handleQueryError,
  invalidateQueries,
} from "@/lib/query-client";
import { useAuthStore } from "@/stores/auth-store";
import type { User } from "@/types/auth";

/**
 * Login credentials tipi
 */
export interface LoginCredentials {
  email: string;
  password: string;
}

/**
 * Register data tipi
 */
export interface RegisterData {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone: string;
}

/**
 * Kullanıcı profil bilgilerini getir
 */
export const useProfile = () => {
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);

  const query = useQuery({
    queryKey: queryKeys.auth.profile(),
    queryFn: async () => {
      const response = await authApi.getProfile();
      return response.data.data as User;
    },
    enabled: isAuthenticated, // Sadece authenticate olmuşsa çalıştır
    staleTime: 5 * 60 * 1000, // 5 dakika
  });

  // Query başarılı olduğunda store'u güncelle
  if (query.isSuccess && query.data) {
    useAuthStore.getState().updateUser(query.data);
  }

  return query;
};

/**
 * Login mutation hook'u
 */
export const useLogin = () => {
  const router = useRouter();
  const login = useAuthStore(state => state.login);

  return useMutation({
    mutationFn: async (credentials: LoginCredentials) => {
      // Zustand store'daki login fonksiyonunu kullan
      await login(credentials.email, credentials.password);
    },
    onSuccess: () => {
      // Login başarılı olduğunda cache'leri invalidate et
      invalidateQueries.afterAuthMutation();

      // Ana sayfaya yönlendir
      router.push("/");
    },
    onError: handleQueryError,
  });
};

/**
 * Register mutation hook'u
 */
export const useRegister = () => {
  const router = useRouter();
  const register = useAuthStore(state => state.register);

  return useMutation({
    mutationFn: async (userData: RegisterData) => {
      // Zustand store'daki register fonksiyonunu kullan
      await register(userData);
    },
    onSuccess: () => {
      // Register başarılı olduğunda ana sayfaya yönlendir
      router.push("/");
    },
    onError: handleQueryError,
  });
};

/**
 * Logout mutation hook'u
 */
export const useLogout = () => {
  const router = useRouter();
  const logout = useAuthStore(state => state.logout);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      // Zustand store'daki logout fonksiyonunu kullan
      logout();
    },
    onSuccess: () => {
      // Logout sonrası tüm cache'i temizle
      queryClient.clear();

      // Ana sayfaya yönlendir
      router.push("/");
    },
  });
};

/**
 * Profil güncelleme mutation hook'u
 */
export const useUpdateProfile = () => {
  const updateUser = useAuthStore(state => state.updateUser);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (userData: Partial<User>) => {
      const response = await authApi.updateProfile(userData);
      return response.data.data as User;
    },
    onSuccess: updatedUser => {
      // Store'daki user bilgilerini güncelle
      updateUser(updatedUser);

      // Profile cache'ini güncelle
      queryClient.setQueryData(queryKeys.auth.profile(), updatedUser);

      // İlgili cache'leri invalidate et
      invalidateQueries.afterUserMutation();
    },
    onError: handleQueryError,
  });
};

/**
 * Token refresh hook'u
 */
export const useRefreshToken = () => {
  const refreshTokens = useAuthStore(state => state.refreshTokens);

  return useMutation({
    mutationFn: async () => {
      await refreshTokens();
      return true;
    },
    onError: error => {
      console.error("Token refresh failed:", error);
      // Token refresh başarısızsa logout yap
      useAuthStore.getState().logout();
    },
  });
};

/**
 * Authentication durumunu kontrol eden hook
 */
export const useAuthStatus = () => {
  const authStore = useAuthStore();

  return {
    isAuthenticated: authStore.isAuthenticated,
    isLoading: authStore.isLoading,
    user: authStore.user,
    error: authStore.error,
  };
};

/**
 * Kullanıcı rolü kontrolü hook'u
 */
export const useUserPermissions = () => {
  const user = useAuthStore(state => state.user);

  const isAdmin = user?.role === "ADMIN";
  const isStaff = user?.role === "STAFF";
  const isCustomer = user?.role === "CUSTOMER";

  return {
    isAdmin,
    isStaff,
    isCustomer,
    role: user?.role,

    // Permission check functions
    canManageUsers: isAdmin,
    canManageAppointments: isAdmin || isStaff,
    canManageServices: isAdmin,
    canViewDashboard: isAdmin || isStaff,
    canBookAppointments: true, // Herkes randevu alabilir
    canViewOwnAppointments: true, // Herkes kendi randevularını görebilir
  };
};

/**
 * Protected route hook'u
 */
export const useRequireAuth = (
  requiredRole?: "ADMIN" | "STAFF" | "CUSTOMER"
) => {
  const router = useRouter();
  const { isAuthenticated, user } = useAuthStatus();

  // Authentication kontrolü
  if (!isAuthenticated) {
    router.push("/login");
    return { isAuthorized: false, isLoading: false };
  }

  // Role kontrolü
  if (requiredRole && user?.role !== requiredRole) {
    // Admin değilse ve admin gerekiyorsa
    if (requiredRole === "ADMIN" && user?.role !== "ADMIN") {
      router.push("/unauthorized");
      return { isAuthorized: false, isLoading: false };
    }

    // Staff değilse ve staff gerekiyorsa
    if (
      requiredRole === "STAFF" &&
      !["ADMIN", "STAFF"].includes(user?.role || "")
    ) {
      router.push("/unauthorized");
      return { isAuthorized: false, isLoading: false };
    }
  }

  return { isAuthorized: true, isLoading: false };
};

/**
 * Authentication işlemleri için combined hook
 */
export const useAuthActions = () => {
  const loginMutation = useLogin();
  const registerMutation = useRegister();
  const logoutMutation = useLogout();
  const updateProfileMutation = useUpdateProfile();
  const clearError = useAuthStore(state => state.clearError);

  return {
    // Actions
    login: loginMutation.mutate,
    register: registerMutation.mutate,
    logout: logoutMutation.mutate,
    updateProfile: updateProfileMutation.mutate,
    clearError,

    // Loading states
    isLoggingIn: loginMutation.isPending,
    isRegistering: registerMutation.isPending,
    isLoggingOut: logoutMutation.isPending,
    isUpdatingProfile: updateProfileMutation.isPending,

    // Error states
    loginError: loginMutation.error,
    registerError: registerMutation.error,
    logoutError: logoutMutation.error,
    updateProfileError: updateProfileMutation.error,

    // Success states
    loginSuccess: loginMutation.isSuccess,
    registerSuccess: registerMutation.isSuccess,
    logoutSuccess: logoutMutation.isSuccess,
    updateProfileSuccess: updateProfileMutation.isSuccess,

    // Reset functions
    resetLogin: loginMutation.reset,
    resetRegister: registerMutation.reset,
    resetLogout: logoutMutation.reset,
    resetUpdateProfile: updateProfileMutation.reset,
  };
};
