/**
 * Reduced Motion Hook
 * Accessibility için reduced motion desteği
 * Kullanıcının sistem ayarlarına göre animasyonları optimize eder
 */

"use client";

import { useEffect, useState } from "react";
import { Variants } from "framer-motion";

/**
 * Reduced motion preference'ını kontrol eden hook
 * Sistem ayarlarından prefers-reduced-motion değerini okur
 */
export function useReducedMotion(): boolean {
  const [shouldReduceMotion, setShouldReduceMotion] = useState(false);

  useEffect(() => {
    // Server-side rendering sırasında false döndür
    if (typeof window === "undefined") return;

    // Media query ile reduced motion preference'ını kontrol et
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    // İlk değeri set et
    setShouldReduceMotion(mediaQuery.matches);

    // Değişiklikleri dinle
    const handleChange = (event: MediaQueryListEvent) => {
      setShouldReduceMotion(event.matches);
    };

    mediaQuery.addEventListener("change", handleChange);

    // Cleanup
    return () => {
      mediaQuery.removeEventListener("change", handleChange);
    };
  }, []);

  return shouldReduceMotion;
}

/**
 * Animasyon varyantlarını reduced motion için optimize eden hook
 */
export function useAccessibleAnimation<T extends Variants>(
  variants: T,
  options: {
    // Reduced motion durumunda animasyon tamamen kapatılsın mı?
    disableCompletely?: boolean;
    // Alternatif reduced motion varyantları
    reducedVariants?: Partial<T>;
    // Minimum animasyon süresi (ms)
    minDuration?: number;
  } = {}
): T {
  const shouldReduceMotion = useReducedMotion();
  const {
    disableCompletely = false,
    reducedVariants,
    minDuration = 10,
  } = options;

  if (!shouldReduceMotion) {
    return variants;
  }

  // Reduced motion aktifse ve tamamen kapatılması isteniyorsa
  if (disableCompletely) {
    const disabledVariants: Variants = {};
    Object.keys(variants).forEach(key => {
      const variant = variants[key];
      if (typeof variant === "object" && variant !== null) {
        disabledVariants[key] = {
          ...variant,
          transition: { duration: 0 },
        };
      }
    });
    return disabledVariants as T;
  }

  // Özel reduced variants varsa onları kullan
  if (reducedVariants) {
    return { ...variants, ...reducedVariants } as T;
  }

  // Varsayılan reduced motion optimizasyonu
  const optimizedVariants: Variants = {};
  Object.keys(variants).forEach(key => {
    const variant = variants[key];
    if (typeof variant === "object" && variant !== null) {
      optimizedVariants[key] = {
        ...variant,
        transition: {
          ...variant.transition,
          duration: Math.max(minDuration / 1000, 0.01), // Minimum süre
          ease: "linear", // Basit easing
        },
      };
    }
  });

  return optimizedVariants as T;
}

/**
 * Animasyon durumunu yöneten hook
 * Kullanıcı tercihlerine göre animasyonları kontrol eder
 */
export function useAnimationState() {
  const shouldReduceMotion = useReducedMotion();
  const [animationsEnabled, setAnimationsEnabled] = useState(true);

  // Kullanıcı manuel olarak animasyonları kapatabilir
  const toggleAnimations = () => {
    setAnimationsEnabled(prev => !prev);
  };

  // Animasyonların aktif olup olmadığını kontrol et
  const isAnimationEnabled = animationsEnabled && !shouldReduceMotion;

  return {
    isAnimationEnabled,
    shouldReduceMotion,
    animationsEnabled,
    toggleAnimations,
  };
}

/**
 * Performance-aware animation hook
 * Cihaz performansına göre animasyonları optimize eder
 */
export function usePerformanceAwareAnimation() {
  const [isLowPerformance, setIsLowPerformance] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Hardware concurrency kontrolü (CPU core sayısı)
    const cores = navigator.hardwareConcurrency || 4;

    // Memory kontrolü
    const memory =
      (navigator as unknown as { deviceMemory?: number }).deviceMemory || 4;

    // Connection speed kontrolü
    const connection = (
      navigator as unknown as {
        connection?: { effectiveType?: string; saveData?: boolean };
      }
    ).connection;
    const isSlowConnection =
      connection &&
      (connection.effectiveType === "slow-2g" ||
        connection.effectiveType === "2g" ||
        connection.saveData);

    // Düşük performans koşullarını kontrol et
    const lowPerformance = cores < 4 || memory < 4 || Boolean(isSlowConnection);
    setIsLowPerformance(lowPerformance);
  }, []);

  /**
   * Performansa göre animasyon konfigürasyonu döndürür
   */
  const getOptimizedConfig = (baseConfig: {
    duration?: number;
    stagger?: number;
    complexity?: "low" | "medium" | "high";
  }) => {
    const { duration = 0.6, stagger = 0.1, complexity = "medium" } = baseConfig;

    // Reduced motion aktifse minimal animasyon
    if (shouldReduceMotion) {
      return {
        duration: 0.01,
        stagger: 0,
        ease: "linear",
      };
    }

    // Düşük performanslı cihazlarda basitleştirilmiş animasyon
    if (isLowPerformance) {
      return {
        duration: duration * 0.7, // %30 daha hızlı
        stagger: stagger * 0.5, // Daha az stagger
        ease: "easeOut", // Basit easing
      };
    }

    // Yüksek kompleksiteli animasyonları düşük performansta basitleştir
    if (complexity === "high" && isLowPerformance) {
      return {
        duration: duration * 0.5,
        stagger: 0,
        ease: "linear",
      };
    }

    // Normal performans
    return {
      duration,
      stagger,
      ease: "easeInOut",
    };
  };

  return {
    isLowPerformance,
    shouldReduceMotion,
    getOptimizedConfig,
  };
}

/**
 * Intersection Observer tabanlı animasyon hook'u
 * Viewport'a girdiğinde animasyonu tetikler
 */
export function useInViewAnimation(
  options: {
    threshold?: number;
    rootMargin?: string;
    triggerOnce?: boolean;
  } = {}
) {
  const [isInView, setIsInView] = useState(false);
  const [ref, setRef] = useState<HTMLElement | null>(null);
  const shouldReduceMotion = useReducedMotion();

  const { threshold = 0.3, rootMargin = "-50px", triggerOnce = true } = options;

  useEffect(() => {
    if (!ref) return;

    // Reduced motion aktifse hemen tetikle
    if (shouldReduceMotion) {
      setIsInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true);
          if (triggerOnce) {
            observer.unobserve(ref);
          }
        } else if (!triggerOnce) {
          setIsInView(false);
        }
      },
      {
        threshold,
        rootMargin,
      }
    );

    observer.observe(ref);

    return () => {
      observer.disconnect();
    };
  }, [ref, threshold, rootMargin, triggerOnce, shouldReduceMotion]);

  return {
    ref: setRef,
    isInView,
  };
}

/**
 * Scroll-based animation hook
 * Scroll pozisyonuna göre animasyon değerleri döndürür
 */
export function useScrollAnimation() {
  const [scrollY, setScrollY] = useState(0);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (shouldReduceMotion) return;

    const handleScroll = () => {
      setScrollY(window.scrollY);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [shouldReduceMotion]);

  /**
   * Scroll pozisyonuna göre değer hesaplar
   */
  const getScrollValue = (
    startValue: number,
    endValue: number,
    startScroll: number = 0,
    endScroll: number = 500
  ) => {
    if (shouldReduceMotion) return endValue;

    const progress = Math.min(
      Math.max((scrollY - startScroll) / (endScroll - startScroll), 0),
      1
    );

    return startValue + (endValue - startValue) * progress;
  };

  return {
    scrollY,
    getScrollValue,
    shouldReduceMotion,
  };
}

/**
 * Animation debugging hook (development only)
 */
export function useAnimationDebug(animationName: string) {
  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;

    console.log(`🎭 Animation "${animationName}" initialized`);

    return () => {
      console.log(`🎭 Animation "${animationName}" cleanup`);
    };
  }, [animationName]);

  const logAnimationStart = () => {
    if (process.env.NODE_ENV === "development") {
      console.log(`▶️ Animation "${animationName}" started`);
    }
  };

  const logAnimationComplete = () => {
    if (process.env.NODE_ENV === "development") {
      console.log(`✅ Animation "${animationName}" completed`);
    }
  };

  return {
    logAnimationStart,
    logAnimationComplete,
  };
}
