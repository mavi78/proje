/**
 * API client configuration
 * Axios tabanlı HTTP client ile backend API iletişimi
 * CSRF token yönetimi dahil
 */

import axios, {
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";
import { toast } from "sonner";

/**
 * API base URL configuration
 * Environment variable'dan alınır, yoksa default değer kullanılır
 */
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

// CSRF token constants
const CSRF_TOKEN_HEADER = "x-csrf-token";
const CSRF_COOKIE_NAME = "csrf-token";

/**
 * CSRF token state management
 */
let csrfToken: string | null = null;
let csrfTokenPromise: Promise<string> | null = null;

/**
 * CSRF token'ı cookie'den alır
 */
const getCsrfTokenFromCookie = (): string | null => {
  if (typeof document === "undefined") return null;

  const cookies = document.cookie.split(";");
  for (const cookie of cookies) {
    const [name, value] = cookie.trim().split("=");
    if (name === CSRF_COOKIE_NAME) {
      return decodeURIComponent(value);
    }
  }
  return null;
};

/**
 * CSRF token'ı backend'den alır
 */
const fetchCsrfToken = async (): Promise<string> => {
  try {
    // Health check endpoint'ini kullanarak CSRF token al
    const response = await axios.get(`${API_BASE_URL}/api/v1/health`, {
      withCredentials: true,
    });

    // Response header'dan token'ı al
    const token =
      response.headers[CSRF_TOKEN_HEADER] || getCsrfTokenFromCookie();

    if (token) {
      csrfToken = token;
      return token;
    }

    throw new Error("CSRF token could not be retrieved");
  } catch (error) {
    console.error("Failed to fetch CSRF token:", error);
    throw error;
  }
};

/**
 * CSRF token'ı alır (cache'den veya backend'den)
 */
export const getCsrfToken = async (): Promise<string> => {
  if (csrfToken) {
    return csrfToken;
  }

  if (csrfTokenPromise) {
    return csrfTokenPromise;
  }

  csrfTokenPromise = fetchCsrfToken();
  try {
    const token = await csrfTokenPromise;
    csrfTokenPromise = null;
    return token;
  } catch (error) {
    csrfTokenPromise = null;
    throw error;
  }
};

/**
 * CSRF token'ı sıfırlar
 */
export const resetCsrfToken = (): void => {
  csrfToken = null;
  csrfTokenPromise = null;
};

/**
 * Axios instance oluşturma
 * Base URL ve default ayarlar ile yapılandırılır
 */
export const apiClient = axios.create({
  baseURL: `${API_BASE_URL}/api/v1`,
  timeout: 10000, // 10 saniye timeout
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true, // Cookie'leri göndermek için gerekli
});

/**
 * Request interceptor
 * Her request'e authorization header ve CSRF token ekler
 */
apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    // LocalStorage'dan token al (client-side only)
    if (typeof window !== "undefined") {
      const authStorage = localStorage.getItem("auth-storage");
      if (authStorage) {
        try {
          const parsedStorage = JSON.parse(authStorage);
          const token = parsedStorage.state?.token;

          if (token) {
            config.headers.Authorization = `Bearer ${token}`;
          }
        } catch (error) {
          console.error("Token parsing error:", error);
        }
      }
    }

    // State-changing request'ler için CSRF token ekle
    const method = config.method?.toUpperCase();
    if (["POST", "PUT", "DELETE", "PATCH"].includes(method || "")) {
      try {
        const csrfTokenValue = await getCsrfToken();
        if (csrfTokenValue) {
          config.headers[CSRF_TOKEN_HEADER] = csrfTokenValue;
        }
      } catch (error) {
        console.error("Failed to get CSRF token:", error);
        // CSRF token alınamazsa request'i devam ettir (backend handle edecek)
      }
    }

    return config;
  },
  error => {
    return Promise.reject(error);
  }
);

/**
 * Response interceptor
 * Token yenileme ve hata yönetimi
 */
apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    return response;
  },
  async error => {
    const originalRequest = error.config;

    // 403 Forbidden - CSRF token error
    if (
      error.response?.status === 403 &&
      error.response.data &&
      typeof error.response.data === "object" &&
      "message" in error.response.data &&
      String(error.response.data.message).includes("CSRF") &&
      !originalRequest._csrfRetry
    ) {
      originalRequest._csrfRetry = true;

      try {
        // CSRF token'ı reset et ve yeniden al
        resetCsrfToken();
        const newCsrfToken = await getCsrfToken();

        // Original request'i yeni CSRF token ile tekrar dene
        originalRequest.headers[CSRF_TOKEN_HEADER] = newCsrfToken;
        return apiClient(originalRequest);
      } catch (csrfError) {
        console.error("Failed to refresh CSRF token:", csrfError);
        // CSRF token yenilenemezse error'ı devam ettir
      }
    }

    // 401 Unauthorized - Token expired
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        // Client-side token refresh
        if (typeof window !== "undefined") {
          const authStorage = localStorage.getItem("auth-storage");
          if (authStorage) {
            const parsedStorage = JSON.parse(authStorage);
            const refreshToken = parsedStorage.state?.refreshToken;

            if (refreshToken) {
              // Token yenileme isteği
              const refreshResponse = await axios.post(
                `${API_BASE_URL}/api/v1/auth/refresh`,
                { refreshToken },
                {
                  headers: {
                    [CSRF_TOKEN_HEADER]: await getCsrfToken(),
                  },
                  withCredentials: true,
                }
              );

              const { accessToken, refreshToken: newRefreshToken } =
                refreshResponse.data;

              // Yeni token'ları localStorage'a kaydet
              parsedStorage.state.token = accessToken;
              parsedStorage.state.refreshToken = newRefreshToken;
              localStorage.setItem(
                "auth-storage",
                JSON.stringify(parsedStorage)
              );

              // Original request'i yeni token ile tekrar dene
              originalRequest.headers.Authorization = `Bearer ${accessToken}`;
              return apiClient(originalRequest);
            }
          }
        }
      } catch (refreshError) {
        // Refresh token da geçersizse logout yap
        if (typeof window !== "undefined") {
          localStorage.removeItem("auth-storage");
          window.location.href = "/login";
        }
        return Promise.reject(refreshError);
      }
    }

    // Hata mesajlarını kullanıcıya göster
    const errorMessage = error.response?.data?.message || "Bir hata oluştu";

    // 401 ve 403 dışındaki hatalar için toast göster
    if (![401, 403].includes(error.response?.status)) {
      toast.error(errorMessage);
    }

    return Promise.reject(error);
  }
);

/**
 * API response wrapper type
 * Backend'den gelen standart response formatı
 */
export interface ApiResponse<T = unknown> {
  data?: T;
  message?: string;
  _metadata: {
    version: string;
    timestamp: string;
  };
}

/**
 * API error type
 * Backend'den gelen hata formatı
 */
export interface ApiError {
  message: string;
  statusCode: number;
  error?: string;
}
