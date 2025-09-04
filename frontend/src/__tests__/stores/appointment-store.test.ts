/**
 * Appointment Store Unit Tests
 * Zustand appointment store'unun test'leri
 */
import { renderHook, act } from "@testing-library/react";
import { useAppointmentStore } from "@/stores/appointment-store";

describe("Appointment Store", () => {
  beforeEach(() => {
    // Her test öncesi store'u resetle
    useAppointmentStore.getState().resetBooking();
  });

  describe("Initial State", () => {
    it("should have correct initial state", () => {
      const { result } = renderHook(() => useAppointmentStore());

      expect(result.current.currentStep).toBe(1);
      expect(result.current.selectedService).toBeNull();
      expect(result.current.selectedStaff).toBeNull();
      expect(result.current.selectedDate).toBeNull();
      expect(result.current.selectedTime).toBeNull();
      expect(result.current.customerInfo).toBeNull();
      expect(result.current.notes).toBe("");
      expect(result.current.availableSlots).toEqual([]);
      expect(result.current.isLoadingSlots).toBe(false);
      expect(result.current.currentAppointment).toBeNull();
      expect(result.current.isLoading).toBe(false);
      expect(result.current.error).toBeNull();
      expect(result.current.bookingSuccess).toBe(false);
      expect(result.current.trackingNumber).toBeNull();
    });
  });

  describe("Step Management", () => {
    it("should set current step correctly", () => {
      const { result } = renderHook(() => useAppointmentStore());

      act(() => {
        result.current.setCurrentStep(3);
      });

      expect(result.current.currentStep).toBe(3);
    });

    it("should go to next step when conditions are met", () => {
      const { result } = renderHook(() => useAppointmentStore());

      // Step 1: Service selection
      act(() => {
        result.current.selectService({ id: 1, name: "Haircut" });
      });

      act(() => {
        result.current.nextStep();
      });

      expect(result.current.currentStep).toBe(2);
    });

    it("should not go to next step when conditions are not met", () => {
      const { result } = renderHook(() => useAppointmentStore());

      // Step 1'de service seçmeden next step'e gitmeye çalış
      act(() => {
        result.current.nextStep();
      });

      expect(result.current.currentStep).toBe(1);
    });

    it("should go to previous step correctly", () => {
      const { result } = renderHook(() => useAppointmentStore());

      // Step 2'ye git
      act(() => {
        result.current.setCurrentStep(2);
      });

      act(() => {
        result.current.previousStep();
      });

      expect(result.current.currentStep).toBe(1);
    });

    it("should not go below step 1", () => {
      const { result } = renderHook(() => useAppointmentStore());

      // Step 1'de previous step'e gitmeye çalış
      act(() => {
        result.current.previousStep();
      });

      expect(result.current.currentStep).toBe(1);
    });

    it("should reset booking correctly", () => {
      const { result } = renderHook(() => useAppointmentStore());

      // Bazı değerleri set et
      act(() => {
        result.current.selectService({ id: 1, name: "Haircut" });
        result.current.selectDate("2024-01-15");
        result.current.setCurrentStep(3);
        result.current.setError("Test error");
      });

      act(() => {
        result.current.resetBooking();
      });

      expect(result.current.currentStep).toBe(1);
      expect(result.current.selectedService).toBeNull();
      expect(result.current.selectedDate).toBeNull();
      expect(result.current.error).toBeNull();
    });
  });

  describe("Selection Actions", () => {
    it("should select service and reset dependent selections", () => {
      const { result } = renderHook(() => useAppointmentStore());

      const service = { id: 1, name: "Haircut", duration: 30, price: 50 };

      // Önce diğer seçimleri yap
      act(() => {
        result.current.selectStaff({ id: 1, name: "John" });
        result.current.selectDate("2024-01-15");
        result.current.selectTime("10:00");
      });

      act(() => {
        result.current.selectService(service);
      });

      expect(result.current.selectedService).toEqual(service);
      expect(result.current.selectedStaff).toBeNull(); // Reset edilmeli
      expect(result.current.selectedDate).toBeNull(); // Reset edilmeli
      expect(result.current.selectedTime).toBeNull(); // Reset edilmeli
    });

    it("should select staff and reset dependent selections", () => {
      const { result } = renderHook(() => useAppointmentStore());

      const staff = { id: 1, firstName: "John", lastName: "Doe" };

      // Önce date ve time seç
      act(() => {
        result.current.selectDate("2024-01-15");
        result.current.selectTime("10:00");
      });

      act(() => {
        result.current.selectStaff(staff);
      });

      expect(result.current.selectedStaff).toEqual(staff);
      expect(result.current.selectedDate).toBeNull(); // Reset edilmeli
      expect(result.current.selectedTime).toBeNull(); // Reset edilmeli
    });

    it("should select date and reset time", () => {
      const { result } = renderHook(() => useAppointmentStore());

      // Önce time seç
      act(() => {
        result.current.selectTime("10:00");
      });

      act(() => {
        result.current.selectDate("2024-01-15");
      });

      expect(result.current.selectedDate).toBe("2024-01-15");
      expect(result.current.selectedTime).toBeNull(); // Reset edilmeli
    });

    it("should select time correctly", () => {
      const { result } = renderHook(() => useAppointmentStore());

      act(() => {
        result.current.selectTime("14:30");
      });

      expect(result.current.selectedTime).toBe("14:30");
    });

    it("should set customer info correctly", () => {
      const { result } = renderHook(() => useAppointmentStore());

      const customerInfo = {
        firstName: "Jane",
        lastName: "Doe",
        phone: "1234567890",
        email: "jane@example.com",
      };

      act(() => {
        result.current.setCustomerInfo(customerInfo);
      });

      expect(result.current.customerInfo).toEqual(customerInfo);
    });

    it("should set notes correctly", () => {
      const { result } = renderHook(() => useAppointmentStore());

      act(() => {
        result.current.setNotes("Special request for window seat");
      });

      expect(result.current.notes).toBe("Special request for window seat");
    });
  });

  describe("Available Slots Management", () => {
    it("should set available slots correctly", () => {
      const { result } = renderHook(() => useAppointmentStore());

      const slots = [
        { time: "09:00", available: true },
        { time: "10:00", available: false },
        { time: "11:00", available: true },
      ];

      act(() => {
        result.current.setAvailableSlots(slots);
      });

      expect(result.current.availableSlots).toEqual(slots);
    });

    it("should set loading slots state correctly", () => {
      const { result } = renderHook(() => useAppointmentStore());

      act(() => {
        result.current.setLoadingSlots(true);
      });

      expect(result.current.isLoadingSlots).toBe(true);

      act(() => {
        result.current.setLoadingSlots(false);
      });

      expect(result.current.isLoadingSlots).toBe(false);
    });
  });

  describe("UI State Management", () => {
    it("should set loading state correctly", () => {
      const { result } = renderHook(() => useAppointmentStore());

      act(() => {
        result.current.setLoading(true);
      });

      expect(result.current.isLoading).toBe(true);
    });

    it("should set and clear error correctly", () => {
      const { result } = renderHook(() => useAppointmentStore());

      act(() => {
        result.current.setError("Test error message");
      });

      expect(result.current.error).toBe("Test error message");

      act(() => {
        result.current.clearError();
      });

      expect(result.current.error).toBeNull();
    });

    it("should set booking success state correctly", () => {
      const { result } = renderHook(() => useAppointmentStore());

      act(() => {
        result.current.setBookingSuccess(true, "TRK123456");
      });

      expect(result.current.bookingSuccess).toBe(true);
      expect(result.current.trackingNumber).toBe("TRK123456");
    });
  });

  describe("Computed Getters", () => {
    it("should return null booking data when required fields are missing", () => {
      const { result } = renderHook(() => useAppointmentStore());

      const bookingData = result.current.getBookingData();
      expect(bookingData).toBeNull();
    });

    it("should return correct booking data when all required fields are present", () => {
      const { result } = renderHook(() => useAppointmentStore());

      const service = { id: 1, name: "Haircut" };
      const staff = { id: 2, name: "John" };

      act(() => {
        result.current.selectService(service);
        result.current.selectStaff(staff);
        result.current.selectDate("2024-01-15");
        result.current.selectTime("14:30");
        result.current.setNotes("Special request");
        result.current.setCustomerInfo({
          firstName: "Jane",
          lastName: "Doe",
          phone: "1234567890",
        });
      });

      const bookingData = result.current.getBookingData();

      expect(bookingData).toEqual({
        serviceId: 1,
        staffId: 2,
        appointmentDate: "2024-01-15T14:30:00",
        notes: "Special request",
        customerInfo: {
          firstName: "Jane",
          lastName: "Doe",
          phone: "1234567890",
        },
      });
    });

    it("should check if booking is complete correctly", () => {
      const { result } = renderHook(() => useAppointmentStore());

      expect(result.current.isBookingComplete()).toBe(false);

      act(() => {
        result.current.selectService({ id: 1, name: "Haircut" });
        result.current.selectDate("2024-01-15");
        result.current.selectTime("14:30");
        result.current.setCustomerInfo({
          firstName: "Jane",
          lastName: "Doe",
          phone: "1234567890",
        });
      });

      expect(result.current.isBookingComplete()).toBe(true);
    });

    it("should check if can proceed to next step correctly for each step", () => {
      const { result } = renderHook(() => useAppointmentStore());

      // Step 1: Service selection required
      expect(result.current.canProceedToNextStep()).toBe(false);

      act(() => {
        result.current.selectService({ id: 1, name: "Haircut" });
      });

      expect(result.current.canProceedToNextStep()).toBe(true);

      // Step 2: Date and time selection required
      act(() => {
        result.current.setCurrentStep(2);
      });

      expect(result.current.canProceedToNextStep()).toBe(false);

      act(() => {
        result.current.selectDate("2024-01-15");
        result.current.selectTime("14:30");
      });

      expect(result.current.canProceedToNextStep()).toBe(true);

      // Step 3: Customer info required
      act(() => {
        result.current.setCurrentStep(3);
      });

      expect(result.current.canProceedToNextStep()).toBe(false);

      act(() => {
        result.current.setCustomerInfo({
          firstName: "Jane",
          lastName: "Doe",
          phone: "1234567890",
        });
      });

      expect(result.current.canProceedToNextStep()).toBe(true);
    });
  });
});
