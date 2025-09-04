/**
 * Authentication form validation schemas
 * Zod şemaları ile güvenli form validasyonu sağlar
 */

import { z } from "zod";

/**
 * Kullanıcı giriş formu validasyon şeması
 * Email formatı ve şifre uzunluğu kontrolü yapar
 */
export const loginSchema = z.object({
  email: z
    .string()
    .min(1, "Email adresi gereklidir")
    .email("Geçerli bir email adresi giriniz"),
  password: z
    .string()
    .min(1, "Şifre gereklidir")
    .min(6, "Şifre en az 6 karakter olmalıdır"),
});

/**
 * Kullanıcı kayıt formu validasyon şeması
 * Tüm gerekli alanları ve şifre onayını kontrol eder
 */
export const registerSchema = z
  .object({
    firstName: z
      .string()
      .min(1, "Ad gereklidir")
      .min(2, "Ad en az 2 karakter olmalıdır")
      .max(50, "Ad en fazla 50 karakter olabilir"),
    lastName: z
      .string()
      .min(1, "Soyad gereklidir")
      .min(2, "Soyad en az 2 karakter olmalıdır")
      .max(50, "Soyad en fazla 50 karakter olabilir"),
    email: z
      .string()
      .min(1, "Email adresi gereklidir")
      .email("Geçerli bir email adresi giriniz"),
    phone: z
      .string()
      .optional()
      .refine(
        val => !val || /^5\d{9}$/.test(val),
        "Geçerli telefon numarası giriniz (5XXXXXXXXX)"
      ),
    password: z
      .string()
      .min(1, "Şifre gereklidir")
      .min(6, "Şifre en az 6 karakter olmalıdır")
      .max(100, "Şifre en fazla 100 karakter olabilir"),
    confirmPassword: z.string().min(1, "Şifre onayı gereklidir"),
  })
  .refine(data => data.password === data.confirmPassword, {
    message: "Şifreler eşleşmiyor",
    path: ["confirmPassword"],
  });

/**
 * Şifre sıfırlama isteği validasyon şeması
 */
export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .min(1, "Email adresi gereklidir")
    .email("Geçerli bir email adresi giriniz"),
});

/**
 * Yeni şifre belirleme validasyon şeması
 */
export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(1, "Şifre gereklidir")
      .min(6, "Şifre en az 6 karakter olmalıdır")
      .max(100, "Şifre en fazla 100 karakter olabilir"),
    confirmPassword: z.string().min(1, "Şifre onayı gereklidir"),
  })
  .refine(data => data.password === data.confirmPassword, {
    message: "Şifreler eşleşmiyor",
    path: ["confirmPassword"],
  });

// TypeScript tip tanımlamaları
export type LoginFormData = z.infer<typeof loginSchema>;
export type RegisterFormData = z.infer<typeof registerSchema>;
export type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>;
