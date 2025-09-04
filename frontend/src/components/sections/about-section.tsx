/**
 * About Section - Hakkımızda bölümü
 * Salon hakkında bilgi ve ekip tanıtımı
 */
"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Award, Users, Clock, Heart, ArrowRight } from "lucide-react";

const features = [
  {
    icon: Award,
    title: "Uzman Ekip",
    description:
      "Alanında uzman ve sertifikalı profesyonellerden oluşan ekibimiz",
  },
  {
    icon: Users,
    title: "Kişisel Yaklaşım",
    description:
      "Her müşterimize özel, bireysel ihtiyaçlara yönelik hizmet anlayışı",
  },
  {
    icon: Clock,
    title: "Esnek Saatler",
    description: "Size uygun randevu saatleri ile esnek çalışma programı",
  },
  {
    icon: Heart,
    title: "Kaliteli Ürünler",
    description: "Sadece premium ve doğal ürünler kullanarak güvenli hizmet",
  },
];

export function AboutSection() {
  return (
    <section className="bg-white py-20">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 items-center gap-16 lg:grid-cols-2">
          {/* Left Content */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
          >
            <h2 className="mb-6 text-4xl font-bold text-gray-900 md:text-5xl">
              <span className="bg-gradient-to-r from-rose-500 to-purple-500 bg-clip-text text-transparent">
                Yıldız Bayan Kuaförü
              </span>
              <span className="mt-2 block text-3xl text-gray-900 md:text-4xl">
                Güzelliğinizin Yıldızı
              </span>
            </h2>

            <p className="mb-8 text-lg leading-relaxed text-gray-600">
              2019 yılından beri İstanbul&apos;da hizmet veren Yıldız Bayan
              Kuaförü olarak, her müşterimizin güzelliğinin yıldızı olmasını
              sağlıyoruz. Uzman ekibimiz, modern ekipmanlarımız ve kaliteli
              ürünlerimizle size özel güzellik deneyimi sunuyoruz. Müşteri
              memnuniyeti bizim için her şeyden önemlidir.
            </p>

            <div className="mb-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
              {features.map((feature, index) => {
                const IconComponent = feature.icon;
                return (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: index * 0.1 }}
                    viewport={{ once: true }}
                    className="flex items-start space-x-3"
                  >
                    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-gradient-to-r from-rose-500 to-purple-500">
                      <IconComponent className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <h3 className="mb-1 font-semibold text-gray-900">
                        {feature.title}
                      </h3>
                      <p className="text-sm text-gray-600">
                        {feature.description}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            <Button
              asChild
              size="lg"
              className="rounded-full bg-gradient-to-r from-rose-500 to-purple-500 px-8 py-3 font-semibold text-white shadow-lg transition-all duration-300 hover:from-rose-600 hover:to-purple-600 hover:shadow-xl"
            >
              <Link href="/about" className="flex items-center gap-2">
                Daha Fazla Bilgi
                <ArrowRight className="h-5 w-5" />
              </Link>
            </Button>
          </motion.div>

          {/* Right Content - Team Cards */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="grid grid-cols-1 gap-6 sm:grid-cols-2"
          >
            {/* Team Member 1 */}
            <Card className="border-0 shadow-lg transition-all duration-300 hover:shadow-xl">
              <CardContent className="p-6 text-center">
                <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-r from-rose-400 to-pink-400">
                  <span className="text-xl font-bold text-white">AY</span>
                </div>
                <h3 className="mb-1 font-semibold text-gray-900">
                  Ayşe Yılmaz
                </h3>
                <p className="mb-2 text-sm text-rose-600">Kuaför & Stilist</p>
                <p className="text-xs text-gray-600">
                  8 yıllık deneyim ile saç tasarımı konusunda uzman
                </p>
              </CardContent>
            </Card>

            {/* Team Member 2 */}
            <Card className="border-0 shadow-lg transition-all duration-300 hover:shadow-xl">
              <CardContent className="p-6 text-center">
                <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-r from-purple-400 to-indigo-400">
                  <span className="text-xl font-bold text-white">EK</span>
                </div>
                <h3 className="mb-1 font-semibold text-gray-900">Elif Kaya</h3>
                <p className="mb-2 text-sm text-purple-600">Estetisyen</p>
                <p className="text-xs text-gray-600">
                  Cilt bakımı ve güzellik uygulamaları uzmanı
                </p>
              </CardContent>
            </Card>

            {/* Team Member 3 */}
            <Card className="border-0 shadow-lg transition-all duration-300 hover:shadow-xl">
              <CardContent className="p-6 text-center">
                <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-r from-emerald-400 to-teal-400">
                  <span className="text-xl font-bold text-white">ZT</span>
                </div>
                <h3 className="mb-1 font-semibold text-gray-900">Zeynep Taş</h3>
                <p className="mb-2 text-sm text-emerald-600">Masöz</p>
                <p className="text-xs text-gray-600">
                  Spa ve masaj terapisi konusunda sertifikalı uzman
                </p>
              </CardContent>
            </Card>

            {/* Team Member 4 */}
            <Card className="border-0 shadow-lg transition-all duration-300 hover:shadow-xl">
              <CardContent className="p-6 text-center">
                <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-r from-amber-400 to-orange-400">
                  <span className="text-xl font-bold text-white">FS</span>
                </div>
                <h3 className="mb-1 font-semibold text-gray-900">Fatma Şen</h3>
                <p className="mb-2 text-sm text-amber-600">Makyöz</p>
                <p className="text-xs text-gray-600">
                  Profesyonel makyaj ve güzellik uzmanı
                </p>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
