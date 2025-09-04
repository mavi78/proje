/**
 * Auth işlemleri için interface tanımları
 * JWT payload, auth result ve token result interface'leri
 */

/**
 * JWT Token Payload Interface
 * Token içinde taşınan kullanıcı bilgileri
 */
export interface JwtPayload {
  sub: number; // User ID (subject)
  email: string;
  role: string;
  iat?: number; // Issued at
  exp?: number; // Expires at
}

/**
 * Auth işlemleri sonuç interface'i
 * Login ve register işlemlerinin döndürdüğü veri yapısı
 */
export interface AuthResult {
  user: {
    id: number;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
    staff?: any; // Staff relation varsa
  };
  accessToken: string;
  refreshToken: string;
}

/**
 * Token işlemleri sonuç interface'i
 * Token yenileme işleminin döndürdüğü veri yapısı
 */
export interface TokenResult {
  accessToken: string;
  refreshToken: string;
}

/**
 * Kullanıcı doğrulama interface'i
 * Passport strategy'lerinde kullanılan kullanıcı bilgileri
 */
export interface ValidatedUser {
  id: number;
  sub: number; // Passport.js standardı için
  email: string;
  role: string;
  firstName: string;
  lastName: string;
}
