/**
 * Testimonials Section - Müşteri yorumları bölümü
 * Veritabanından gelen onaylanmış yorumları showcase eden animasyonlu kartlar
 */
"use client";

import React from "react";
import { motion, type Variants } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Star, Quote, Loader2 } from "lucide-react";
import { getApprovedTestimonials } from "@/lib/api/testimonials";

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.2,
    },
  },
};

const cardVariants: Variants = {
  hidden: { opacity: 0, scale: 0.8 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: {
      duration: 0.6,
      ease: "easeOut",
    },
  },
};

/**
 * Müşteri adını anonimleştirir (A**_ K_** formatında)
 */
const anonymizeName = (name: string): string => {
  const parts = name.split(" ");
  return parts
    .map(part => {
      if (part.length <= 1) return part;
      return (
        part.charAt(0) +
        "*".repeat(Math.max(0, part.length - 2)) +
        (part.length > 1 ? part.charAt(part.length - 1) : "")
      );
    })
    .join(" ");
};

export function TestimonialsSection() {
  // API den onaylanmış yorumları getir
  const {
    data: testimonials,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["testimonials"],
    queryFn: getApprovedTestimonials,
    staleTime: 10 * 60 * 1000, // 10 dakika
  });

  // Loading state
  if (isLoading) {
    return (
      <section className="bg-gradient-to-br from-rose-50 to-purple-50 py-20">
        <div className="container mx-auto px-4">
          <div className="mb-16 text-center">
            <h2 className="mb-4 text-4xl font-bold text-gray-900 md:text-5xl">
              Müşterilerimiz Ne Diyor?
            </h2>
            <p className="mx-auto max-w-2xl text-xl text-gray-600">
              Yıldız Bayan Kuaförü nde mutlu müşterilerimizin deneyimlerini
              keşfedin
            </p>
          </div>
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-rose-500" />
            <span className="ml-2 text-gray-600">Yorumlar yükleniyor...</span>
          </div>
        </div>
      </section>
    );
  }

  // Error state veya veri yoksa
  if (error || !testimonials || testimonials.length === 0) {
    return (
      <section className="bg-gradient-to-br from-rose-50 to-purple-50 py-20">
        <div className="container mx-auto px-4">
          <div className="mb-16 text-center">
            <h2 className="mb-4 text-4xl font-bold text-gray-900 md:text-5xl">
              Müşterilerimiz Ne Diyor?
            </h2>
            <p className="mx-auto max-w-2xl text-xl text-gray-600">
              Yıldız Bayan Kuaförü nde mutlu müşterilerimizin deneyimlerini
              keşfedin
            </p>
          </div>
          <div className="py-20 text-center">
            <p className="text-gray-500">
              Henüz onaylanmış müşteri yorumu bulunmuyor.
            </p>
          </div>
        </div>
      </section>
    );
  }

  // İstatistikleri hesapla
  const averageRating =
    testimonials.length > 0
      ? (
          testimonials.reduce((sum, t) => sum + t.rating, 0) /
          testimonials.length
        ).toFixed(1)
      : "0";

  const totalCustomers = testimonials.length;
  const satisfactionRate =
    testimonials.length > 0
      ? Math.round(
          (testimonials.filter(t => t.rating >= 4).length /
            testimonials.length) *
            100
        )
      : 0;

  return (
    <section className="bg-gradient-to-br from-rose-50 to-purple-50 py-20">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          viewport={{ once: true }}
          className="mb-16 text-center"
        >
          <h2 className="mb-4 text-4xl font-bold text-gray-900 md:text-5xl">
            Müşterilerimiz Ne Diyor?
          </h2>
          <p className="mx-auto max-w-2xl text-xl text-gray-600">
            Yıldız Bayan Kuaförü nde mutlu müşterilerimizin deneyimlerini
            keşfedin
          </p>
        </motion.div>

        {/* Testimonials Grid */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4"
        >
          {testimonials.slice(0, 8).map(testimonial => (
            <motion.div key={testimonial.id} variants={cardVariants}>
              <Card className="group h-full border-0 bg-white/80 shadow-lg backdrop-blur-sm transition-all duration-300 hover:shadow-xl">
                <CardContent className="p-6">
                  {/* Quote Icon */}
                  <div className="mb-4">
                    <Quote className="h-8 w-8 text-rose-400 opacity-50" />
                  </div>

                  {/* Rating */}
                  <div className="mb-4 flex items-center">
                    {[...Array(5)].map((_, index) => (
                      <Star
                        key={index}
                        className={`h-4 w-4 ${
                          index < testimonial.rating
                            ? "fill-current text-yellow-400"
                            : "text-gray-300"
                        }`}
                      />
                    ))}
                  </div>

                  {/* Comment */}
                  <p className="mb-6 text-sm leading-relaxed text-gray-700">
                    &ldquo;{testimonial.comment}&rdquo;
                  </p>

                  {/* Customer Info */}
                  <div className="border-t pt-4">
                    <div className="flex items-center space-x-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-r from-rose-400 to-purple-400">
                        <span className="text-sm font-semibold text-white">
                          {anonymizeName(testimonial.customerName).charAt(0)}
                        </span>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-900">
                          {anonymizeName(testimonial.customerName)}
                        </p>
                        <p className="text-xs text-gray-500">
                          {testimonial.serviceName}
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </motion.div>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          viewport={{ once: true }}
          className="mt-16 grid grid-cols-2 gap-8 text-center md:grid-cols-4"
        >
          <div>
            <div className="mb-2 text-3xl font-bold text-rose-600 md:text-4xl">
              {satisfactionRate}%
            </div>
            <div className="text-gray-600">Müşteri Memnuniyeti</div>
          </div>
          <div>
            <div className="mb-2 text-3xl font-bold text-purple-600 md:text-4xl">
              {totalCustomers}+
            </div>
            <div className="text-gray-600">Mutlu Müşteri</div>
          </div>
          <div>
            <div className="mb-2 text-3xl font-bold text-rose-600 md:text-4xl">
              {averageRating}★
            </div>
            <div className="text-gray-600">Ortalama Puan</div>
          </div>
          <div>
            <div className="mb-2 text-3xl font-bold text-purple-600 md:text-4xl">
              {testimonials.filter(t => t.rating === 5).length}
            </div>
            <div className="text-gray-600">5 Yıldız Yorum</div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
