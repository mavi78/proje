/**
 * Auth hooks unit tests
 * TanStack Query auth hooks'larının test'leri
 */
import React from "react";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useLogin, useRegister, useProfile } from "@/hooks/use-auth";
import { useAuthStore } from "@/stores/auth-store";

// Mock API
jest.mock("@/lib/api", () => ({
  api: {
    auth: {
      login: jest.fn(),
      register: jest.fn(),
    },
    users: {
      getProfile: jest.fn(),
    },
  },
}));

// Mock router
jest.mock("next/navigation", () => ({
  useRouter: () => ({
    push: jest.fn(),
  }),
}));

// Mock localStorage
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
};
Object.defineProperty(window, "localStorage", {
  value: localStorageMock,
});

// Import after mocking
import { api } from "@/lib/api";
import { beforeEach } from "node:test";

// Test wrapper
const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  const Wrapper = ({ children }: { children: React.ReactNode }) => {
    return React.createElement(
      QueryClientProvider,
      { client: queryClient },
      children
    );
  };
  return Wrapper;
};

describe("Auth Hooks", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore.getState().logout();
  });

  describe("useLogin", () => {
    it("should handle successful login", async () => {
      const mockResponse = {
        data: {
          data: {
            accessToken: "mock-token",
            refreshToken: "mock-refresh",
            user: {
              id: 1,
              firstName: "John",
              lastName: "Doe",
              email: "john@example.com",
              phone: "1234567890",
              role: "CUSTOMER",
              isActive: true,
              createdAt: "2024-01-01",
              updatedAt: "2024-01-01",
            },
          },
        },
      };

      // Mock store login method
      const mockLogin = jest.fn().mockResolvedValue(undefined);
      useAuthStore.setState({ login: mockLogin });

      const wrapper = createWrapper();
      const { result } = renderHook(() => useLogin(), { wrapper });

      // Execute login
      result.current.mutate({
        email: "john@example.com",
        password: "password123",
      });

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(mockLogin).toHaveBeenCalledWith({
        email: "john@example.com",
        password: "password123",
      });
    });

    it("should handle login error", async () => {
      const mockError = new Error("Invalid credentials");
      const mockLogin = jest.fn().mockRejectedValue(mockError);
      useAuthStore.setState({ login: mockLogin });

      const wrapper = createWrapper();
      const { result } = renderHook(() => useLogin(), { wrapper });

      result.current.mutate({
        email: "wrong@example.com",
        password: "wrongpassword",
      });

      await waitFor(() => {
        expect(result.current.isError).toBe(true);
      });

      expect(result.current.error).toBe(mockError);
    });
  });

  describe("useRegister", () => {
    it("should handle successful registration", async () => {
      const mockRegister = jest.fn().mockResolvedValue(undefined);
      useAuthStore.setState({ register: mockRegister });

      const wrapper = createWrapper();
      const { result } = renderHook(() => useRegister(), { wrapper });

      const userData = {
        firstName: "Jane",
        lastName: "Doe",
        email: "jane@example.com",
        password: "password123",
        phone: "1234567890",
      };

      result.current.mutate(userData);

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(mockRegister).toHaveBeenCalledWith(userData);
    });
  });

  describe("useProfile", () => {
    it("should fetch profile when authenticated", async () => {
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

      (api.users.getProfile as jest.Mock).mockResolvedValue({
        data: { data: mockUser },
      });

      // Set authenticated state
      useAuthStore.setState({ isAuthenticated: true });

      const wrapper = createWrapper();
      const { result } = renderHook(() => useProfile(), { wrapper });

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(result.current.data).toEqual(mockUser);
      expect(api.users.getProfile).toHaveBeenCalled();
    });

    it("should not fetch profile when not authenticated", () => {
      useAuthStore.setState({ isAuthenticated: false });

      const wrapper = createWrapper();
      const { result } = renderHook(() => useProfile(), { wrapper });

      expect(result.current.fetchStatus).toBe("idle");
      expect(api.users.getProfile).not.toHaveBeenCalled();
    });
  });
});
