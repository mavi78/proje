/**
 * Register Form Component
 * Kullanıcı kayıt formu - React Hook Form ve Zod validasyonu ile
 */

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { Eye, EyeOff, UserPlus, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

import { registerSchema, type RegisterFormData } from "@/lib/validations/auth";
import { useAuthStore } from "@/stores/auth-store";
import { getDashboardRoute } from "@/types/auth";

/**
 * Register form component props
 */
interface RegisterFormProps {
  onSuccess?: () => void;
  redirectTo?: string;
}

/**
 * Kullanıcı kayıt formu bileşeni
 * React Hook Form ve Zod validasyonu ile güvenli kayıt işlemi
 * @param onSuccess - Kayıt başarılı olduğunda çağrılacak fonksiyon
 * @param redirectTo - Kayıt sonrası yönlendirilecek sayfa
 * @returns Kayıt formu bileşeni
 */
export function RegisterForm({ onSuccess, redirectTo }: RegisterFormProps) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Zustand store hooks
  const { register } = useAuthStore();
  const { isLoading, error, clearError } = useAuthStore();

  // React Hook Form setup
  const form = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      password: "",
      confirmPassword: "",
    },
  });

  /**
   * Form submit handler
   * Kayıt işlemini gerçekleştirir ve başarılı olursa yönlendirir
   */
  const onSubmit = async (data: RegisterFormData) => {
    try {
      clearError();

      // confirmPassword'u çıkar, sadece gerekli alanları gönder
      const { confirmPassword, ...registerData } = data;

      await register(registerData);

      toast.success("Kayıt başarılı! Hoş geldiniz.");

      // Success callback varsa çağır
      if (onSuccess) {
        onSuccess();
      }

      // Yönlendirme işlemi
      if (redirectTo) {
        router.push(redirectTo);
      } else {
        // Ana sayfaya yönlendir
        router.push("/");
      }
    } catch (error: unknown) {
      // Hata durumunda toast mesajı göster
      console.error("Register error:", error);

      let errorMessage = "Kayıt başarısız";

      if (error && typeof error === "object") {
        const axiosError = error as any;
        if (axiosError.response?.data?.message) {
          errorMessage = axiosError.response.data.message;
        } else if (axiosError.message) {
          errorMessage = axiosError.message;
        }
      }

      toast.error(errorMessage);
    }
  };

  /**
   * Şifre görünürlüğünü toggle eder
   */
  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  /**
   * Şifre onayı görünürlüğünü toggle eder
   */
  const toggleConfirmPasswordVisibility = () => {
    setShowConfirmPassword(!showConfirmPassword);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="mx-auto w-full max-w-md"
    >
      <Card className="border-0 bg-white/10 shadow-2xl backdrop-blur-md">
        <CardHeader className="space-y-1 text-center">
          <CardTitle className="font-luxury text-2xl text-white drop-shadow-md">
            Hesap Oluştur
          </CardTitle>
          <CardDescription className="text-white/80">
            Yeni hesap oluşturarak randevu alabilirsiniz
          </CardDescription>
        </CardHeader>

        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              {/* First Name and Last Name Row */}
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="firstName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-medium text-white/90">
                        Ad
                      </FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          placeholder="Adınız"
                          className="focus:border-primary-400 focus:ring-primary-400 h-11 border-white/20 bg-white/10 text-white backdrop-blur-sm placeholder:text-white/60"
                          disabled={isLoading}
                        />
                      </FormControl>
                      <FormMessage className="text-sm text-red-300" />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="lastName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-medium text-white/90">
                        Soyad
                      </FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          placeholder="Soyadınız"
                          className="focus:border-primary-400 focus:ring-primary-400 h-11 border-white/20 bg-white/10 text-white backdrop-blur-sm placeholder:text-white/60"
                          disabled={isLoading}
                        />
                      </FormControl>
                      <FormMessage className="text-sm text-red-300" />
                    </FormItem>
                  )}
                />
              </div>

              {/* Email Field */}
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-medium text-white/90">
                      Email Adresi
                    </FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="email"
                        placeholder="ornek@email.com"
                        className="focus:border-primary-400 focus:ring-primary-400 h-11 border-white/20 bg-white/10 text-white backdrop-blur-sm placeholder:text-white/60"
                        disabled={isLoading}
                      />
                    </FormControl>
                    <FormMessage className="text-sm text-red-300" />
                  </FormItem>
                )}
              />

              {/* Phone Field */}
              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-medium text-white/90">
                      Telefon (Opsiyonel)
                    </FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="tel"
                        placeholder="5XXXXXXXXX"
                        className="focus:border-primary-400 focus:ring-primary-400 h-11 border-white/20 bg-white/10 text-white backdrop-blur-sm placeholder:text-white/60"
                        disabled={isLoading}
                      />
                    </FormControl>
                    <FormMessage className="text-sm text-red-300" />
                  </FormItem>
                )}
              />

              {/* Password Field */}
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-medium text-white/90">
                      Şifre
                    </FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input
                          {...field}
                          type={showPassword ? "text" : "password"}
                          placeholder="••••••••"
                          className="focus:border-primary-400 focus:ring-primary-400 h-11 border-white/20 bg-white/10 pr-10 text-white backdrop-blur-sm placeholder:text-white/60"
                          disabled={isLoading}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute top-0 right-0 h-full px-3 py-2 hover:bg-white/10"
                          onClick={togglePasswordVisibility}
                          disabled={isLoading}
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4 text-white/70" />
                          ) : (
                            <Eye className="h-4 w-4 text-white/70" />
                          )}
                        </Button>
                      </div>
                    </FormControl>
                    <FormMessage className="text-sm text-red-300" />
                  </FormItem>
                )}
              />

              {/* Confirm Password Field */}
              <FormField
                control={form.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-medium text-white/90">
                      Şifre Onayı
                    </FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input
                          {...field}
                          type={showConfirmPassword ? "text" : "password"}
                          placeholder="••••••••"
                          className="focus:border-primary-400 focus:ring-primary-400 h-11 border-white/20 bg-white/10 pr-10 text-white backdrop-blur-sm placeholder:text-white/60"
                          disabled={isLoading}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute top-0 right-0 h-full px-3 py-2 hover:bg-white/10"
                          onClick={toggleConfirmPasswordVisibility}
                          disabled={isLoading}
                        >
                          {showConfirmPassword ? (
                            <EyeOff className="h-4 w-4 text-white/70" />
                          ) : (
                            <Eye className="h-4 w-4 text-white/70" />
                          )}
                        </Button>
                      </div>
                    </FormControl>
                    <FormMessage className="text-sm text-red-300" />
                  </FormItem>
                )}
              />

              {/* Error Message */}
              {error && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="rounded-md border border-red-300/30 bg-red-500/20 p-3 backdrop-blur-sm"
                >
                  <p className="text-sm text-red-200">{error}</p>
                </motion.div>
              )}

              {/* Submit Button */}
              <Button
                type="submit"
                className="from-secondary-500 to-secondary-600 hover:from-secondary-600 hover:to-secondary-700 h-11 w-full bg-gradient-to-r font-medium text-white transition-all duration-300 hover:shadow-lg disabled:opacity-50"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Hesap oluşturuluyor...
                  </>
                ) : (
                  <>
                    <UserPlus className="mr-2 h-4 w-4" />
                    Hesap Oluştur
                  </>
                )}
              </Button>

              {/* Login Link */}
              <div className="text-center">
                <p className="text-sm text-white/90">
                  Zaten hesabınız var mı?{" "}
                  <Button
                    type="button"
                    variant="link"
                    className="text-primary-300 hover:text-primary-200 h-auto p-0 font-normal"
                    onClick={() => router.push("/login")}
                  >
                    Giriş yapın
                  </Button>
                </p>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </motion.div>
  );
}
