/**
 * Kullanıcı rolleri enum'u
 */
export enum UserRole {
  ADMIN = "ADMIN",
  STAFF = "STAFF",
  CUSTOMER = "CUSTOMER",
}

/**
 * Randevu durumları enum'u
 */
export enum AppointmentStatus {
  PENDING = "PENDING",
  CONFIRMED = "CONFIRMED",
  COMPLETED = "COMPLETED",
  CANCELLED = "CANCELLED",
}

/**
 * Haftanın günleri enum'u
 */
export enum DayOfWeek {
  MONDAY = "MONDAY",
  TUESDAY = "TUESDAY",
  WEDNESDAY = "WEDNESDAY",
  THURSDAY = "THURSDAY",
  FRIDAY = "FRIDAY",
  SATURDAY = "SATURDAY",
  SUNDAY = "SUNDAY",
}

/**
 * Kullanıcı interface'i
 */
export interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

/**
 * Randevu interface'i
 */
export interface Appointment {
  id: number;
  userId: number;
  serviceId: number;
  staffId?: number;
  appointmentDate: string;
  status: AppointmentStatus;
  trackingNumber: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  user: User;
  service: Service;
  staff?: Staff;
}

/**
 * Hizmet interface'i
 */
export interface Service {
  id: number;
  name: string;
  description: string;
  price: number;
  duration: number;
  categoryId?: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  category?: ServiceCategory;
}

/**
 * Hizmet kategorisi interface'i
 */
export interface ServiceCategory {
  id: number;
  name: string;
  description?: string;
  isActive: boolean;
  services: Service[];
}

/**
 * Çalışan interface'i
 */
export interface Staff {
  id: number;
  userId: number;
  specialization?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  user: User;
  workingHours: WorkingHours[];
}

/**
 * Çalışma saatleri interface'i
 */
export interface WorkingHours {
  id: number;
  staffId: number;
  dayOfWeek?: DayOfWeek;
  startTime: string;
  endTime: string;
  specificDate?: string;
  isSpecialDay: boolean;
}

/**
 * API Response interface'i
 */
export interface ApiResponse<T> {
  data?: T;
  message?: string;
  _metadata: {
    version: string;
    timestamp: string;
  };
}

/**
 * API Error interface'i
 */
export interface ApiError {
  message: string;
  statusCode: number;
  error?: string;
}

/**
 * Login credentials interface'i
 */
export interface LoginCredentials {
  email: string;
  password: string;
}

/**
 * Authentication response interface'i
 */
export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

/**
 * Randevu oluşturma DTO'su
 */
export interface CreateAppointmentDto {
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
