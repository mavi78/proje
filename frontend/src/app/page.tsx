/**
 * Home page - Ana sayfa
 * Modern, şık ve kullanıcı dostu beauty salon ana sayfası
 * Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 9.1, 9.4
 */
"use client";

import React from "react";

// Layout Components
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";

// Section Components
import { HeroSection } from "@/components/sections/hero-section";
import { ServicesSection } from "@/components/sections/services-section";
import { TestimonialsSection } from "@/components/sections/testimonials-section";
import { AboutSection } from "@/components/sections/about-section";
import { ContactSection } from "@/components/sections/contact-section";

export default function Home() {
  // Ana sayfa tüm kullanıcılar için erişilebilir

  return (
    <div className="min-h-screen">
      {/* Header */}
      <Header />

      {/* Main Content */}
      <main>
        {/* Hero Section */}
        <HeroSection />

        {/* Services Section */}
        <ServicesSection />

        {/* About Section */}
        <AboutSection />

        {/* Testimonials Section */}
        <TestimonialsSection />

        {/* Contact Section */}
        <ContactSection />
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
