/**
 * Services Section - Hizmetler bölümü
 * Veritabanından gelen hizmetleri showcase eden animasyonlu kartlar
 */
"use client";

import React from "react";
import Link from "next/link";
import { motion, type Variants } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Scissors,
  Sparkles,
  Heart,
  Crown,
  ArrowRight,
  Loader2,
  Star,
} from "lucide-react";
import {
  getActiveServiceCategories,
  ServiceCategory,
} from "@/lib/api/services";

// Icon mapping for categories
const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  scissors: Scissors,
  sparkles: Sparkles,
  heart: Heart,
  crown: Crown,
  star: Star,
};

// Color mapping for categories
const colorMap: Record<string, string> = {
  hair: "from-rose-500 to-pink-500",
  skin: "from-purple-500 to-indigo-500",
  spa: "from-emerald-500 to-teal-500",
  makeup: "from-amber-500 to-orange-500",
  default: "from-rose-500 to-purple-500",
};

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
  hidden: { opacity: 0, y: 50 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.6,
      ease: "easeOut",
    },
  },
};

export function ServicesSection() {
  // API'den hizmet kategorilerini getir
  const {
    data: serviceCategories,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["serviceCategories"],
    queryFn: getActiveServiceCategories,
    staleTime: 5 * 60 * 1000, // 5 dakika
  });

  // Loading state
  if (isLoading) {
    return (
      <section className="bg-gradient-to-br from-gray-50 to-white py-20">
        <div className="container mx-auto px-4">
          <div className="mb-16 text-center">
            <h2 className="mb-4 text-4xl font-bold text-gray-900 md:text-5xl">
              Hizmetlerimiz
            </h2>
            <p className="mx-auto max-w-2xl text-xl text-gray-600">
              Size özel güzellik deneyimi için geniş hizmet yelpazemizi keşfedin
            </p>
          </div>
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-rose-500" />
            <span className="ml-2 text-gray-600">Hizmetler yükleniyor...</span>
          </div>
        </div>
      </section>
    );
  }

  // Error state
  if (error || !serviceCategories) {
    return (
      <section className="bg-gradient-to-br from-gray-50 to-white py-20">
        <div className="container mx-auto px-4">
          <div className="mb-16 text-center">
            <h2 className="mb-4 text-4xl font-bold text-gray-900 md:text-5xl">
              Hizmetlerimiz
            </h2>
            <p className="mx-auto max-w-2xl text-xl text-gray-600">
              Size özel güzellik deneyimi için geniş hizmet yelpazemizi keşfedin
            </p>
          </div>
          <div className="py-20 text-center">
            <p className="text-gray-500">
              Hizmetler şu anda yüklenemiyor. Lütfen daha sonra tekrar deneyin.
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="bg-gradient-to-br from-gray-50 to-white py-20">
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
            Hizmetlerimiz
          </h2>
          <p className="mx-auto max-w-2xl text-xl text-gray-600">
            Yıldız Bayan Kuaförü olarak size özel güzellik deneyimi sunuyoruz
          </p>
        </motion.div>

        {/* Services Grid */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4"
        >
          {serviceCategories.map(category => {
            const IconComponent = iconMap[category.icon] || Star;
            const colorClass = colorMap[category.color] || colorMap.default;
            const minPrice =
              category.services.length > 0
                ? Math.min(...category.services.map(s => s.price))
                : 0;

            return (
              <motion.div key={category.id} variants={cardVariants}>
                <Card className="group h-full cursor-pointer border-0 shadow-lg transition-all duration-300 hover:shadow-xl">
                  <CardHeader className="pb-4 text-center">
                    <div
                      className={`mx-auto mb-4 h-16 w-16 rounded-full bg-gradient-to-r ${colorClass} flex items-center justify-center transition-transform duration-300 group-hover:scale-110`}
                    >
                      <IconComponent className="h-8 w-8 text-white" />
                    </div>
                    <CardTitle className="text-xl font-bold text-gray-900 transition-colors group-hover:text-rose-600">
                      {category.name}
                    </CardTitle>
                    <CardDescription className="leading-relaxed text-gray-600">
                      {category.description}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="px-6">
                    <ul className="mb-4 space-y-2">
                      {category.services.slice(0, 4).map((service, index) => (
                        <li
                          key={index}
                          className="flex items-center text-sm text-gray-600"
                        >
                          <div className="mr-3 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-rose-400" />
                          {service.name}
                        </li>
                      ))}
                      {category.services.length > 4 && (
                        <li className="text-sm text-gray-500 italic">
                          +{category.services.length - 4} hizmet daha...
                        </li>
                      )}
                    </ul>
                    {minPrice > 0 && (
                      <p className="text-sm font-semibold text-rose-600">
                        ₺{minPrice}&apos;den başlayan fiyatlarla
                      </p>
                    )}
                  </CardContent>

                  <CardFooter className="pt-0">
                    <Button
                      asChild
                      variant="outline"
                      className="w-full transition-all duration-300 group-hover:border-rose-500 group-hover:bg-rose-500 group-hover:text-white"
                    >
                      <Link
                        href={`/services/category/${category.id}`}
                        className="flex items-center justify-center gap-2"
                      >
                        Detayları Gör
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                      </Link>
                    </Button>
                  </CardFooter>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          viewport={{ once: true }}
          className="mt-16 text-center"
        >
          <Button
            asChild
            size="lg"
            className="rounded-full bg-gradient-to-r from-rose-500 to-purple-500 px-8 py-3 font-semibold text-white shadow-lg transition-all duration-300 hover:from-rose-600 hover:to-purple-600 hover:shadow-xl"
          >
            <Link href="/services" className="flex items-center gap-2">
              Tüm Hizmetleri Görüntüle
              <ArrowRight className="h-5 w-5" />
            </Link>
          </Button>
        </motion.div>
      </div>
    </section>
  );
}
