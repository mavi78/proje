/**
 * Authentication type definitions
 * Kimlik doğrulama ile ilgili TypeScript tip tanımlamaları
 */

/**
 * Kullanıcı rolleri enum
 * Backend ile uyumlu rol tanımlamaları
 */
export enum UserRole {
  ADMIN = "ADMIN",
  STAFF = "STAFF",
  CUSTOMER = "CUSTOMER",
}

/**
 * Kullanıcı interface
 * Backend User entity ile uyumlu
 */
export interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Giriş bilgileri interface
 * Login form için kullanılır
 */
export interface LoginCredentials {
  email: string;
  password: string;
}

/**
 * Kayıt bilgileri interface
 * Register form için kullanılır
 */
export interface RegisterData {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  password: string;
}

/**
 * Authentication response interface
 * Backend'den gelen auth response formatı
 */
export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

/**
 * Refresh token request interface
 * Token yenileme isteği için kullanılır
 */
export interface RefreshTokenRequest {
  refreshToken: string;
}

/**
 * JWT payload interface
 * Token içeriği için kullanılır
 */
export interface JWTPayload {
  sub: number; // user id
  email: string;
  role: UserRole;
  iat: number; // issued at
  exp: number; // expires at
}

/**
 * Authentication context type
 * React context için kullanılır
 */
export interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (userData: RegisterData) => Promise<void>;
  logout: () => void;
  clearError: () => void;
}

/**
 * Protected route props
 * Route protection için kullanılır
 */
export interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: UserRole;
  fallback?: React.ReactNode;
}

/**
 * Dashboard route helper
 * Rol bazlı dashboard yönlendirmesi için
 */
export const getDashboardRoute = (role: UserRole): string => {
  switch (role) {
    case UserRole.ADMIN:
      return "/dashboard/admin";
    case UserRole.STAFF:
      return "/dashboard/staff";
    case UserRole.CUSTOMER:
      return "/dashboard/customer";
    default:
      return "/";
  }
};

/**
 * Role permission checker
 * Rol bazlı yetki kontrolü için
 */
export const hasPermission = (
  userRole: UserRole,
  requiredRole: UserRole
): boolean => {
  const roleHierarchy = {
    [UserRole.CUSTOMER]: 1,
    [UserRole.STAFF]: 2,
    [UserRole.ADMIN]: 3,
  };

  return roleHierarchy[userRole] >= roleHierarchy[requiredRole];
};
