/**
 * Animation Hooks
 * Framer Motion animasyonları için custom hook'lar
 * Salon temasına özel animasyon yönetimi
 */

"use client";

import { useReducedMotion, Variants } from "framer-motion";
import { useState } from "react";
import {
  elegantEntrance,
  luxuryHover,
  serviceCardReveal,
  pageTransition,
  staggerContainer,
  staggerChild,
  getReducedMotionVariants,
} from "@/lib/animations";

/**
 * Reduced motion desteği ile animasyon varyantlarını döndürür
 * Accessibility için kritik hook
 */
export function useAccessibleAnimation<T extends Variants>(variants: T): T {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return getReducedMotionVariants(variants) as T;
  }

  return variants;
}

/**
 * Sayfa animasyonları için hook
 * Next.js App Router ile uyumlu
 */
export function usePageAnimation() {
  const variants = useAccessibleAnimation(pageTransition);

  return {
    variants,
    initial: "initial",
    animate: "animate",
    exit: "exit",
  };
}

/**
 * Card hover animasyonları için hook
 * Service card'ları ve diğer interactive elementler için
 */
export function useCardAnimation() {
  const hoverVariants = useAccessibleAnimation(luxuryHover);
  const revealVariants = useAccessibleAnimation(serviceCardReveal);

  return {
    hover: {
      variants: hoverVariants,
      initial: "initial",
      whileHover: "hover",
      whileTap: "tap",
    },
    reveal: {
      variants: revealVariants,
      initial: "initial",
      animate: "animate",
      whileHover: "hover",
    },
  };
}

/**
 * Liste ve grid animasyonları için hook
 * Stagger efekti ile zarif görünüm
 */
export function useListAnimation() {
  const containerVariants = useAccessibleAnimation(staggerContainer);
  const childVariants = useAccessibleAnimation(staggerChild);

  return {
    container: {
      variants: containerVariants,
      initial: "initial",
      animate: "animate",
      exit: "exit",
    },
    child: {
      variants: childVariants,
      initial: "initial",
      animate: "animate",
      exit: "exit",
    },
  };
}

/**
 * Entrance animasyonu için hook
 * Component'lerin ilk yüklenişinde kullanılır
 */
export function useEntranceAnimation() {
  const variants = useAccessibleAnimation(elegantEntrance);

  return {
    variants,
    initial: "initial",
    animate: "animate",
    exit: "exit",
  };
}

/**
 * Scroll-triggered animasyonlar için hook
 * Intersection Observer ile optimize edilmiş
 */
export function useScrollAnimation() {
  const [isInView, setIsInView] = useState(false);
  const variants = useAccessibleAnimation(elegantEntrance);

  const scrollRef = (node: HTMLElement | null) => {
    if (!node) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true);
          observer.unobserve(node);
        }
      },
      {
        threshold: 0.3,
        rootMargin: "-100px",
      }
    );

    observer.observe(node);

    return () => observer.disconnect();
  };

  return {
    ref: scrollRef,
    variants,
    initial: "initial",
    animate: isInView ? "animate" : "initial",
  };
}

/**
 * Form animasyonları için hook
 * Input focus ve validation state'leri için
 */
export function useFormAnimation() {
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const fieldVariants = useAccessibleAnimation({
    initial: { scale: 1, borderColor: "rgb(209 213 219)" },
    focus: {
      scale: 1.02,
      borderColor: "rgb(236 72 153)",
      transition: { duration: 0.2 },
    },
    error: {
      scale: 1.01,
      borderColor: "rgb(239 68 68)",
      x: [0, -5, 5, -5, 5, 0],
      transition: { duration: 0.4 },
    },
  });

  const getFieldAnimation = (fieldName: string) => {
    return {
      variants: fieldVariants,
      animate: focusedField === fieldName ? "focus" : "initial",
      onFocus: () => setFocusedField(fieldName),
      onBlur: () => setFocusedField(null),
    };
  };

  return { getFieldAnimation };
}

/**
 * Loading animasyonları için hook
 * Skeleton ve spinner'lar için
 */
export function useLoadingAnimation() {
  const variants: Variants = {
    initial: { opacity: 0.6 },
    animate: {
      opacity: [0.6, 1, 0.6],
      transition: {
        duration: 1.5,
        repeat: Infinity,
        ease: "easeInOut" as const,
      },
    },
  };

  const accessibleVariants = useAccessibleAnimation(variants);

  return {
    variants: accessibleVariants,
    initial: "initial",
    animate: "animate",
  };
}

/**
 * Modal ve dialog animasyonları için hook
 */
export function useModalAnimation() {
  const variants = useAccessibleAnimation({
    initial: {
      opacity: 0,
      scale: 0.9,
      y: 20,
    },
    animate: {
      opacity: 1,
      scale: 1,
      y: 0,
      transition: {
        duration: 0.3,
        ease: [0.23, 1, 0.32, 1],
      },
    },
    exit: {
      opacity: 0,
      scale: 0.95,
      y: 10,
      transition: {
        duration: 0.2,
        ease: [0.4, 0, 0.2, 1],
      },
    },
  });

  return {
    variants,
    initial: "initial",
    animate: "animate",
    exit: "exit",
  };
}

/**
 * Button animasyonları için hook
 * Micro-interactions ve feedback için
 */
export function useButtonAnimation() {
  const variants = useAccessibleAnimation({
    initial: { scale: 1 },
    hover: {
      scale: 1.05,
      transition: { duration: 0.2 },
    },
    tap: {
      scale: 0.95,
      transition: { duration: 0.1 },
    },
  });

  return {
    variants,
    initial: "initial",
    whileHover: "hover",
    whileTap: "tap",
  };
}

/**
 * Navigation animasyonları için hook
 * Menu açılma/kapanma efektleri
 */
export function useNavigationAnimation() {
  const [isOpen, setIsOpen] = useState(false);

  const menuVariants = useAccessibleAnimation({
    closed: {
      opacity: 0,
      y: -20,
      transition: {
        duration: 0.3,
        ease: [0.4, 0, 0.2, 1],
      },
    },
    open: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.4,
        ease: [0.23, 1, 0.32, 1],
      },
    },
  });

  const itemVariants = useAccessibleAnimation({
    closed: { opacity: 0, x: -20 },
    open: {
      opacity: 1,
      x: 0,
      transition: { duration: 0.3 },
    },
  });

  return {
    isOpen,
    setIsOpen,
    menuVariants,
    itemVariants,
    menuAnimation: {
      variants: menuVariants,
      initial: "closed",
      animate: isOpen ? "open" : "closed",
    },
    itemAnimation: {
      variants: itemVariants,
      initial: "closed",
      animate: isOpen ? "open" : "closed",
    },
  };
}

/**
 * Toast notification animasyonları için hook
 */
export function useToastAnimation() {
  const variants = useAccessibleAnimation({
    initial: {
      opacity: 0,
      y: 50,
      scale: 0.3,
    },
    animate: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        duration: 0.4,
        ease: [0.23, 1, 0.32, 1],
      },
    },
    exit: {
      opacity: 0,
      y: 20,
      scale: 0.95,
      transition: {
        duration: 0.3,
        ease: [0.4, 0, 0.2, 1],
      },
    },
  });

  return {
    variants,
    initial: "initial",
    animate: "animate",
    exit: "exit",
  };
}
