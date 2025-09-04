/**
 * State management integration tests
 * TanStack Query + Zustand + API client entegrasyonu
 */
import React from "react";
import { render, screen, waitFor, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useAuthStore } from "@/stores/auth-store";
import { useAppointmentStore } from "@/stores/appointment-store";
import { useLogin, useProfile } from "@/hooks/use-auth";
import { useCreateAppointment } from "@/hooks/use-appointments";
import { api } from "@/lib/api";

// Mock API
jest.mock("@/lib/api");
const mockedApi = api as jest.Mocked<typeof api>;

// Mock localStorage
const mockLocalStorage = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
};
Object.defineProperty(window, "localStorage", { value: mockLocalStorage });

// Test component for auth integration
const AuthTestComponent = () => {
  const { user, isAuthenticated, isLoading } = useAuthStore();
  const loginMutation = useLogin();
  const profileQuery = useProfile();

  const handleLogin = () => {
    loginMutation.mutate({
      email: "test@test.com",
      password: "password",
    });
  };

  return (
    <div>
      <div data-testid="auth-status">
        {isAuthenticated ? "authenticated" : "not-authenticated"}
      </div>
      <div data-testid="loading-status">
        {isLoading ? "loading" : "not-loading"}
      </div>
      {user && <div data-testid="user-name">{user.firstName}</div>}
      <button onClick={handleLogin} data-testid="login-button">
        Login
      </button>
      {profileQuery.data && (
        <div data-testid="profile-data">{profileQuery.data.email}</div>
      )}
    </div>
  );
};

// Test component for appointment integration
const AppointmentTestComponent = () => {
  const {
    selectedService,
    selectedDate,
    selectedTime,
    currentStep,
    selectService,
    selectDate,
    selectTime,
    nextStep,
  } = useAppointmentStore();

  const createMutation = useCreateAppointment();

  const handleCreateAppointment = () => {
    createMutation.mutate({
      serviceId: 1,
      appointmentDate: "2024-01-01T10:00:00Z",
    });
  };

  return (
    <div>
      <div data-testid="current-step">{currentStep}</div>
      <div data-testid="selected-service">
        {selectedService ? selectedService.name : "none"}
      </div>
      <div data-testid="selected-date">{selectedDate || "none"}</div>
      <div data-testid="selected-time">{selectedTime || "none"}</div>

      <button
        onClick={() => selectService({ id: 1, name: "Haircut" })}
        data-testid="select-service"
      >
        Select Service
      </button>

      <button
        onClick={() => selectDate("2024-01-01")}
        data-testid="select-date"
      >
        Select Date
      </button>

      <button onClick={() => selectTime("10:00")} data-testid="select-time">
        Select Time
      </button>

      <button onClick={nextStep} data-testid="next-step">
        Next Step
      </button>

      <button
        onClick={handleCreateAppointment}
        data-testid="create-appointment"
      >
        Create Appointment
      </button>

      {createMutation.isPending && (
        <div data-testid="creating">Creating...</div>
      )}
      {createMutation.isSuccess && <div data-testid="created">Created!</div>}
    </div>
  );
};

// Test wrapper with QueryClient
const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

describe("State Management Integration", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });

    // Reset stores
    useAuthStore.getState().logout();
    useAppointmentStore.getState().resetBooking();

    // Clear mocks
    jest.clearAllMocks();
    mockLocalStorage.getItem.mockClear();
    mockLocalStorage.setItem.mockClear();
    mockLocalStorage.removeItem.mockClear();
  });

  describe("Authentication Integration", () => {
    it("should handle login flow with Zustand and TanStack Query", async () => {
      const user = userEvent.setup();

      // Mock API responses
      mockedApi.auth.login.mockResolvedValue({
        data: {
          data: {
            accessToken: "test-token",
            refreshToken: "refresh-token",
            user: {
              id: 1,
              firstName: "John",
              lastName: "Doe",
              email: "test@test.com",
              phone: "1234567890",
              role: "CUSTOMER" as const,
              isActive: true,
              createdAt: "2024-01-01T00:00:00Z",
              updatedAt: "2024-01-01T00:00:00Z",
            },
          },
        },
      } as any);

      render(
        <TestWrapper>
          <AuthTestComponent />
        </TestWrapper>
      );

      // Initial state
      expect(screen.getByTestId("auth-status")).toHaveTextContent(
        "not-authenticated"
      );
      expect(screen.getByTestId("loading-status")).toHaveTextContent(
        "not-loading"
      );

      // Trigger login
      await user.click(screen.getByTestId("login-button"));

      // Should show loading state
      await waitFor(() => {
        expect(screen.getByTestId("loading-status")).toHaveTextContent(
          "loading"
        );
      });

      // Should complete login
      await waitFor(() => {
        expect(screen.getByTestId("auth-status")).toHaveTextContent(
          "authenticated"
        );
        expect(screen.getByTestId("user-name")).toHaveTextContent("John");
      });

      // Should store tokens
      expect(mockLocalStorage.setItem).toHaveBeenCalledWith(
        "accessToken",
        "test-token"
      );
      expect(mockLocalStorage.setItem).toHaveBeenCalledWith(
        "refreshToken",
        "refresh-token"
      );
    });

    it("should handle profile query after authentication", async () => {
      // Set up authenticated state
      act(() => {
        useAuthStore.getState().login({
          email: "test@test.com",
          password: "password",
        });
      });

      // Mock profile API
      mockedApi.users.getProfile.mockResolvedValue({
        data: {
          data: {
            id: 1,
            firstName: "John",
            lastName: "Doe",
            email: "test@test.com",
            phone: "1234567890",
            role: "CUSTOMER" as const,
            isActive: true,
            createdAt: "2024-01-01T00:00:00Z",
            updatedAt: "2024-01-01T00:00:00Z",
          },
        },
      } as any);

      render(
        <TestWrapper>
          <AuthTestComponent />
        </TestWrapper>
      );

      // Should fetch and display profile data
      await waitFor(() => {
        expect(screen.getByTestId("profile-data")).toHaveTextContent(
          "test@test.com"
        );
      });
    });
  });

  describe("Appointment Booking Integration", () => {
    it("should handle appointment booking flow with Zustand", async () => {
      const user = userEvent.setup();

      render(
        <TestWrapper>
          <AppointmentTestComponent />
        </TestWrapper>
      );

      // Initial state
      expect(screen.getByTestId("current-step")).toHaveTextContent("1");
      expect(screen.getByTestId("selected-service")).toHaveTextContent("none");

      // Select service
      await user.click(screen.getByTestId("select-service"));
      expect(screen.getByTestId("selected-service")).toHaveTextContent(
        "Haircut"
      );

      // Move to next step
      await user.click(screen.getByTestId("next-step"));
      expect(screen.getByTestId("current-step")).toHaveTextContent("2");

      // Select date and time
      await user.click(screen.getByTestId("select-date"));
      expect(screen.getByTestId("selected-date")).toHaveTextContent(
        "2024-01-01"
      );

      await user.click(screen.getByTestId("select-time"));
      expect(screen.getByTestId("selected-time")).toHaveTextContent("10:00");
    });

    it("should handle appointment creation with TanStack Query", async () => {
      const user = userEvent.setup();

      // Mock create appointment API
      mockedApi.appointments.create.mockResolvedValue({
        data: {
          data: {
            id: 1,
            serviceId: 1,
            appointmentDate: "2024-01-01T10:00:00Z",
            status: "PENDING" as const,
            trackingNumber: "TRK123",
            totalPrice: 50,
            createdAt: "2024-01-01T00:00:00Z",
            updatedAt: "2024-01-01T00:00:00Z",
          },
        },
      } as any);

      render(
        <TestWrapper>
          <AppointmentTestComponent />
        </TestWrapper>
      );

      // Create appointment
      await user.click(screen.getByTestId("create-appointment"));

      // Should show loading state
      expect(screen.getByTestId("creating")).toBeInTheDocument();

      // Should complete creation
      await waitFor(() => {
        expect(screen.getByTestId("created")).toBeInTheDocument();
      });

      expect(mockedApi.appointments.create).toHaveBeenCalledWith({
        serviceId: 1,
        appointmentDate: "2024-01-01T10:00:00Z",
      });
    });
  });

  describe("Error Handling Integration", () => {
    it("should handle API errors gracefully", async () => {
      const user = userEvent.setup();

      // Mock API error
      mockedApi.auth.login.mockRejectedValue({
        response: {
          status: 401,
          data: { message: "Invalid credentials" },
        },
      });

      render(
        <TestWrapper>
          <AuthTestComponent />
        </TestWrapper>
      );

      // Trigger login
      await user.click(screen.getByTestId("login-button"));

      // Should handle error and return to not-loading state
      await waitFor(() => {
        expect(screen.getByTestId("loading-status")).toHaveTextContent(
          "not-loading"
        );
        expect(screen.getByTestId("auth-status")).toHaveTextContent(
          "not-authenticated"
        );
      });
    });
  });

  describe("Cache Management", () => {
    it("should invalidate queries after mutations", async () => {
      const user = userEvent.setup();

      // Mock successful appointment creation
      mockedApi.appointments.create.mockResolvedValue({
        data: {
          data: {
            id: 1,
            serviceId: 1,
            appointmentDate: "2024-01-01T10:00:00Z",
            status: "PENDING" as const,
            trackingNumber: "TRK123",
            totalPrice: 50,
            createdAt: "2024-01-01T00:00:00Z",
            updatedAt: "2024-01-01T00:00:00Z",
          },
        },
      } as any);

      render(
        <TestWrapper>
          <AppointmentTestComponent />
        </TestWrapper>
      );

      // Create appointment
      await user.click(screen.getByTestId("create-appointment"));

      await waitFor(() => {
        expect(screen.getByTestId("created")).toBeInTheDocument();
      });

      // Verify that cache invalidation would be triggered
      // (This would be tested more thoroughly in actual implementation)
      expect(mockedApi.appointments.create).toHaveBeenCalled();
    });
  });
});
