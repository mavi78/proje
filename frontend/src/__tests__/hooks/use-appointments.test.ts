/**
 * Appointment hooks unit tests
 * TanStack Query appointment hooks'larının test'leri
 */
import React from "react";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  useAppointments,
  useCreateAppointment,
  useAvailableSlots,
} from "@/hooks/use-appointments";

// Mock API
jest.mock("@/lib/api", () => ({
  api: {
    appointments: {
      getAll: jest.fn(),
      create: jest.fn(),
      getAvailableSlots: jest.fn(),
    },
  },
}));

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

describe("Appointment Hooks", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("useAppointments", () => {
    it("should fetch appointments successfully", async () => {
      const mockAppointments = [
        {
          id: 1,
          serviceId: 1,
          customerId: 1,
          staffId: 1,
          appointmentDate: "2024-01-15T10:00:00Z",
          status: "PENDING",
          trackingNumber: "TRK123456",
          totalPrice: 100,
        },
        {
          id: 2,
          serviceId: 2,
          customerId: 2,
          staffId: 1,
          appointmentDate: "2024-01-15T14:00:00Z",
          status: "CONFIRMED",
          trackingNumber: "TRK123457",
          totalPrice: 150,
        },
      ];

      (api.appointments.getAll as jest.Mock).mockResolvedValue({
        data: { data: mockAppointments },
      });

      const wrapper = createWrapper();
      const { result } = renderHook(() => useAppointments(), { wrapper });

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(result.current.data).toEqual(mockAppointments);
      expect(api.appointments.getAll).toHaveBeenCalled();
    });

    it("should handle fetch error", async () => {
      const mockError = new Error("Network error");
      (api.appointments.getAll as jest.Mock).mockRejectedValue(mockError);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useAppointments(), { wrapper });

      await waitFor(() => {
        expect(result.current.isError).toBe(true);
      });

      expect(result.current.error).toBe(mockError);
    });
  });

  describe("useCreateAppointment", () => {
    it("should create appointment successfully", async () => {
      const newAppointment = {
        id: 3,
        serviceId: 1,
        customerId: 1,
        staffId: 1,
        appointmentDate: "2024-01-16T10:00:00Z",
        status: "PENDING",
        trackingNumber: "TRK123458",
        totalPrice: 100,
      };

      (api.appointments.create as jest.Mock).mockResolvedValue({
        data: { data: newAppointment },
      });

      const wrapper = createWrapper();
      const { result } = renderHook(() => useCreateAppointment(), { wrapper });

      const appointmentData = {
        serviceId: 1,
        appointmentDate: "2024-01-16T10:00:00",
        customerInfo: {
          firstName: "John",
          lastName: "Doe",
          phone: "1234567890",
        },
      };

      result.current.mutate(appointmentData);

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(result.current.data).toEqual(newAppointment);
      expect(api.appointments.create).toHaveBeenCalledWith(appointmentData);
    });

    it("should handle creation error", async () => {
      const mockError = new Error("Validation error");
      (api.appointments.create as jest.Mock).mockRejectedValue(mockError);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useCreateAppointment(), { wrapper });

      result.current.mutate({
        serviceId: 1,
        appointmentDate: "2024-01-16T10:00:00",
        customerInfo: {
          firstName: "John",
          lastName: "Doe",
          phone: "1234567890",
        },
      });

      await waitFor(() => {
        expect(result.current.isError).toBe(true);
      });

      expect(result.current.error).toBe(mockError);
    });
  });

  describe("useAvailableSlots", () => {
    it("should fetch available slots successfully", async () => {
      const mockSlots = [
        { time: "09:00", available: true },
        { time: "10:00", available: false },
        { time: "11:00", available: true },
        { time: "14:00", available: true },
      ];

      (api.appointments.getAvailableSlots as jest.Mock).mockResolvedValue({
        data: { data: mockSlots },
      });

      const wrapper = createWrapper();
      const { result } = renderHook(
        () => useAvailableSlots(1, "2024-01-15", 1),
        { wrapper }
      );

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(result.current.data).toEqual(mockSlots);
      expect(api.appointments.getAvailableSlots).toHaveBeenCalledWith({
        serviceId: 1,
        date: "2024-01-15",
        staffId: 1,
      });
    });

    it("should not fetch when required params are missing", () => {
      const wrapper = createWrapper();
      const { result } = renderHook(() => useAvailableSlots(0, "", undefined), {
        wrapper,
      });

      expect(result.current.fetchStatus).toBe("idle");
      expect(api.appointments.getAvailableSlots).not.toHaveBeenCalled();
    });

    it("should fetch when serviceId and date are provided", async () => {
      const mockSlots = [
        { time: "09:00", available: true },
        { time: "10:00", available: true },
      ];

      (api.appointments.getAvailableSlots as jest.Mock).mockResolvedValue({
        data: { data: mockSlots },
      });

      const wrapper = createWrapper();
      const { result } = renderHook(() => useAvailableSlots(1, "2024-01-15"), {
        wrapper,
      });

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(result.current.data).toEqual(mockSlots);
      expect(api.appointments.getAvailableSlots).toHaveBeenCalledWith({
        serviceId: 1,
        date: "2024-01-15",
        staffId: undefined,
      });
    });
  });
});
