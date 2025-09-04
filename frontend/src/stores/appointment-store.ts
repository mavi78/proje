/**
 * Appointment Management Zustand Store
 * Randevu rezervasyon sürecini ve durumunu yönetir
 */
import { create } from "zustand";
import { devtools } from "zustand/middleware";

/**
 * Randevu durumları
 */
export type AppointmentStatus =
  | "PENDING"
  | "CONFIRMED"
  | "CANCELLED"
  | "COMPLETED"
  | "NO_SHOW";

/**
 * Randevu tipi tanımı
 */
export interface Appointment {
  id: number;
  serviceId: number;
  customerId: number;
  staffId: number;
  appointmentDate: string;
  status: AppointmentStatus;
  notes?: string;
  trackingNumber: string;
  totalPrice: number;
  createdAt: string;
  updatedAt: string;

  // İlişkili veriler
  service?: {
    id: number;
    name: string;
    duration: number;
    price: number;
  };
  customer?: {
    id: number;
    firstName: string;
    lastName: string;
    phone: string;
    email?: string;
  };
  staff?: {
    id: number;
    firstName: string;
    lastName: string;
  };
}

/**
 * Randevu rezervasyon form verileri
 */
export interface AppointmentBookingData {
  serviceId: number;
  staffId?: number;
  appointmentDate: string;
  notes?: string;
  customerInfo?: {
    firstName: string;
    lastName: string;
    phone: string;
    email?: string;
  };
}

/**
 * Müsait zaman slotu
 */
export interface TimeSlot {
  time: string;
  available: boolean;
  staffId?: number;
  staffName?: string;
}

/**
 * Appointment state tipi
 */
interface AppointmentState {
  // Booking process state
  currentStep: number;
  selectedService: any | null;
  selectedStaff: any | null;
  selectedDate: string | null;
  selectedTime: string | null;
  customerInfo: AppointmentBookingData["customerInfo"] | null;
  notes: string;

  // Available slots
  availableSlots: TimeSlot[];
  isLoadingSlots: boolean;

  // Current appointment (for tracking)
  currentAppointment: Appointment | null;

  // UI state
  isLoading: boolean;
  error: string | null;

  // Success state
  bookingSuccess: boolean;
  trackingNumber: string | null;
}

/**
 * Appointment actions tipi
 */
interface AppointmentActions {
  // Booking process actions
  setCurrentStep: (step: number) => void;
  nextStep: () => void;
  previousStep: () => void;
  resetBooking: () => void;

  // Selection actions
  selectService: (service: any) => void;
  selectStaff: (staff: any) => void;
  selectDate: (date: string) => void;
  selectTime: (time: string) => void;
  setCustomerInfo: (info: AppointmentBookingData["customerInfo"]) => void;
  setNotes: (notes: string) => void;

  // Available slots actions
  setAvailableSlots: (slots: TimeSlot[]) => void;
  setLoadingSlots: (loading: boolean) => void;

  // Appointment actions
  setCurrentAppointment: (appointment: Appointment | null) => void;

  // UI state actions
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;

  // Success state actions
  setBookingSuccess: (success: boolean, trackingNumber?: string) => void;

  // Computed getters
  getBookingData: () => AppointmentBookingData | null;
  isBookingComplete: () => boolean;
  canProceedToNextStep: () => boolean;
}

/**
 * Appointment store tipi
 */
type AppointmentStore = AppointmentState & AppointmentActions;

/**
 * Appointment Management Zustand Store
 * Randevu rezervasyon sürecini step-by-step yönetir
 */
export const useAppointmentStore = create<AppointmentStore>()(
  devtools(
    (set, get) => ({
      // Initial state
      currentStep: 1,
      selectedService: null,
      selectedStaff: null,
      selectedDate: null,
      selectedTime: null,
      customerInfo: null,
      notes: "",

      availableSlots: [],
      isLoadingSlots: false,

      currentAppointment: null,

      isLoading: false,
      error: null,

      bookingSuccess: false,
      trackingNumber: null,

      /**
       * Booking process step management
       */
      setCurrentStep: step => {
        set({ currentStep: step });
      },

      nextStep: () => {
        const { currentStep, canProceedToNextStep } = get();
        if (canProceedToNextStep() && currentStep < 4) {
          set({ currentStep: currentStep + 1 });
        }
      },

      previousStep: () => {
        const { currentStep } = get();
        if (currentStep > 1) {
          set({ currentStep: currentStep - 1 });
        }
      },

      resetBooking: () => {
        set({
          currentStep: 1,
          selectedService: null,
          selectedStaff: null,
          selectedDate: null,
          selectedTime: null,
          customerInfo: null,
          notes: "",
          availableSlots: [],
          isLoadingSlots: false,
          currentAppointment: null,
          isLoading: false,
          error: null,
          bookingSuccess: false,
          trackingNumber: null,
        });
      },

      /**
       * Selection actions
       */
      selectService: service => {
        set({
          selectedService: service,
          // Service değiştiğinde staff ve slot'ları resetle
          selectedStaff: null,
          selectedDate: null,
          selectedTime: null,
          availableSlots: [],
        });
      },

      selectStaff: staff => {
        set({
          selectedStaff: staff,
          // Staff değiştiğinde slot'ları resetle
          selectedDate: null,
          selectedTime: null,
          availableSlots: [],
        });
      },

      selectDate: date => {
        set({
          selectedDate: date,
          // Tarih değiştiğinde time'ı resetle
          selectedTime: null,
        });
      },

      selectTime: time => {
        set({ selectedTime: time });
      },

      setCustomerInfo: info => {
        set({ customerInfo: info });
      },

      setNotes: notes => {
        set({ notes });
      },

      /**
       * Available slots management
       */
      setAvailableSlots: slots => {
        set({ availableSlots: slots });
      },

      setLoadingSlots: loading => {
        set({ isLoadingSlots: loading });
      },

      /**
       * Appointment management
       */
      setCurrentAppointment: appointment => {
        set({ currentAppointment: appointment });
      },

      /**
       * UI state management
       */
      setLoading: loading => {
        set({ isLoading: loading });
      },

      setError: error => {
        set({ error });
      },

      clearError: () => {
        set({ error: null });
      },

      /**
       * Success state management
       */
      setBookingSuccess: (success, trackingNumber) => {
        set({
          bookingSuccess: success,
          trackingNumber: trackingNumber || null,
        });
      },

      /**
       * Computed getters
       */
      getBookingData: () => {
        const state = get();

        if (
          !state.selectedService ||
          !state.selectedDate ||
          !state.selectedTime
        ) {
          return null;
        }

        return {
          serviceId: state.selectedService.id,
          staffId: state.selectedStaff?.id,
          appointmentDate: `${state.selectedDate}T${state.selectedTime}:00`,
          notes: state.notes || undefined,
          customerInfo: state.customerInfo || undefined,
        };
      },

      isBookingComplete: () => {
        const state = get();
        return !!(
          state.selectedService &&
          state.selectedDate &&
          state.selectedTime &&
          state.customerInfo?.firstName &&
          state.customerInfo?.lastName &&
          state.customerInfo?.phone
        );
      },

      canProceedToNextStep: () => {
        const state = get();

        switch (state.currentStep) {
          case 1: // Service selection
            return !!state.selectedService;

          case 2: // Date & Time selection
            return !!(state.selectedDate && state.selectedTime);

          case 3: // Customer info
            return !!(
              state.customerInfo?.firstName &&
              state.customerInfo?.lastName &&
              state.customerInfo?.phone
            );

          case 4: // Confirmation
            return state.isBookingComplete();

          default:
            return false;
        }
      },
    }),
    {
      name: "appointment-store", // DevTools'da görünecek isim
    }
  )
);

/**
 * Appointment store selector'ları
 * Component'lerde kullanım kolaylığı için
 */
export const useAppointmentBooking = () => {
  const store = useAppointmentStore();

  return {
    // State
    currentStep: store.currentStep,
    selectedService: store.selectedService,
    selectedStaff: store.selectedStaff,
    selectedDate: store.selectedDate,
    selectedTime: store.selectedTime,
    customerInfo: store.customerInfo,
    notes: store.notes,
    isLoading: store.isLoading,
    error: store.error,
    bookingSuccess: store.bookingSuccess,
    trackingNumber: store.trackingNumber,

    // Actions
    selectService: store.selectService,
    selectStaff: store.selectStaff,
    selectDate: store.selectDate,
    selectTime: store.selectTime,
    setCustomerInfo: store.setCustomerInfo,
    setNotes: store.setNotes,
    nextStep: store.nextStep,
    previousStep: store.previousStep,
    resetBooking: store.resetBooking,
    clearError: store.clearError,

    // Computed
    canProceed: store.canProceedToNextStep(),
    isComplete: store.isBookingComplete(),
    bookingData: store.getBookingData(),
  };
};

/**
 * Available slots selector
 */
export const useAvailableSlots = () => {
  const store = useAppointmentStore();

  return {
    slots: store.availableSlots,
    isLoading: store.isLoadingSlots,
    setSlots: store.setAvailableSlots,
    setLoading: store.setLoadingSlots,
  };
};

export default useAppointmentStore;
