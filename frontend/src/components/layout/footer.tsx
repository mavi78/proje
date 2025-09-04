/**
 * Footer component - Site alt bilgi bileşeni
 * Salon bilgileri, linkler ve iletişim detayları içerir
 */
"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  Instagram,
  Facebook,
  Twitter,
} from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-gradient-to-r from-gray-900 to-gray-800 text-white">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          {/* Salon Bilgileri */}
          <div className="space-y-4">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="mb-2 flex items-center space-x-2"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-r from-rose-400 to-purple-400">
                <span className="text-sm font-bold text-white">Y</span>
              </div>
              <h3 className="bg-gradient-to-r from-rose-400 to-purple-400 bg-clip-text text-xl font-bold text-transparent">
                Yıldız Bayan Kuaförü
              </h3>
            </motion.div>
            <p className="text-sm leading-relaxed text-gray-300">
              Profesyonel güzellik hizmetleri ile kendinizi özel hissedin. Uzman
              ekibimiz ve kaliteli ürünlerimizle size en iyi hizmeti sunuyoruz.
            </p>
          </div>

          {/* Hızlı Linkler */}
          <div className="space-y-4">
            <h4 className="text-lg font-semibold text-rose-400">
              Hızlı Linkler
            </h4>
            <nav className="flex flex-col space-y-2">
              <Link
                href="/services"
                className="text-sm text-gray-300 transition-colors hover:text-rose-400"
              >
                Hizmetlerimiz
              </Link>
              <Link
                href="/gallery"
                className="text-sm text-gray-300 transition-colors hover:text-rose-400"
              >
                Galeri
              </Link>
              <Link
                href="/appointments/book"
                className="text-sm text-gray-300 transition-colors hover:text-rose-400"
              >
                Randevu Al
              </Link>
              <Link
                href="/about"
                className="text-sm text-gray-300 transition-colors hover:text-rose-400"
              >
                Hakkımızda
              </Link>
              <Link
                href="/contact"
                className="text-sm text-gray-300 transition-colors hover:text-rose-400"
              >
                İletişim
              </Link>
            </nav>
          </div>

          {/* İletişim Bilgileri */}
          <div className="space-y-4">
            <h4 className="text-lg font-semibold text-rose-400">İletişim</h4>
            <div className="space-y-3">
              <div className="flex items-center space-x-3">
                <MapPin className="h-4 w-4 flex-shrink-0 text-rose-400" />
                <span className="text-sm text-gray-300">
                  Atatürk Cad. No: 123, Kadıköy/İstanbul
                </span>
              </div>
              <div className="flex items-center space-x-3">
                <Phone className="h-4 w-4 flex-shrink-0 text-rose-400" />
                <span className="text-sm text-gray-300">
                  +90 (212) 555-0123
                </span>
              </div>
              <div className="flex items-center space-x-3">
                <Mail className="h-4 w-4 flex-shrink-0 text-rose-400" />
                <span className="text-sm text-gray-300">
                  info@beautysalon.com
                </span>
              </div>
            </div>
          </div>

          {/* Çalışma Saatleri ve Sosyal Medya */}
          <div className="space-y-4">
            <h4 className="text-lg font-semibold text-rose-400">
              Çalışma Saatleri
            </h4>
            <div className="space-y-2">
              <div className="flex items-center space-x-3">
                <Clock className="h-4 w-4 flex-shrink-0 text-rose-400" />
                <div className="text-sm text-gray-300">
                  <div>Pazartesi - Cumartesi</div>
                  <div>09:00 - 19:00</div>
                </div>
              </div>
              <div className="ml-7 text-sm text-gray-300">Pazar: Kapalı</div>
            </div>

            {/* Sosyal Medya */}
            <div className="pt-4">
              <h5 className="mb-3 text-sm font-semibold text-rose-400">
                Bizi Takip Edin
              </h5>
              <div className="flex space-x-3">
                <motion.a
                  href="#"
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  className="rounded-full bg-gray-700 p-2 transition-colors hover:bg-rose-500"
                >
                  <Instagram className="h-4 w-4" />
                </motion.a>
                <motion.a
                  href="#"
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  className="rounded-full bg-gray-700 p-2 transition-colors hover:bg-rose-500"
                >
                  <Facebook className="h-4 w-4" />
                </motion.a>
                <motion.a
                  href="#"
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  className="rounded-full bg-gray-700 p-2 transition-colors hover:bg-rose-500"
                >
                  <Twitter className="h-4 w-4" />
                </motion.a>
              </div>
            </div>
          </div>
        </div>

        {/* Alt Çizgi */}
        <div className="mt-8 border-t border-gray-700 pt-8 text-center">
          <p className="text-sm text-gray-400">
            © 2024 Yıldız Bayan Kuaförü. Tüm hakları saklıdır. |
            <Link
              href="/privacy"
              className="ml-1 transition-colors hover:text-rose-400"
            >
              Gizlilik Politikası
            </Link>{" "}
            |
            <Link
              href="/terms"
              className="ml-1 transition-colors hover:text-rose-400"
            >
              Kullanım Şartları
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
