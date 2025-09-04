/**
 * Register Page
 * Kullanıcı kayıt sayfası
 */

import { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";

import { RegisterForm } from "@/components/forms/register-form";

export const metadata: Metadata = {
  title: "Hesap Oluştur | Beauty Salon",
  description: "Yeni hesap oluşturarak randevu alabilirsiniz",
};

/**
 * Register page component
 * Kullanıcı kayıt sayfası - form ve ek bağlantılar içerir
 */
export default function RegisterPage() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden">
      {/* Background Image */}
      <div className="absolute inset-0 z-0">
        <Image
          src="/images/auth-background-optimized.webp"
          alt="Yıldız Bayan Kuaförü - Lüks salon atmosferi"
          fill
          className="object-cover"
          priority
          quality={90}
        />
        <div className="from-secondary-900/80 via-primary-900/70 to-accent-900/80 absolute inset-0 bg-gradient-to-br" />
      </div>

      {/* Content */}
      <div className="relative z-10 w-full max-w-md space-y-6 p-4">
        {/* Logo/Brand Section */}
        <div className="text-center">
          <h1 className="font-luxury mb-2 text-4xl font-bold text-white drop-shadow-lg">
            Yıldız Bayan Kuaförü
          </h1>
          <p className="text-primary-100 drop-shadow-md">
            Güzelliğinizin adresi
          </p>
        </div>

        {/* Register Form */}
        <RegisterForm />

        {/* Additional Links */}
        <div className="space-y-4 text-center">
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-white/20" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="bg-black/20 px-4 text-white/80 backdrop-blur-sm">
                veya
              </span>
            </div>
          </div>

          <p className="text-sm text-white/90">
            Zaten hesabınız var mı?{" "}
            <Link
              href="/login"
              className="text-primary-300 hover:text-primary-200 font-medium transition-colors"
            >
              Giriş yapın
            </Link>
          </p>

          <div className="space-y-2 text-xs text-white/70">
            <p>
              Hesap oluşturarak{" "}
              <Link
                href="/privacy"
                className="underline transition-colors hover:text-white/90"
              >
                Gizlilik Politikası
              </Link>{" "}
              ve{" "}
              <Link
                href="/terms"
                className="underline transition-colors hover:text-white/90"
              >
                Kullanım Şartları
              </Link>
              &apos;nı kabul etmiş olursunuz.
            </p>

            <p className="text-center">
              <Link
                href="/"
                className="text-primary-300 hover:text-primary-200 transition-colors"
              >
                ← Ana sayfaya dön
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
