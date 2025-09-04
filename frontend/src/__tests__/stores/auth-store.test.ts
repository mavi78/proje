/**
 * Auth Store Unit Tests
 * Zustand auth store'unun test'leri
 */
import { renderHook, act } from "@testing-library/react";

// Mock API
jest.mock("@/lib/api", () => ({
  api: {
    auth: {
      login: jest.fn(),
      register: jest.fn(),
      logout: jest.fn(),
      refresh: jest.fn(),
    },
  },
}));

// Mock localStorage
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
};
Object.defineProperty(window, "localStorage", {
  value: localStorageMock,
});

// Import after mocking
import { useAuthStore } from "@/stores/auth-store";
import { api } from "@/lib/api";

describe("Auth Store", () => {
  beforeEach(() => {
    // Her test öncesi store'u resetle
    useAuthStore.getState().logout();
    jest.clearAllMocks();
  });

  describe("Initial State", () => {
    it("should have correct initial state", () => {
      const { result } = renderHook(() => useAuthStore());

      expect(result.current.user).toBeNull();
      expect(result.current.accessToken).toBeNull();
      expect(result.current.refreshToken).toBeNull();
      expect(result.current.isAuthenticated).toBe(false);
      expect(result.current.isLoading).toBe(false);
      expect(result.current.error).toBeNull();
    });
  });

  describe("Login", () => {
    it("should handle successful login", async () => {
      const mockUser = {
        id: 1,
        firstName: "John",
        lastName: "Doe",
        email: "john@example.com",
        phone: "1234567890",
        role: "CUSTOMER" as const,
        isActive: true,
        createdAt: "2024-01-01",
        updatedAt: "2024-01-01",
      };

      const mockTokens = {
        accessToken: "mock-access-token",
        refreshToken: "mock-refresh-token",
      };

      // Mock API response
      (api.auth.login as jest.Mock).mockResolvedValue({
        data: {
          data: {
            ...mockTokens,
            user: mockUser,
          },
        },
      });

      const { result } = renderHook(() => useAuthStore());

      await act(async () => {
        await result.current.login({
          email: "john@example.com",
          password: "password123",
        });
      });

      expect(result.current.user).toEqual(mockUser);
      expect(result.current.accessToken).toBe(mockTokens.accessToken);
      expect(result.current.refreshToken).toBe(mockTokens.refreshToken);
      expect(result.current.isAuthenticated).toBe(true);
      expect(result.current.isLoading).toBe(false);
      expect(result.current.error).toBeNull();

      // localStorage'a token'ların kaydedildiğini kontrol et
      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        "accessToken",
        mockTokens.accessToken
      );
      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        "refreshToken",
        mockTokens.refreshToken
      );
    });

    it("should handle login error", async () => {
      const mockError = {
        response: {
          data: {
            message: "Geçersiz email veya şifre",
          },
        },
      };

      (api.auth.login as jest.Mock).mockRejectedValue(mockError);

      const { result } = renderHook(() => useAuthStore());

      await act(async () => {
        try {
          await result.current.login({
            email: "wrong@example.com",
            password: "wrongpassword",
          });
        } catch (error) {
          // Error bekleniyor
        }
      });

      expect(result.current.user).toBeNull();
      expect(result.current.isAuthenticated).toBe(false);
      expect(result.current.isLoading).toBe(false);
      expect(result.current.error).toBe("Geçersiz email veya şifre");
    });
  });

  describe("Utility Functions", () => {
    it("should update user correctly", () => {
      const { result } = renderHook(() => useAuthStore());

      const updatedUser = {
        id: 1,
        firstName: "Updated",
        lastName: "User",
        email: "updated@example.com",
        phone: "9876543210",
        role: "ADMIN" as const,
        isActive: true,
        createdAt: "2024-01-01",
        updatedAt: "2024-01-02",
      };

      act(() => {
        result.current.updateUser(updatedUser);
      });

      expect(result.current.user).toEqual(updatedUser);
    });

    it("should clear error correctly", () => {
      const { result } = renderHook(() => useAuthStore());

      // Error set et
      act(() => {
        useAuthStore.setState({ error: "Test error" });
      });

      expect(result.current.error).toBe("Test error");

      act(() => {
        result.current.clearError();
      });

      expect(result.current.error).toBeNull();
    });

    it("should set loading state correctly", () => {
      const { result } = renderHook(() => useAuthStore());

      act(() => {
        result.current.setLoading(true);
      });

      expect(result.current.isLoading).toBe(true);

      act(() => {
        result.current.setLoading(false);
      });

      expect(result.current.isLoading).toBe(false);
    });
  });
});
