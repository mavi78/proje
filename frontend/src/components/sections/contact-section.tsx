/**
 * Contact Section - İletişim bölümü
 * İletişim bilgileri ve harita
 */
"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MapPin, Phone, Mail, Clock, Calendar, ArrowRight } from "lucide-react";

const contactInfo = [
  {
    icon: MapPin,
    title: "Adres",
    content: "Atatürk Cad. No: 123, Kadıköy/İstanbul",
    color: "from-rose-500 to-pink-500",
  },
  {
    icon: Phone,
    title: "Telefon",
    content: "+90 (212) 555-0123",
    color: "from-purple-500 to-indigo-500",
  },
  {
    icon: Mail,
    title: "E-posta",
    content: "info@beautysalon.com",
    color: "from-emerald-500 to-teal-500",
  },
  {
    icon: Clock,
    title: "Çalışma Saatleri",
    content: "Pazartesi - Cumartesi: 09:00 - 19:00",
    color: "from-amber-500 to-orange-500",
  },
];

export function ContactSection() {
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
            Bizimle İletişime Geçin
          </h2>
          <p className="mx-auto max-w-2xl text-xl text-gray-600">
            Yıldız Bayan Kuaförü ile iletişime geçin, sorularınızı sorun veya
            randevu alın
          </p>
        </motion.div>

        <div className="grid grid-cols-1 gap-16 lg:grid-cols-2">
          {/* Contact Info */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
          >
            <h3 className="mb-8 text-2xl font-bold text-gray-900">
              İletişim Bilgileri
            </h3>

            <div className="mb-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
              {contactInfo.map((info, index) => {
                const IconComponent = info.icon;
                return (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: index * 0.1 }}
                    viewport={{ once: true }}
                  >
                    <Card className="h-full border-0 shadow-md transition-all duration-300 hover:shadow-lg">
                      <CardContent className="p-6 text-center">
                        <div
                          className={`h-12 w-12 bg-gradient-to-r ${info.color} mx-auto mb-4 flex items-center justify-center rounded-full`}
                        >
                          <IconComponent className="h-6 w-6 text-white" />
                        </div>
                        <h4 className="mb-2 font-semibold text-gray-900">
                          {info.title}
                        </h4>
                        <p className="text-sm text-gray-600">{info.content}</p>
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col gap-4 sm:flex-row">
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
                  Randevu Al
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>

              <Button
                asChild
                variant="outline"
                size="lg"
                className="rounded-full border-2 border-gray-300 px-8 py-3 font-semibold text-gray-700 transition-all duration-300 hover:bg-gray-50"
              >
                <Link href="/contact" className="flex items-center gap-2">
                  İletişim Sayfası
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </motion.div>

          {/* Map Placeholder */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
          >
            <Card className="h-full overflow-hidden border-0 shadow-lg">
              <CardContent className="h-full min-h-[400px] p-0">
                <div className="relative flex h-full w-full items-center justify-center bg-gradient-to-br from-gray-100 to-gray-200">
                  {/* Map Placeholder */}
                  <div className="text-center">
                    <MapPin className="mx-auto mb-4 h-16 w-16 text-gray-400" />
                    <h4 className="mb-2 text-xl font-semibold text-gray-700">
                      Konum Haritası
                    </h4>
                    <p className="text-gray-500">
                      Atatürk Cad. No: 123
                      <br />
                      Kadıköy/İstanbul
                    </p>
                  </div>

                  {/* Overlay for future map integration */}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Additional Info */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          viewport={{ once: true }}
          className="mt-16 rounded-2xl bg-gradient-to-r from-rose-50 to-purple-50 p-8 text-center"
        >
          <h3 className="mb-4 text-2xl font-bold text-gray-900">
            Randevu Almak İçin
          </h3>
          <p className="mx-auto mb-6 max-w-2xl text-gray-600">
            Online randevu sistemi ile 7/24 randevu alabilir, mevcut
            randevularınızı takip edebilirsiniz. Acil durumlar için telefon ile
            de iletişime geçebilirsiniz.
          </p>
          <div className="flex flex-col justify-center gap-4 sm:flex-row">
            <Button
              asChild
              size="lg"
              className="rounded-full bg-gradient-to-r from-rose-500 to-purple-500 px-8 py-3 font-semibold text-white shadow-lg transition-all duration-300 hover:from-rose-600 hover:to-purple-600 hover:shadow-xl"
            >
              <Link href="/appointments/book">Online Randevu Al</Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="rounded-full border-2 border-rose-300 px-8 py-3 font-semibold text-rose-600 transition-all duration-300 hover:bg-rose-50"
            >
              <Link href="tel:+902125550123">Telefon ile Ara</Link>
            </Button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
