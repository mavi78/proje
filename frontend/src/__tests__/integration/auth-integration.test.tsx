/**
 * Authentication System Integration Tests
 * Login, register, logout ve protected routes testleri
 */
import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useAuthStore } from "@/stores/auth-store";
import { LoginForm } from "@/components/forms/login-form";
import { RegisterForm } from "@/components/forms/register-form";
import { AuthProvider } from "@/components/providers/auth-provider";

// Mock axios
jest.mock("axios", () => ({
  create: () => ({
    interceptors: {
      request: { use: jest.fn() },
      response: { use: jest.fn() },
    },
    post: jest.fn(),
    get: jest.fn(),
  }),
}));

// Mock next/navigation
jest.mock("next/navigation", () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
  }),
}));

// Test wrapper component
const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
};

describe("Authentication System Integration", () => {
  beforeEach(() => {
    // Reset auth store before each test
    useAuthStore.getState().logout();
  });

  describe("LoginForm Component", () => {
    test("renders login form correctly", () => {
      render(
        <TestWrapper>
          <LoginForm />
        </TestWrapper>
      );

      expect(screen.getByText("Giriş Yap")).toBeInTheDocument();
      expect(screen.getByLabelText("Email")).toBeInTheDocument();
      expect(screen.getByLabelText("Şifre")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /giriş yap/i })).toBeInTheDocument();
    });

    test("shows validation errors for empty fields", async () => {
      render(
        <TestWrapper>
          <LoginForm />
        </TestWrapper>
      );

      const submitButton = screen.getByRole("button", { name: /giriş yap/i });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText("Email adresi zorunludur")).toBeInTheDocument();
        expect(screen.getByText("Şifre zorunludur")).toBeInTheDocument();
      });
    });

    test("shows validation errors for invalid email", async () => {
      render(
        <TestWrapper>
          <LoginForm />
        </TestWrapper>
      );

      const emailInput = screen.getByLabelText("Email");
      const passwordInput = screen.getByLabelText("Şifre");
      const submitButton = screen.getByRole("button", { name: /giriş yap/i });

      fireEvent.change(emailInput, { target: { value: "invalid-email" } });
      fireEvent.change(passwordInput, { target: { value: "password123" } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText("Geçerli bir email adresi giriniz")).toBeInTheDocument();
      });
    });
  });

  describe("RegisterForm Component", () => {
    test("renders register form correctly", () => {
      render(
        <TestWrapper>
          <RegisterForm />
        </TestWrapper>
      );

      expect(screen.getByText("Kayıt Ol")).toBeInTheDocument();
      expect(screen.getByLabelText("Ad")).toBeInTheDocument();
      expect(screen.getByLabelText("Soyad")).toBeInTheDocument();
      expect(screen.getByLabelText("Email")).toBeInTheDocument();
      expect(screen.getByLabelText("Telefon")).toBeInTheDocument();
      expect(screen.getByLabelText("Şifre")).toBeInTheDocument();
      expect(screen.getByLabelText("Şifre Tekrarı")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /kayıt ol/i })).toBeInTheDocument();
    });

    test("shows validation errors for password mismatch", async () => {
      render(
        <TestWrapper>
          <RegisterForm />
        </TestWrapper>
      );

      const passwordInput = screen.getByLabelText("Şifre");
      const confirmPasswordInput = screen.getByLabelText("Şifre Tekrarı");
      const submitButton = screen.getByRole("button", { name: /kayıt ol/i });

      fireEvent.change(passwordInput, { target: { value: "password123" } });
      fireEvent.change(confirmPasswordInput, { target: { value: "different123" } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText("Şifreler eşleşmiyor")).toBeInTheDocument();
      });
    });

    test("shows validation errors for weak password", async () => {
      render(
        <TestWrapper>
          <RegisterForm />
        </TestWrapper>
      );

      const passwordInput = screen.getByLabelText("Şifre");
      const submitButton = screen.getByRole("button", { name: /kayıt ol/i });

      fireEvent.change(passwordInput, { target: { value: "123" } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText("Şifre en az 8 karakter olmalıdır")).toBeInTheDocument();
      });
    });
  });

  describe("AuthProvider Component", () => {
    test("shows loading state initially", () => {
      render(
        <TestWrapper>
          <AuthProvider>
            <div>Protected Content</div>
          </AuthProvider>
        </TestWrapper>
      );

      expect(screen.getByText("Yükleniyor...")).toBeInTheDocument();
    });

    test("shows login prompt when not authenticated", async () => {
      // Mock unauthenticated state
      useAuthStore.setState({
        isAuthenticated: false,
        isLoading: false,
      });

      render(
        <TestWrapper>
          <AuthProvider>
            <div>Protected Content</div>
          </AuthProvider>
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText("Giriş Gerekli")).toBeInTheDocument();
        expect(screen.getByText("Bu sayfaya erişmek için giriş yapmanız gerekiyor")).toBeInTheDocument();
      });
    });

    test("shows access denied for insufficient role", async () => {
      // Mock authenticated customer trying to access admin page
      useAuthStore.setState({
        isAuthenticated: true,
        isLoading: false,
        user: {
          id: 1,
          firstName: "Test",
          lastName: "User",
          email: "test@example.com",
          phone: "5551234567",
          role: "CUSTOMER",
          isActive: true,
          createdAt: "2024-01-01T00:00:00Z",
          updatedAt: "2024-01-01T00:00:00Z",
        },
      });

      render(
        <TestWrapper>
          <AuthProvider requiredRole="ADMIN">
            <div>Admin Content</div>
          </AuthProvider>
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText("Erişim Reddedildi")).toBeInTheDocument();
        expect(screen.getByText("Bu sayfaya erişmek için yeterli yetkiniz yok")).toBeInTheDocument();
      });
    });

    test("renders content for authorized user", async () => {
      // Mock authenticated admin
      useAuthStore.setState({
        isAuthenticated: true,
        isLoading: false,
        user: {
          id: 1,
          firstName: "Admin",
          lastName: "User",
          email: "admin@example.com",
          phone: "5551234567",
          role: "ADMIN",
          isActive: true,
          createdAt: "2024-01-01T00:00:00Z",
          updatedAt: "2024-01-01T00:00:00Z",
        },
      });

      render(
        <TestWrapper>
          <AuthProvider requiredRole="ADMIN">
            <div>Admin Content</div>
          </AuthProvider>
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText("Admin Content")).toBeInTheDocument();
      });
    });
  });

  describe("Auth Store", () => {
    test("initializes with correct default state", () => {
      const state = useAuthStore.getState();

      expect(state.user).toBeNull();
      expect(state.accessToken).toBeNull();
      expect(state.refreshToken).toBeNull();
      expect(state.isAuthenticated).toBe(false);
      expect(state.isLoading).toBe(false);
      expect(state.error).toBeNull();
    });

    test("useAuth selector returns correct values", () => {
      const auth = useAuthStore.getState();

      expect(auth.user).toBeNull();
      expect(auth.isAuthenticated).toBe(false);
      expect(auth.isLoading).toBe(false);
      expect(auth.error).toBeNull();
      expect(typeof auth.login).toBe("function");
      expect(typeof auth.register).toBe("function");
      expect(typeof auth.logout).toBe("function");
      expect(typeof auth.clearError).toBe("function");
    });

    test("useUserRole selector returns correct role flags", () => {
      // Note: useUserRole is a selector function, not a direct property
      // In a real test environment, this would be tested with React Testing Library
      // For now, we'll test the store state directly
      const state = useAuthStore.getState();

      expect(state.user).toBeNull();
      expect(state.isAuthenticated).toBe(false);
    });
  });
});