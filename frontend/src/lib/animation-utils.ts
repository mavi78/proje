/**
 * Animation Utilities
 * Framer Motion animasyonları için yardımcı fonksiyonlar
 * Salon temasına özel animasyon hesaplamaları
 */

import { Variants, Transition } from "framer-motion";

/**
 * Reduced motion kontrolü
 * Kullanıcının sistem ayarlarına göre animasyonları basitleştirir
 */
export const shouldReduceMotion = (): boolean => {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
};

/**
 * Animasyon varyantlarını reduced motion için optimize eder
 */
export const optimizeForReducedMotion = <T extends Variants>(
  variants: T
): T => {
  if (!shouldReduceMotion()) return variants;

  const optimizedVariants: Variants = {};

  Object.keys(variants).forEach(key => {
    const variant = variants[key];
    if (typeof variant === "object" && variant !== null) {
      optimizedVariants[key] = {
        ...variant,
        transition: {
          duration: 0.01,
          ease: "linear",
        },
      };
    }
  });

  return optimizedVariants as T;
};

/**
 * Stagger animasyonu için delay hesaplama
 */
export const calculateStaggerDelay = (
  index: number,
  baseDelay: number = 0.1,
  maxDelay: number = 1
): number => {
  const delay = index * baseDelay;
  return Math.min(delay, maxDelay);
};

/**
 * Viewport boyutuna göre animasyon süresi hesaplama
 */
export const getResponsiveDuration = (baseDuration: number = 0.6): number => {
  if (typeof window === "undefined") return baseDuration;

  const width = window.innerWidth;

  // Mobil cihazlarda daha hızlı animasyonlar
  if (width < 768) return baseDuration * 0.8;
  // Tablet'lerde normal süre
  if (width < 1024) return baseDuration;
  // Desktop'ta biraz daha yavaş
  return baseDuration * 1.1;
};

/**
 * Scroll pozisyonuna göre animasyon tetikleme
 */
export const createScrollTrigger = (
  threshold: number = 0.3,
  rootMargin: string = "-100px"
) => ({
  viewport: {
    once: true,
    amount: threshold,
    margin: rootMargin,
  },
});

/**
 * Salon temasına özel easing curve'leri
 */
export const salonEasing = {
  // Zarif ve lüks hissiyat
  elegant: [0.25, 0.46, 0.45, 0.94] as const,
  // Lüks ve premium hissiyat
  luxury: [0.23, 1, 0.32, 1] as const,
  // Yumuşak ve nazik
  gentle: [0.4, 0, 0.2, 1] as const,
  // Eğlenceli ve canlı
  bounce: [0.68, -0.55, 0.265, 1.55] as const,
  // Hızlı ve keskin
  sharp: [0.4, 0, 0.6, 1] as const,
} as const;

/**
 * Animasyon preset'leri oluşturucu
 */
export const createAnimationPreset = (
  type: "entrance" | "exit" | "hover" | "tap" | "focus",
  options: {
    duration?: number;
    delay?: number;
    ease?: keyof typeof salonEasing | [number, number, number, number];
    scale?: number;
    y?: number;
    x?: number;
    opacity?: number;
  } = {}
): Variants => {
  const {
    duration = 0.6,
    delay = 0,
    ease = "elegant",
    scale = 1,
    opacity = 1,
  } = options;

  const easeValue = typeof ease === "string" ? salonEasing[ease] : ease;

  const baseTransition: Transition = {
    duration,
    delay,
    ease: easeValue,
  };

  switch (type) {
    case "entrance":
      return {
        initial: { opacity: 0, y: 30, scale: 0.95 },
        animate: {
          opacity,
          y: 0,
          scale,
          transition: baseTransition,
        },
      };

    case "exit":
      return {
        exit: {
          opacity: 0,
          y: -20,
          scale: 0.98,
          transition: { ...baseTransition, duration: duration * 0.8 },
        },
      };

    case "hover":
      return {
        hover: {
          scale: scale * 1.05,
          y: -5,
          transition: { ...baseTransition, duration: 0.3 },
        },
      };

    case "tap":
      return {
        tap: {
          scale: scale * 0.95,
          transition: { ...baseTransition, duration: 0.1 },
        },
      };

    case "focus":
      return {
        focus: {
          scale: scale * 1.02,
          transition: { ...baseTransition, duration: 0.2 },
        },
      };

    default:
      return {};
  }
};

/**
 * Kompleks animasyon sekansı oluşturucu
 */
export const createAnimationSequence = (
  steps: Array<{
    duration: number;
    delay?: number;
    properties: Record<string, unknown>;
    ease?: keyof typeof salonEasing;
  }>
): Variants => {
  const keyframes: Record<string, unknown[]> = {};
  const times: number[] = [];
  let totalDuration = 0;

  steps.forEach(step => {
    const stepDelay = step.delay || 0;
    const stepStart = totalDuration + stepDelay;
    const stepEnd = stepStart + step.duration;

    times.push(stepStart / (stepEnd + 0.1)); // Normalize to 0-1

    Object.entries(step.properties).forEach(([key, value]) => {
      if (!keyframes[key]) keyframes[key] = [];
      keyframes[key].push(value);
    });

    totalDuration = stepEnd;
  });

  return {
    animate: {
      ...keyframes,
      transition: {
        duration: totalDuration,
        times,
        ease: salonEasing.elegant,
      },
    },
  };
};

/**
 * Intersection Observer tabanlı animasyon tetikleyici
 */
export const createInViewAnimation = (
  variants: Variants,
  options: {
    threshold?: number;
    rootMargin?: string;
    triggerOnce?: boolean;
  } = {}
) => {
  const {
    threshold = 0.3,
    rootMargin = "-100px",
    triggerOnce = true,
  } = options;

  return {
    variants,
    initial: "initial",
    whileInView: "animate",
    viewport: {
      once: triggerOnce,
      amount: threshold,
      margin: rootMargin,
    },
  };
};

/**
 * Performance optimizasyonu için animasyon öncelik belirleme
 */
export const getAnimationPriority = (
  elementType: string
): "high" | "medium" | "low" => {
  const highPriority = ["button", "input", "card", "modal"];
  const mediumPriority = ["list", "grid", "section"];

  if (highPriority.includes(elementType)) return "high";
  if (mediumPriority.includes(elementType)) return "medium";
  return "low";
};

/**
 * Animasyon performansı için will-change CSS property'si yönetimi
 */
export const getWillChangeProperties = (animationType: string): string => {
  const propertyMap: Record<string, string> = {
    scale: "transform",
    rotate: "transform",
    translate: "transform",
    opacity: "opacity",
    color: "color",
    background: "background-color",
    border: "border-color",
    shadow: "box-shadow",
  };

  return propertyMap[animationType] || "auto";
};

/**
 * Animasyon debugging için log fonksiyonu
 */
export const logAnimationPerformance = (
  animationName: string,
  startTime: number,
  endTime: number
) => {
  if (process.env.NODE_ENV === "development") {
    const duration = endTime - startTime;
    console.log(`🎭 Animation "${animationName}" completed in ${duration}ms`);

    if (duration > 100) {
      console.warn(
        `⚠️ Animation "${animationName}" took longer than expected (${duration}ms)`
      );
    }
  }
};
