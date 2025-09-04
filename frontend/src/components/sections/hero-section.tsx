/**
 * Hero Section - Ana sayfa hero bölümü
 * Salon görseli, başlık ve ana CTA butonları içerir
 */
"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Calendar, Star, ArrowRight } from "lucide-react";

export function HeroSection() {
  return (
    <section className="relative flex min-h-screen items-center justify-center overflow-hidden">
      {/* Background Image */}
      <div className="absolute inset-0 z-0">
        <Image
          src="/images/hero-modern-salon-optimized.webp"
          alt="Yıldız Bayan Kuaförü - Modern lüks salon iç mekanı"
          fill
          className="object-cover"
          priority
          quality={90}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/40 to-black/60" />
      </div>

      {/* Content */}
      <div className="relative z-10 container mx-auto px-4 text-center text-white">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="mx-auto max-w-4xl"
        >
          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="mb-4 text-lg font-medium text-rose-300 md:text-xl"
          >
            Profesyonel Güzellik Merkezi
          </motion.p>

          {/* Main Title */}
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="mb-6 text-4xl leading-tight font-bold md:text-6xl lg:text-7xl"
          >
            <span className="bg-gradient-to-r from-rose-400 to-purple-400 bg-clip-text text-transparent">
              Yıldız Bayan Kuaförü
            </span>
            <span className="mt-2 block text-3xl text-white md:text-4xl lg:text-5xl">
              Güzelliğinizin Yıldızı Olun
            </span>
          </motion.h1>

          {/* Description */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.6 }}
            className="mx-auto mb-8 max-w-2xl text-lg leading-relaxed text-gray-200 md:text-xl"
          >
            Uzman ekibimiz ve son teknoloji ekipmanlarımızla size özel güzellik
            deneyimi sunuyoruz. Kendinizi şımartın ve yeniden keşfedin.
          </motion.p>

          {/* CTA Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.8 }}
            className="flex flex-col items-center justify-center gap-4 sm:flex-row"
          >
            <Button
              asChild
              size="lg"
              className="rounded-full bg-gradient-to-r from-rose-500 to-purple-500 px-8 py-3 font-semibold text-white shadow-lg transition-all duration-300 hover:from-rose-600 hover:to-purple-600 hover:shadow-xl"
            >
              <Link
                href="/appointments/book"
                className="flex items-center gap-2"
              >
                <Calendar className="h-5 w-5" />
                Hemen Randevu Al
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>

            <Button
              asChild
              variant="outline"
              size="lg"
              className="rounded-full border-2 border-white bg-white/10 px-8 py-3 font-semibold text-white backdrop-blur-sm transition-all duration-300 hover:bg-white hover:text-gray-900"
            >
              <Link href="/services" className="flex items-center gap-2">
                <Star className="h-5 w-5" />
                Hizmetlerimizi Keşfedin
              </Link>
            </Button>
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 1.0 }}
            className="mx-auto mt-16 grid max-w-md grid-cols-3 gap-8"
          >
            <div className="text-center">
              <div className="mb-1 text-2xl font-bold text-rose-400 md:text-3xl">
                500+
              </div>
              <div className="text-sm text-gray-300">Mutlu Müşteri</div>
            </div>
            <div className="text-center">
              <div className="mb-1 text-2xl font-bold text-purple-400 md:text-3xl">
                5+
              </div>
              <div className="text-sm text-gray-300">Yıl Deneyim</div>
            </div>
            <div className="text-center">
              <div className="mb-1 text-2xl font-bold text-rose-400 md:text-3xl">
                20+
              </div>
              <div className="text-sm text-gray-300">Hizmet Çeşidi</div>
            </div>
          </motion.div>
        </motion.div>
      </div>

      {/* Scroll Indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, delay: 1.2 }}
        className="absolute bottom-8 left-1/2 z-10 -translate-x-1/2 transform"
      >
        <motion.div
          animate={{ y: [0, 10, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="flex h-10 w-6 justify-center rounded-full border-2 border-white/50"
        >
          <motion.div
            animate={{ y: [0, 12, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="mt-2 h-3 w-1 rounded-full bg-white/70"
          />
        </motion.div>
      </motion.div>
    </section>
  );
}
