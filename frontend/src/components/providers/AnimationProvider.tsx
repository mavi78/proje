/**
 * Animation Provider
 * Framer Motion için global konfigürasyon ve provider
 * Salon temasına özel animasyon ayarları
 */

"use client";

import { LazyMotion, domAnimation, MotionConfig } from "framer-motion";
import { ReactNode } from "react";
import { salonEasing } from "@/lib/animations";

interface AnimationProviderProps {
  children: ReactNode;
}

/**
 * Animation Provider Component
 * Tüm Framer Motion animasyonları için global konfigürasyon sağlar
 *
 * @param children - Child component'ler
 * @returns JSX.Element - Animation provider wrapper
 */
export function AnimationProvider({ children }: AnimationProviderProps) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig
        transition={{
          duration: 0.6,
          ease: salonEasing.elegant,
        }}
        reducedMotion="user"
      >
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}

/**
 * Animation Provider ile sarılmış component için HOC
 * Tek component'ler için animasyon desteği
 */
export function withAnimation<P extends object>(
  Component: React.ComponentType<P>
) {
  const AnimatedComponent = (props: P) => (
    <AnimationProvider>
      <Component {...props} />
    </AnimationProvider>
  );

  AnimatedComponent.displayName = `withAnimation(${Component.displayName || Component.name})`;

  return AnimatedComponent;
}
