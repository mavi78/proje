/**
 * Header component - Ana navigasyon bileşeni
 * Responsive tasarım ile tüm cihazlarda uyumlu çalışır
 */
"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/stores/auth-store";
import { Menu, X, Calendar, LogIn, UserPlus } from "lucide-react";

export function Header() {
  const [isMenuOpen, setIsMenuOpen] = React.useState(false);
  const { isAuthenticated } = useAuthStore();

  const toggleMenu = () => setIsMenuOpen(!isMenuOpen);

  return (
    <header className="fixed top-0 z-50 w-full bg-white/95 shadow-sm backdrop-blur-sm">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-3">
            <motion.div
              whileHover={{ scale: 1.05 }}
              className="flex items-center space-x-2"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-r from-rose-400 to-purple-400">
                <span className="text-lg font-bold text-white">Y</span>
              </div>
              <div className="bg-gradient-to-r from-rose-400 to-purple-400 bg-clip-text text-xl font-bold text-transparent md:text-2xl">
                Yıldız Bayan Kuaförü
              </div>
            </motion.div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden items-center space-x-8 md:flex">
            <Link
              href="/"
              className="text-gray-700 transition-colors hover:text-rose-500"
            >
              Ana Sayfa
            </Link>
            <Link
              href="/services"
              className="text-gray-700 transition-colors hover:text-rose-500"
            >
              Hizmetler
            </Link>
            <Link
              href="/gallery"
              className="text-gray-700 transition-colors hover:text-rose-500"
            >
              Galeri
            </Link>
            <Link
              href="/about"
              className="text-gray-700 transition-colors hover:text-rose-500"
            >
              Hakkımızda
            </Link>
            <Link
              href="/contact"
              className="text-gray-700 transition-colors hover:text-rose-500"
            >
              İletişim
            </Link>
          </nav>

          {/* Desktop Auth Buttons */}
          <div className="hidden items-center space-x-4 md:flex">
            {!isAuthenticated ? (
              <>
                <Button asChild variant="ghost">
                  <Link href="/login" className="flex items-center gap-2">
                    <LogIn className="h-4 w-4" />
                    Giriş
                  </Link>
                </Button>
                <Button asChild>
                  <Link href="/register" className="flex items-center gap-2">
                    <UserPlus className="h-4 w-4" />
                    Kayıt Ol
                  </Link>
                </Button>
              </>
            ) : (
              <Button asChild>
                <Link
                  href="/appointments/book"
                  className="flex items-center gap-2"
                >
                  <Calendar className="h-4 w-4" />
                  Randevu Al
                </Link>
              </Button>
            )}
          </div>

          {/* Mobile Menu Button */}
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={toggleMenu}
          >
            {isMenuOpen ? (
              <X className="h-6 w-6" />
            ) : (
              <Menu className="h-6 w-6" />
            )}
          </Button>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="border-t py-4 md:hidden"
          >
            <nav className="flex flex-col space-y-4">
              <Link
                href="/"
                className="text-gray-700 transition-colors hover:text-rose-500"
                onClick={() => setIsMenuOpen(false)}
              >
                Ana Sayfa
              </Link>
              <Link
                href="/services"
                className="text-gray-700 transition-colors hover:text-rose-500"
                onClick={() => setIsMenuOpen(false)}
              >
                Hizmetler
              </Link>
              <Link
                href="/gallery"
                className="text-gray-700 transition-colors hover:text-rose-500"
                onClick={() => setIsMenuOpen(false)}
              >
                Galeri
              </Link>
              <Link
                href="/about"
                className="text-gray-700 transition-colors hover:text-rose-500"
                onClick={() => setIsMenuOpen(false)}
              >
                Hakkımızda
              </Link>
              <Link
                href="/contact"
                className="text-gray-700 transition-colors hover:text-rose-500"
                onClick={() => setIsMenuOpen(false)}
              >
                İletişim
              </Link>

              {/* Mobile Auth Buttons */}
              <div className="flex flex-col space-y-2 border-t pt-4">
                {!isAuthenticated ? (
                  <>
                    <Button asChild variant="ghost" className="justify-start">
                      <Link href="/login" className="flex items-center gap-2">
                        <LogIn className="h-4 w-4" />
                        Giriş Yap
                      </Link>
                    </Button>
                    <Button asChild className="justify-start">
                      <Link
                        href="/register"
                        className="flex items-center gap-2"
                      >
                        <UserPlus className="h-4 w-4" />
                        Kayıt Ol
                      </Link>
                    </Button>
                  </>
                ) : (
                  <Button asChild className="justify-start">
                    <Link
                      href="/appointments/book"
                      className="flex items-center gap-2"
                    >
                      <Calendar className="h-4 w-4" />
                      Randevu Al
                    </Link>
                  </Button>
                )}
              </div>
            </nav>
          </motion.div>
        )}
      </div>
    </header>
  );
}
