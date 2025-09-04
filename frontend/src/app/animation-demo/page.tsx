/**
 * Animation Demo Page
 * Framer Motion animation sisteminin test edilmesi için demo sayfası
 * Salon temasına uygun animasyon örnekleri - Task 4 tamamlandı
 */

"use client";

import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { usePageAnimation, useEntranceAnimation } from "@/hooks/useAnimations";
import { salonEasing } from "@/lib/animations";
import {
  AnimatedButton,
  FloatingActionButton,
} from "@/components/ui/animated-button";
import {
  AnimatedCard,
  ServiceCard,
  GalleryCard,
  TestimonialCard,
  LuxuryCard,
} from "@/components/ui/animated-card";
import {
  StaggerContainer,
  StaggerItem,
  ServiceGrid,
  GalleryGrid,
  StatsGrid,
} from "@/components/ui/stagger-container";
import { salonAnimations } from "@/lib/salon-animations";
import {
  useAnimationState,
  usePerformanceAwareAnimation,
} from "@/hooks/useReducedMotion";

export default function AnimationDemoPage() {
  const pageAnimation = usePageAnimation();
  const entranceAnimation = useEntranceAnimation();
  const { isAnimationEnabled, toggleAnimations } = useAnimationState();
  const { isLowPerformance } = usePerformanceAwareAnimation();

  const demoServices = [
    {
      id: 1,
      name: "Saç Kesimi",
      price: "₺150",
      duration: "45 dk",
      image: "/images/service-1.jpg",
    },
    {
      id: 2,
      name: "Saç Boyama",
      price: "₺300",
      duration: "120 dk",
      image: "/images/service-2.jpg",
    },
    {
      id: 3,
      name: "Makyaj",
      price: "₺200",
      duration: "60 dk",
      image: "/images/service-3.jpg",
    },
    {
      id: 4,
      name: "Manikür",
      price: "₺100",
      duration: "30 dk",
      image: "/images/service-4.jpg",
    },
    {
      id: 5,
      name: "Pedikür",
      price: "₺120",
      duration: "40 dk",
      image: "/images/service-5.jpg",
    },
    {
      id: 6,
      name: "Cilt Bakımı",
      price: "₺250",
      duration: "90 dk",
      image: "/images/service-6.jpg",
    },
  ];

  const testimonials = [
    {
      id: 1,
      name: "Ayşe Yılmaz",
      text: "Harika bir deneyim! Çok memnun kaldım.",
      rating: 5,
    },
    {
      id: 2,
      name: "Mehmet Kaya",
      text: "Profesyonel hizmet ve güler yüzlü personel.",
      rating: 5,
    },
    {
      id: 3,
      name: "Fatma Demir",
      text: "Salon çok temiz ve modern. Kesinlikle tavsiye ederim.",
      rating: 5,
    },
  ];

  const stats = [
    { label: "Mutlu Müşteri", value: "2500+", icon: "😊" },
    { label: "Yıllık Deneyim", value: "15+", icon: "⭐" },
    { label: "Uzman Personel", value: "12", icon: "👩‍💼" },
    { label: "Hizmet Çeşidi", value: "25+", icon: "✨" },
  ];

  return (
    <motion.div
      className="min-h-screen bg-gradient-to-br from-rose-50 via-white to-purple-50 p-8"
      {...pageAnimation}
    >
      <div className="mx-auto max-w-6xl space-y-12">
        {/* Header */}
        <motion.div className="text-center" {...entranceAnimation}>
          <motion.h1
            className="mb-4 text-4xl font-bold text-gray-900"
            variants={salonAnimations.hero.title}
            initial="initial"
            animate="animate"
          >
            Framer Motion Animation Demo
          </motion.h1>
          <motion.p
            className="mb-6 text-lg text-gray-600"
            variants={salonAnimations.hero.subtitle}
            initial="initial"
            animate="animate"
          >
            Beauty Salon temasına özel animasyon sistemi - Task 4 Tamamlandı ✨
          </motion.p>

          {/* Animation Controls */}
          <motion.div
            className="mb-8 flex justify-center gap-4"
            variants={salonAnimations.hero.cta}
            initial="initial"
            animate="animate"
          >
            <AnimatedButton
              variant="luxury"
              onClick={toggleAnimations}
              className="px-6 py-3"
            >
              {isAnimationEnabled ? "Animasyonları Kapat" : "Animasyonları Aç"}
            </AnimatedButton>

            {isLowPerformance && (
              <Badge variant="outline" className="px-3 py-1">
                Düşük Performans Modu Aktif
              </Badge>
            )}
          </motion.div>
        </motion.div>

        {/* New Animated Components Demo */}
        <section className="space-y-8">
          <motion.h2
            className="text-center text-3xl font-bold text-gray-800"
            variants={salonAnimations.hero.title}
            initial="initial"
            animate="animate"
          >
            🎭 Yeni Animasyon Bileşenleri
          </motion.h2>

          {/* Animated Buttons Demo */}
          <div className="space-y-6">
            <h3 className="text-xl font-semibold text-gray-700">
              Animated Buttons
            </h3>
            <div className="flex flex-wrap gap-4">
              <AnimatedButton variant="primary">Primary Button</AnimatedButton>
              <AnimatedButton variant="secondary">
                Secondary Button
              </AnimatedButton>
              <AnimatedButton variant="outline">Outline Button</AnimatedButton>
              <AnimatedButton variant="luxury" size="lg">
                Luxury Button
              </AnimatedButton>
              <AnimatedButton variant="primary" loading>
                Loading Button
              </AnimatedButton>
            </div>
          </div>

          {/* Service Grid with New Components */}
          <div className="space-y-6">
            <h3 className="text-xl font-semibold text-gray-700">
              Service Grid (Stagger Animation)
            </h3>
            <ServiceGrid>
              {demoServices.map(service => (
                <StaggerItem key={service.id} variant="scale">
                  <ServiceCard>
                    <div className="space-y-4">
                      <div className="flex aspect-video items-center justify-center rounded-lg bg-gradient-to-br from-rose-200 to-purple-200 text-4xl">
                        ✨
                      </div>
                      <div>
                        <h4 className="text-lg font-semibold">
                          {service.name}
                        </h4>
                        <p className="text-gray-600">{service.duration}</p>
                      </div>
                      <div className="flex items-center justify-between">
                        <Badge
                          variant="secondary"
                          className="text-base font-bold"
                        >
                          {service.price}
                        </Badge>
                        <AnimatedButton size="sm">Seç</AnimatedButton>
                      </div>
                    </div>
                  </ServiceCard>
                </StaggerItem>
              ))}
            </ServiceGrid>
          </div>
        </section>

        {/* Gallery Grid Demo */}
        <section className="space-y-6">
          <h3 className="text-xl font-semibold text-gray-700">
            Gallery Grid (Masonry Layout)
          </h3>
          <GalleryGrid>
            {demoServices.slice(0, 8).map((service, index) => (
              <StaggerItem key={service.id} variant="fade">
                <GalleryCard
                  imageUrl={`https://picsum.photos/300/400?random=${index + 1}`}
                  alt={service.name}
                  className={index % 3 === 0 ? "row-span-2" : ""}
                >
                  <h4 className="font-semibold">{service.name}</h4>
                  <p className="text-sm opacity-90">{service.price}</p>
                </GalleryCard>
              </StaggerItem>
            ))}
          </GalleryGrid>
        </section>

        {/* Testimonials Demo */}
        <section className="space-y-6">
          <h3 className="text-xl font-semibold text-gray-700">
            Testimonial Cards
          </h3>
          <StaggerContainer staggerDelay={0.2}>
            <div className="grid gap-6 md:grid-cols-3">
              {testimonials.map(testimonial => (
                <StaggerItem key={testimonial.id} variant="rotate">
                  <TestimonialCard>
                    <div className="space-y-4">
                      <p className="text-gray-700 italic">
                        &ldquo;{testimonial.text}&rdquo;
                      </p>
                      <div className="flex items-center justify-between">
                        <span className="font-semibold">
                          {testimonial.name}
                        </span>
                        <div className="flex">
                          {Array.from({ length: testimonial.rating }).map(
                            (_, i) => (
                              <span key={i} className="text-yellow-400">
                                ⭐
                              </span>
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  </TestimonialCard>
                </StaggerItem>
              ))}
            </div>
          </StaggerContainer>
        </section>

        {/* Stats Grid Demo */}
        <section className="space-y-6">
          <h3 className="text-xl font-semibold text-gray-700">Stats Grid</h3>
          <StatsGrid>
            {stats.map((stat, index) => (
              <StaggerItem key={index} variant="scale">
                <LuxuryCard className="text-center">
                  <motion.div
                    className="mb-2 text-4xl"
                    variants={salonAnimations.micro.heartbeat}
                    animate="animate"
                  >
                    {stat.icon}
                  </motion.div>
                  <div className="mb-1 text-2xl font-bold text-rose-600">
                    {stat.value}
                  </div>
                  <div className="text-sm text-gray-600">{stat.label}</div>
                </LuxuryCard>
              </StaggerItem>
            ))}
          </StatsGrid>
        </section>

        {/* Micro Interactions Demo */}
        <section className="space-y-6">
          <h3 className="text-xl font-semibold text-gray-700">
            Micro Interactions
          </h3>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <AnimatedCard variant="luxury" className="p-6 text-center">
              <motion.div
                className="mb-4 text-4xl"
                variants={salonAnimations.micro.heartbeat}
                animate="animate"
              >
                💖
              </motion.div>
              <h4 className="font-semibold">Heartbeat</h4>
              <p className="text-sm text-gray-600">Sürekli kalp atışı efekti</p>
            </AnimatedCard>

            <AnimatedCard variant="luxury" className="p-6 text-center">
              <motion.div
                className="mb-4 text-4xl"
                variants={salonAnimations.micro.bounce}
                animate="animate"
              >
                ⭐
              </motion.div>
              <h4 className="font-semibold">Bounce</h4>
              <p className="text-sm text-gray-600">Yumuşak zıplama efekti</p>
            </AnimatedCard>

            <AnimatedCard variant="luxury" className="p-6 text-center">
              <motion.div
                className="mb-4 text-4xl"
                whileHover={{
                  x: [0, -10, 10, -10, 10, 0],
                  transition: { duration: 0.4, ease: "easeInOut" },
                }}
              >
                🔔
              </motion.div>
              <h4 className="font-semibold">Shake</h4>
              <p className="text-sm text-gray-600">Hover ile sallama efekti</p>
            </AnimatedCard>

            <AnimatedCard variant="luxury" className="p-6 text-center">
              <motion.div
                className="mb-4 text-4xl"
                variants={salonAnimations.loading.spinner}
                animate="animate"
              >
                ⚡
              </motion.div>
              <h4 className="font-semibold">Spinner</h4>
              <p className="text-sm text-gray-600">Sürekli dönme efekti</p>
            </AnimatedCard>
          </div>
        </section>

        {/* Easing Curves Demo */}
        <section className="space-y-6">
          <h3 className="text-xl font-semibold text-gray-700">
            Salon Easing Curves
          </h3>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {Object.entries(salonEasing).map(([name, curve]) => (
              <AnimatedCard
                key={name}
                variant="default"
                className="p-4"
                hover={true}
              >
                <h4 className="mb-2 font-semibold capitalize">{name}</h4>
                <p className="mb-3 text-sm text-gray-600">{curve.join(", ")}</p>
                <motion.div
                  className="h-2 rounded-full bg-gradient-to-r from-rose-300 to-purple-300"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{
                    duration: 2,
                    ease: curve as [number, number, number, number],
                    repeat: Infinity,
                    repeatType: "reverse",
                  }}
                  style={{ originX: 0 }}
                />
              </AnimatedCard>
            ))}
          </div>
        </section>

        {/* Performance & Accessibility Info */}
        <motion.section
          className="rounded-lg border border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50 p-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1 }}
        >
          <div className="mb-6 text-center">
            <h2 className="mb-2 text-2xl font-bold text-blue-900">
              ♿ Accessibility & Performance
            </h2>
            <p className="text-blue-700">
              Task 4 kapsamında eklenen özellikler
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-4">
              <h3 className="font-semibold text-blue-800">
                ✨ Yeni Özellikler
              </h3>
              <ul className="space-y-2 text-blue-700">
                <li>• Salon-specific animation variants</li>
                <li>• Luxury hover effects with 3D transforms</li>
                <li>• Stagger animations for grids and lists</li>
                <li>• Micro-interactions (heartbeat, bounce, shake)</li>
                <li>• Page transitions with Next.js 15 App Router</li>
                <li>• Performance-aware animations</li>
              </ul>
            </div>

            <div className="space-y-4">
              <h3 className="font-semibold text-blue-800">🛡️ Accessibility</h3>
              <ul className="space-y-2 text-blue-700">
                <li>
                  • <code>prefers-reduced-motion</code> desteği
                </li>
                <li>• Düşük performanslı cihazlar için optimizasyon</li>
                <li>• Hardware acceleration</li>
                <li>• Intersection Observer ile lazy loading</li>
                <li>• Kullanıcı kontrollü animasyon toggle</li>
              </ul>
            </div>
          </div>

          <div className="mt-6 rounded-lg border border-blue-200 bg-white p-4">
            <p className="text-sm text-blue-600">
              <strong>Performans Durumu:</strong>{" "}
              {isLowPerformance
                ? "Düşük performans tespit edildi - animasyonlar optimize edildi"
                : "Normal performans - tüm animasyonlar aktif"}
            </p>
          </div>
        </motion.section>

        {/* Floating Action Button Demo */}
        <FloatingActionButton
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        >
          ↑
        </FloatingActionButton>
      </div>
    </motion.div>
  );
}
