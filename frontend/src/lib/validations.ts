/**
 * Authentication form validation schemas
 * Zod kullanarak form validasyonları
 */
import { z } from "zod";

/**
 * Login form validation schema
 */
export const loginSchema = z.object({
  email: z
    .string()
    .min(1, { message: "Email adresi zorunludur" })
    .email({ message: "Geçerli bir email adresi giriniz" }),

  password: z
    .string()
    .min(1, { message: "Şifre zorunludur" })
    .min(6, { message: "Şifre en az 6 karakter olmalıdır" }),
});

/**
 * Register form validation schema
 */
export const registerSchema = z
  .object({
    firstName: z
      .string()
      .min(1, { message: "Ad zorunludur" })
      .min(2, { message: "Ad en az 2 karakter olmalıdır" })
      .max(50, { message: "Ad en fazla 50 karakter olabilir" }),

    lastName: z
      .string()
      .min(1, { message: "Soyad zorunludur" })
      .min(2, { message: "Soyad en az 2 karakter olmalıdır" })
      .max(50, { message: "Soyad en fazla 50 karakter olabilir" }),

    email: z
      .string()
      .min(1, { message: "Email adresi zorunludur" })
      .email({ message: "Geçerli bir email adresi giriniz" }),

    phone: z
      .string()
      .min(1, { message: "Telefon numarası zorunludur" })
      .regex(/^5\d{9}$/, {
        message: "Geçerli bir telefon numarası giriniz (5xxxxxxxxx)",
      }),

    password: z
      .string()
      .min(1, { message: "Şifre zorunludur" })
      .min(8, { message: "Şifre en az 8 karakter olmalıdır" })
      .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, {
        message: "Şifre en az bir büyük harf, bir küçük harf ve bir rakam içermelidir",
      }),

    confirmPassword: z
      .string()
      .min(1, { message: "Şifre tekrarı zorunludur" }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Şifreler eşleşmiyor",
    path: ["confirmPassword"],
  });

/**
 * Type exports for form data
 */
export type LoginFormData = z.infer<typeof loginSchema>;
export type RegisterFormData = z.infer<typeof registerSchema>;